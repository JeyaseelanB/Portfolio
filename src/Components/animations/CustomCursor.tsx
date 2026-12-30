/* Author: Jeyaseelan B */
'use client';

import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { pointer, subscribePointer } from '../../lib/pointer';
import { usePointerEffectsEnabled } from '../../hooks/useReducedMotion';
import './CustomCursor.scss';

/* ── the variants ─────────────────────────────────────────────────────────
   A target declares what the cursor should become with `data-cursor="…"`.
   Anything clickable that does not declare one falls back to `link`, so the
   footer, the case-study pages and every control added later are covered
   without being edited.

   `scale` is a multiple of the 36px base ring — the ring is an SVG circle
   with a non-scaling stroke, so scaling it changes the diameter without
   thickening the hairline, which is what a plain `transform: scale` on a
   bordered div does.

   `fill` is the accent disc's opacity; `stroke` the outline's. The two are
   animated independently because the expanded states are a solid disc with
   no outline at all, while the nav-link state is the reverse — a faint
   outline over a barely-there wash.

   Neither carries a colour. The ring's hairline and the disc's accent are
   both read off the surface under the pointer (see `readSurface`), so a
   variant describes the SHAPE of the cursor and nothing about its palette. */
interface CursorVariant {
  scale: number;
  stroke: number;
  fill: number;
  label: string;
  /** 'none' | 'right' (buttons) | 'diagonal' (project tiles) */
  arrow: 'none' | 'right' | 'diagonal';
  /** Ink on the accent, once the disc is solid enough to need it. */
  dark: boolean;
  /** Whether the cursor paints at all — 0 hands the pointer back. */
  paint: number;
}

const BASE: CursorVariant = {
  scale: 1,
  stroke: 1,
  fill: 0,
  label: '',
  arrow: 'none',
  dark: false,
  paint: 1,
};

const VARIANTS: Record<string, CursorVariant> = {
  default: BASE,
  /* Nav links: wider, the outline backs off, a wash of yellow arrives. */
  link: { ...BASE, scale: 1.6, stroke: 0.35, fill: 0.18 },
  /* Resume, Let us Talk, Contact — the arrow says "this goes somewhere". */
  button: { ...BASE, scale: 1.65, stroke: 0.3, fill: 1, arrow: 'right', dark: true },
  /* The portrait. 36 x 2.3 = 83px, inside the brief's 75-90 band. */
  portrait: { ...BASE, scale: 2.3, stroke: 0, fill: 1, label: 'Hello!', dark: true },
  /* A work tile. 36 x 2.55 = 92px. */
  project: {
    ...BASE,
    scale: 2.55,
    stroke: 0,
    fill: 1,
    label: 'View project',
    arrow: 'diagonal',
    dark: true,
  },
  /* A link that leads somewhere, drawn with its own arrow in the page — the
     work titles. Narrower than `project` and unlabelled, because the thing
     being pointed at already says what it is. */
  action: { ...BASE, scale: 1.9, stroke: 0.25, fill: 1, arrow: 'diagonal', dark: true },
  /* Over the oversized name. No fill — the yellow belongs to the spotlight
     cut into the heading itself (see InteractiveText), and a yellow disc on
     top of it would simply cover the effect it is announcing. */
  text: { ...BASE, scale: 2.9, stroke: 0.25, fill: 0 },
  /* A company panel in the Experience section. The panel is not clickable —
     only the control inside it is — so this is a scale step and a breath of
     fill, with no label and no arrow. A cursor that says EXPLORE over a
     region that does nothing when clicked is a lie told at 60fps. */
  panel: { ...BASE, scale: 1.5, stroke: 0.35, fill: 0.08 },
  /* The control that IS interactive, which is where the word belongs. */
  explore: {
    ...BASE,
    scale: 2.45,
    stroke: 0,
    fill: 1,
    label: 'Explore',
    arrow: 'diagonal',
    dark: true,
  },
  /* A technology label: the smallest step on the ladder, because the thing
     under the cursor is a 30px chip. */
  tech: { ...BASE, scale: 1.3, stroke: 0.45, fill: 0.12 },
  /* Text fields and anything that needs the real I-beam back.

     `paint: 0` is the part that matters, and `scale: 0` on its own was not
     enough. The ring collapses with the scale and the label follows the
     fill, but the 7px dot is written straight from the raw pointer and
     answers to nothing else — so over a text field it kept riding along
     beside the I-beam the stylesheet had just handed back, a second pointer
     sitting on the character the visitor was typing. `paint` multiplies the
     visibility gate below, so every layer goes together. */
  hidden: { ...BASE, scale: 0, stroke: 0, fill: 0, paint: 0 },
};

/** Elements that get `link` without having to say so. */
const IMPLICIT_LINK = 'a[href], button, [role="button"], summary';
/** Elements the custom cursor steps aside for entirely. */
const NATIVE_CURSOR = 'input, textarea, select, [contenteditable="true"]';

const resolveVariant = (target: EventTarget | null): string => {
  if (!(target instanceof Element)) return 'default';
  if (target.closest(NATIVE_CURSOR)) return 'hidden';
  const declared = target.closest<HTMLElement>('[data-cursor]');
  if (declared?.dataset.cursor) return declared.dataset.cursor;
  return target.closest(IMPLICIT_LINK) ? 'link' : 'default';
};

/* ── the surface under the pointer ────────────────────────────────────────
   This layer floats above the whole document, so unlike every other effect in
   this folder it cannot inherit the palette of the thing it is pointing at —
   it has to ask the page what is underneath, which is the same question
   Header.tsx asks about its own bar, for the same reason.

   Two answers come back:

   `dark` — whether the pointer is inside a `[data-tone="dark"]` set-piece.
   This is the one that was missing, and it is not a nicety: the ring is a
   hairline, it was painted in a hardcoded near-black, and the hero is
   #08090d. Over the whole first screen of the site the ring was invisible and
   the cursor was a 7px dot. The Experience slab and the footer had it too.

   `accent` — whatever `--accent` resolves to at that point. The hero
   re-declares it as its lime; the rest of the site keeps the yellow. Reading
   it here is what lets one global cursor belong to both.

   The default is the site's own accent, for the case where there is nothing
   under the pointer at all. */
const DEFAULT_ACCENT = '#ffd21a';

const readSurface = (el: Element): { dark: boolean; accent: string } => ({
  dark: !!el.closest('[data-tone="dark"]'),
  accent: getComputedStyle(el).getPropertyValue('--accent').trim() || DEFAULT_ACCENT,
});

/**
 * The custom pointer.
 *
 * Three independent layers, because they move on three different clocks:
 *
 *   .cursor-dot     written straight from the raw pointer every frame — it is
 *                   the thing that has to feel attached to the hand.
 *   .cursor-ring    trailed through a `quickTo`, so it arrives a beat late.
 *                   That lag IS the effect; without it there is no reason for
 *                   a second layer to exist.
 *   .cursor-ripple  one-shot, parked at the click and animated out.
 *
 * Everything is `position: fixed`, `pointer-events: none`, and outside the
 * accessibility tree. It cannot intercept a click, block a scroll or be
 * announced to a screen reader.
 *
 * It renders nothing at all on a touch device or under reduced motion — the
 * native cursor is never taken away from a visitor who cannot get the
 * replacement, which is why `cursor: none` is applied from an attribute this
 * component sets rather than from a plain stylesheet rule.
 */
const CustomCursor = () => {
  const enabled = usePointerEffectsEnabled();
  const rootRef = useRef<HTMLDivElement>(null);
  const [variantName, setVariantName] = useState('default');

  /* Label and arrow are the only parts React renders, and they change on
     hover — tens of times a session, not sixty times a second. Everything
     geometric is written to the DOM directly. */
  const variant = VARIANTS[variantName] ?? VARIANTS.default;

  useEffect(() => {
    if (!enabled) return undefined;
    const root = rootRef.current;
    if (!root) return undefined;

    const dot = root.querySelector<HTMLElement>('.cursor-dot');
    const ring = root.querySelector<HTMLElement>('.cursor-ring');
    const shape = root.querySelector<HTMLElement>('.cursor-ring__shape');
    const content = root.querySelector<HTMLElement>('.cursor-ring__content');
    const ripple = root.querySelector<HTMLElement>('.cursor-ripple');
    if (!dot || !ring || !shape || !content || !ripple) return undefined;

    const docEl = document.documentElement;
    docEl.setAttribute('data-custom-cursor', '');

    /* ── surface tracking ────────────────────────────────────────────────
       `lastProbed` is the guard that keeps this cheap. `getComputedStyle` is
       a style flush, and the probe below runs on every scroll event — which
       under Lenis means once a frame — so it returns immediately unless the
       element under the pointer has actually changed. Crossing a section
       boundary happens tens of times a session; the early return covers
       every other call. */
    let lastProbed: Element | null = null;
    let tone = '';
    let accent = '';

    const applySurface = (el: Element | null): void => {
      if (!el || el === lastProbed) return;
      lastProbed = el;

      const surface = readSurface(el);
      const nextTone = surface.dark ? 'dark' : '';
      if (nextTone !== tone) {
        tone = nextTone;
        if (tone) root.setAttribute('data-tone', tone);
        else root.removeAttribute('data-tone');
      }
      if (surface.accent !== accent) {
        accent = surface.accent;
        root.style.setProperty('--cursor-accent', accent);
      }
    };

    /* The ring trails; the dot does not. 0.42s of power3 is the difference
       between "a second circle" and "a circle being dragged along". */
    const ringX = gsap.quickTo(ring, 'x', { duration: 0.42, ease: 'power3.out' });
    const ringY = gsap.quickTo(ring, 'y', { duration: 0.42, ease: 'power3.out' });
    const dotSet = gsap.quickSetter(dot, 'css') as (vars: Record<string, unknown>) => void;
    const shapeSet = gsap.quickSetter(shape, 'css') as (vars: Record<string, unknown>) => void;

    /* The animated state. Variant changes tween THIS object, and the frame
       callback writes whatever it currently holds — which is how a variant
       transition and the velocity squash compose instead of overwriting each
       other, the usual failure when both tween `scale` on the same node. */
    const state = { scale: 1, stroke: 1, fill: 0, press: 1, visible: 0, paint: 1 };

    const applyVariant = (next: CursorVariant): void => {
      gsap.to(state, {
        scale: next.scale,
        stroke: next.stroke,
        fill: next.fill,
        paint: next.paint,
        duration: 0.4,
        ease: 'power3.out',
        overwrite: 'auto',
      });
    };

    /* ── hover routing ───────────────────────────────────────────────────
       One delegated listener for the whole document rather than a pair per
       interactive element. `pointerover` bubbles, so this sees every target
       including ones added later by a lazy section. */
    let current = 'default';

    /** Surface and variant from one element: the only place either changes. */
    const applyTarget = (el: Element | null): void => {
      if (!el) return;

      /* Ahead of the variant check, and deliberately so: moving from the
         Work section onto the footer changes the tone without changing the
         variant, and an early return above this line would leave the cursor
         painted for the section it just left. */
      applySurface(el);

      const next = resolveVariant(el);
      if (next === current) return;
      current = next;
      setVariantName(next);
      applyVariant(VARIANTS[next] ?? VARIANTS.default);
    };

    const onOver = (event: PointerEvent): void => {
      if (event.target instanceof Element) applyTarget(event.target);
    };

    /* A hit-test rather than an event target, for every case where what is
       under the pointer changes with no pointer event to announce it: the
       very first paint, a page scrolling under a hand that has not moved, a
       section arriving from a lazy chunk, a route change behind the Work
       section's veil.

       `elementFromPoint` is the right question to ask in all of them. It is
       not the browser's hover state — which is what goes stale — but a fresh
       hit test against the page as it is in this frame, and the cursor layer
       is `pointer-events: none`, so it can never hit-test itself. */
    const probeUnderPointer = (): void => {
      applyTarget(document.elementFromPoint(pointer.x, pointer.y));
    };

    /* ── the click ───────────────────────────────────────────────────────
       The cursor dips, and a hairline ring expands out of the click point and
       dies. Both are one-shot tweens; neither touches the per-frame state
       beyond `press`, which is a multiplier. */
    const onDown = (event: PointerEvent): void => {
      gsap.to(state, { press: 0.78, duration: 0.14, ease: 'power2.out' });
      /* No ripple where the cursor is not drawn. Clicking into a text field
         would otherwise throw a 70px hairline ring out of an I-beam, which is
         the one gesture on the page that should look like nothing at all. */
      if (!(VARIANTS[current] ?? VARIANTS.default).paint) return;
      gsap.set(ripple, { x: event.clientX, y: event.clientY, scale: 0.25, opacity: 0.55 });
      gsap.to(ripple, { scale: 1, opacity: 0, duration: 0.55, ease: 'power2.out' });
    };
    const onUp = (): void => {
      gsap.to(state, { press: 1, duration: 0.45, ease: 'elastic.out(1, 0.55)' });
    };

    /* ── the gate ────────────────────────────────────────────────────────
       The cursor fades up once, on mount.

       This used to track `data-scroll-locked` on <html> and hide the cursor
       for as long as any lock was held. That was written when the hero's
       opening held a lock for its whole 2.4s, and hiding the pointer through
       an overture nobody can interact with was the right call.

       The opening does not lock any more — useHeroEntrance says so in as many
       words, and ends the entrance on the first scroll precisely because the
       page stays live throughout. So the only lock left on the site is the one
       the navigation drawer holds, and the gate's one remaining effect was to
       take the pointer away while that drawer was open.

       On a phone that is invisible: no custom cursor is mounted there at all.
       On a DESKTOP window narrower than the 900px drawer breakpoint — a
       half-screen browser, a small laptop, a zoomed page — it meant opening
       the menu left the visitor with no pointer of any kind: `cursor: none` is
       still in force from `data-custom-cursor`, and the replacement had just
       been faded to zero. Measured at 860px with a real mouse: dot and ring
       both at opacity 0, body cursor `none`. Nothing to aim the menu with.

       A lock is not a reason to hide the pointer — it is a reason to stop the
       page moving, which `lockScroll` already does on its own. The `inside`
       flag below still covers the only case this really had to: a pointer
       that has not moved yet, and therefore is not anywhere. */
    gsap.to(state, { visible: 1, duration: 0.45, ease: 'power2.out' });

    /* Before the first frame, so the cursor is already the right colour when
       the gate fades it up rather than flashing the paper palette over the
       hero for the length of one tween. */
    probeUnderPointer();

    /* Frames since the last hit test. See the heal below. */
    let sinceProbe = 0;

    const unsubscribe = subscribePointer((p) => {
      /* ── the heal ──────────────────────────────────────────────────────
         `pointerover` is the fast path, not the whole story, and the gap is
         not theoretical — it is the bug that put a 92px yellow "View project"
         disc in the middle of the contact form.

         The browser re-runs its own hit test when something prompts it to,
         and a pointer parked over a project tile while the page travels to
         the contact section is a case where nothing does. Hover stays on the
         link it left — the status bar goes on showing /work/<slug> — so no
         `pointerover` is dispatched, `current` stays 'project', and the
         cursor announces a case study over a textarea it would open nothing
         from. The same silence covers a client-side route change and a lazy
         section mounting under a hand that has not moved.

         Ten times a second is fast enough that no stale state survives a
         blink, and cheap enough to disappear: `lastProbed` makes a repeat
         answer a pointer comparison, and the hit test only costs a layout
         flush when the page is already mid-animation — at which point it is
         scrolling, and the scroll listener was going to probe anyway. */
      if (p.inside && (sinceProbe += 1) >= 6) {
        sinceProbe = 0;
        probeUnderPointer();
      }

      ringX(p.x);
      ringY(p.y);

      /* `inside` is false until the first real pointer movement, and every
         layer is gated on it rather than just the dot.

         This is not only about the pointer leaving the window. On a fresh
         load with the mouse parked somewhere the page never hears about, the
         store's position is its initial guess — the centre of the viewport —
         and an ungated ring drew a 36px circle in the middle of the hero
         belonging to a cursor that is not there. Caught in a headless
         screenshot, which is exactly the case a real session hides: the
         moment you move the mouse to look at it, it is correct again. */
      /* `paint` is the variant's own say in this, and it multiplies rather
         than replaces: a text field has to be able to take the cursor away
         without the gate ever having said it was visible. */
      const alpha = (p.inside ? state.visible : 0) * state.paint;

      /* The dot is a direct write. A tween here — even a 0.05s one — reads as
         lag at the one place the eye is most sensitive to it. */
      dotSet({ x: p.x, y: p.y, opacity: alpha });

      /* Velocity squash. The smoothed speed is in px/frame; 55px/frame is
         already a hard flick, so the ceiling sits there and the whole range
         buys +12% of ring. Any more and the cursor pulses while reading. */
      const velocity = Math.min(p.speed / 55, 1) * 0.12;
      const scale = state.scale * state.press * (1 + velocity);

      shapeSet({ scale, opacity: alpha });
      shape.style.setProperty('--stroke-alpha', String(state.stroke));
      shape.style.setProperty('--fill-alpha', String(state.fill));
      /* The dot's hairline is the inverse of the disc behind it: full in the
         default state, gone by the time the disc is solid. See .cursor-dot. */
      dot.style.setProperty('--halo-alpha', String(1 - state.fill));
      content.style.opacity = String(alpha * Math.min(1, state.fill + state.stroke));
    });

    document.addEventListener('pointerover', onOver, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('pointerup', onUp, { passive: true });
    /* The pointer does not move, but the page under it does — a wheel scroll
       from the hero into About crosses a tone boundary without ever firing a
       pointer event. */
    window.addEventListener('scroll', probeUnderPointer, { passive: true });

    return () => {
      unsubscribe();
      document.removeEventListener('pointerover', onOver);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('scroll', probeUnderPointer);
      gsap.killTweensOf([state, ring, shape, ripple, dot]);
      /* THE important line on teardown. Leaving this attribute behind on a
         fast-refresh or a Strict-Mode double mount leaves `cursor: none` on a
         page with no cursor component rendering — i.e. no pointer at all. */
      docEl.removeAttribute('data-custom-cursor');
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div className="cursor-root" ref={rootRef} aria-hidden="true">
      <div className="cursor-ring" data-variant={variantName}>
        <div className="cursor-ring__shape">
          {/* An SVG circle rather than a bordered div: `vector-effect` keeps
              the stroke a true hairline at 2.9x scale, where a CSS border
              would have grown to a 3px band. */}
          <svg viewBox="0 0 36 36" focusable="false">
            <circle cx="18" cy="18" r="17.5" vectorEffect="non-scaling-stroke" />
          </svg>
        </div>
        <div className="cursor-ring__content" data-dark={variant.dark ? '' : undefined}>
          {variant.label && <span className="cursor-ring__label">{variant.label}</span>}
          {variant.arrow !== 'none' && (
            <svg
              className="cursor-ring__arrow"
              data-dir={variant.arrow}
              viewBox="0 0 16 16"
              focusable="false"
            >
              <path
                d="M3 8h10M9 4l4 4-4 4"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          )}
        </div>
      </div>
      <div className="cursor-dot" />
      <div className="cursor-ripple" />
    </div>
  );
};

export default CustomCursor;
