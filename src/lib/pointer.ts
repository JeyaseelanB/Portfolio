/* Author: Jeyaseelan B */

/**
 * The one pointer listener on the page.
 *
 * Every interactive effect in the hero wants the same two numbers — where the
 * cursor is — and the naive way to get them is a `pointermove` listener per
 * component. With a cursor, two magnetic rows, a parallax portrait, two
 * eye-tracking characters and a spotlight heading that is eight listeners and
 * eight closures firing on an event that can arrive at 1000Hz on a gaming
 * mouse. This module is the alternative: ONE passive listener that writes into
 * a shared mutable object, and ONE frame callback (GSAP's own ticker, which is
 * already running for every tween on the page) that fans out to subscribers.
 *
 * Nothing in here touches React state. `pointer` is a live object that is
 * mutated in place — read `pointer.x` inside a frame callback, never in render.
 *
 * The listeners are attached on the first subscriber and removed on the last,
 * so a route with no pointer effects (a case study) pays nothing.
 */
import { gsap } from 'gsap';

export interface PointerState {
  /** Viewport coordinates, raw, as the last event reported them. */
  x: number;
  y: number;
  /** Movement since the previous frame, in px. Smoothed over ~4 frames. */
  speed: number;
  /** -1..1 from the viewport centre. Handy for whole-page parallax. */
  nx: number;
  ny: number;
  /** False before the first move, and after the pointer leaves the window. */
  inside: boolean;
  /** True between pointerdown and pointerup. */
  down: boolean;
  /** 'mouse' | 'pen' | 'touch' — the device that last moved. */
  type: string;
}

/* Starts at the viewport centre rather than 0,0: a cursor that has not moved
   yet should not make every parallax layer slam to its top-left extreme for
   the one frame before the first event arrives. */
export const pointer: PointerState = {
  x: typeof window === 'undefined' ? 0 : window.innerWidth / 2,
  y: typeof window === 'undefined' ? 0 : window.innerHeight / 2,
  speed: 0,
  nx: 0,
  ny: 0,
  inside: false,
  down: false,
  type: 'mouse',
};

type FrameCallback = (state: PointerState) => void;

const subscribers = new Set<FrameCallback>();

let lastX = pointer.x;
let lastY = pointer.y;
let attached = false;

const onMove = (event: PointerEvent): void => {
  pointer.x = event.clientX;
  pointer.y = event.clientY;
  pointer.type = event.pointerType;
  pointer.inside = true;
};

/* `pointerout` with a null relatedTarget is the pointer leaving the window
   entirely — on a child element it fires constantly, which is why the guard is
   here and not a plain `document.body` mouseleave. */
const onOut = (event: PointerEvent): void => {
  if (event.relatedTarget === null) pointer.inside = false;
};

const onOver = (): void => {
  pointer.inside = true;
};

const onDown = (): void => {
  pointer.down = true;
};

const onUp = (): void => {
  pointer.down = false;
};

/* A tab that comes back from the background has a pointer position from
   minutes ago and a stuck `down` if the mouse was released over another
   window. Both are cleared rather than trusted. */
const onBlur = (): void => {
  pointer.down = false;
  pointer.inside = false;
};

const tick = (): void => {
  const dx = pointer.x - lastX;
  const dy = pointer.y - lastY;
  lastX = pointer.x;
  lastY = pointer.y;

  /* Exponential smoothing, not the raw per-frame distance: the raw value is
     spiky enough that anything driven by it (the cursor's velocity squash)
     visibly flickers. 0.18 settles in roughly four frames. */
  pointer.speed += (Math.hypot(dx, dy) - pointer.speed) * 0.18;

  const w = window.innerWidth || 1;
  const h = window.innerHeight || 1;
  pointer.nx = (pointer.x / w) * 2 - 1;
  pointer.ny = (pointer.y / h) * 2 - 1;

  for (const fn of subscribers) fn(pointer);
};

const attach = (): void => {
  if (attached || typeof window === 'undefined') return;
  attached = true;
  /* All passive. Nothing here ever calls preventDefault, and marking them so
     keeps the compositor from waiting on this handler before it scrolls. */
  window.addEventListener('pointermove', onMove, { passive: true });
  window.addEventListener('pointerdown', onDown, { passive: true });
  window.addEventListener('pointerup', onUp, { passive: true });
  window.addEventListener('pointerover', onOver, { passive: true });
  window.addEventListener('pointerout', onOut, { passive: true });
  window.addEventListener('blur', onBlur);
  gsap.ticker.add(tick);
};

const detach = (): void => {
  if (!attached) return;
  attached = false;
  window.removeEventListener('pointermove', onMove);
  window.removeEventListener('pointerdown', onDown);
  window.removeEventListener('pointerup', onUp);
  window.removeEventListener('pointerover', onOver);
  window.removeEventListener('pointerout', onOut);
  window.removeEventListener('blur', onBlur);
  gsap.ticker.remove(tick);
};

/**
 * Registers a per-frame callback and returns its unsubscribe.
 *
 * The callback runs on GSAP's ticker — the same rAF loop every tween on the
 * page already shares — so adding a tenth effect adds a function call per
 * frame, not a tenth requestAnimationFrame loop.
 */
export const subscribePointer = (fn: FrameCallback): (() => void) => {
  if (typeof window === 'undefined') return () => {};
  subscribers.add(fn);
  if (subscribers.size === 1) attach();

  let done = false;
  return () => {
    if (done) return;
    done = true;
    subscribers.delete(fn);
    if (subscribers.size === 0) detach();
  };
};

/** True when the primary input can hover — i.e. every pointer effect applies. */
export const hasFinePointer = (): boolean =>
  typeof window !== 'undefined' &&
  window.matchMedia('(pointer: fine)').matches &&
  window.matchMedia('(hover: hover)').matches;
