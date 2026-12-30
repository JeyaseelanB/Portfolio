/* Author: Jeyaseelan B */
'use client';

import { useEffect, useRef, type RefObject } from 'react';
import { gsap } from 'gsap';
import { subscribePointer } from '../lib/pointer';
import { usePointerEffectsEnabled } from './useReducedMotion';

export interface MagneticOptions {
  /** Max px the element itself travels toward the cursor. */
  strength?: number;
  /** Max px the inner label travels. Smaller than `strength` — that gap is
      what reads as the label lagging inside a moving button. */
  textStrength?: number;
  /** How far outside the element's own box the pull begins, in px. */
  radius?: number;
  /** Turn the whole thing off without unmounting (e.g. during the opening). */
  disabled?: boolean;
}

/* Smoothing times. The element is slower than the label so the two never move
   as one rigid block, which is the entire illusion. */
const ELEMENT_EASE = 0.5;
const TEXT_EASE = 0.65;

/**
 * Pulls an element toward the cursor as the cursor approaches it.
 *
 * Two details carry the whole thing:
 *
 *  1. **The rect is cached.** Measuring `getBoundingClientRect()` inside a
 *     pointermove handler forces layout on every event, and this hook is
 *     applied to a dozen elements at once. It is measured instead when the
 *     geometry can actually have changed — resize, scroll, or the element
 *     itself resizing — and only ever once per frame, behind a dirty flag.
 *
 *  2. **Nothing here is React state.** The position is written through
 *     `gsap.quickTo`, which is a pre-compiled property setter: no tween object
 *     is allocated per frame and no component re-renders.
 *
 * Returns the ref to spread onto the element. Any descendant carrying
 * `data-magnetic-text` gets the smaller counter-movement.
 */
export const useMagneticEffect = <T extends HTMLElement>({
  strength = 12,
  textStrength = 5,
  radius = 70,
  disabled = false,
}: MagneticOptions = {}): RefObject<T | null> => {
  const ref = useRef<T>(null);
  const enabled = usePointerEffectsEnabled() && !disabled;

  useEffect(() => {
    const el = ref.current;
    if (!el || !enabled) return undefined;

    const label = el.querySelector<HTMLElement>('[data-magnetic-text]');

    const moveX = gsap.quickTo(el, 'x', { duration: ELEMENT_EASE, ease: 'power3.out' });
    const moveY = gsap.quickTo(el, 'y', { duration: ELEMENT_EASE, ease: 'power3.out' });
    const textX = label
      ? gsap.quickTo(label, 'x', { duration: TEXT_EASE, ease: 'power3.out' })
      : null;
    const textY = label
      ? gsap.quickTo(label, 'y', { duration: TEXT_EASE, ease: 'power3.out' })
      : null;

    /* The cached box, in viewport coordinates. */
    let cx = 0;
    let cy = 0;
    let halfW = 0;
    let halfH = 0;
    let dirty = true;
    /* Latched so the "return home" write happens exactly once per departure
       rather than every frame the cursor spends elsewhere on the page. */
    let engaged = false;

    const measure = (): void => {
      const rect = el.getBoundingClientRect();
      cx = rect.left + rect.width / 2;
      cy = rect.top + rect.height / 2;
      halfW = rect.width / 2;
      halfH = rect.height / 2;
      dirty = false;
    };

    const invalidate = (): void => {
      dirty = true;
    };

    const unsubscribe = subscribePointer((p) => {
      if (dirty) measure();
      /* A zero-sized box is an element inside a closed drawer or a
         `display: none` breakpoint. Nothing to pull. */
      if (halfW === 0 && halfH === 0) return;

      const dx = p.x - cx;
      const dy = p.y - cy;

      /* Distance to the element's EDGE rather than to its centre, so a wide
         button attracts along its whole length instead of only at the middle.
         Negative while the cursor is inside it, which clamps to full pull. */
      const edgeX = Math.max(0, Math.abs(dx) - halfW);
      const edgeY = Math.max(0, Math.abs(dy) - halfH);
      const distance = Math.hypot(edgeX, edgeY);

      if (!p.inside || distance > radius) {
        if (engaged) {
          engaged = false;
          moveX(0);
          moveY(0);
          textX?.(0);
          textY?.(0);
        }
        return;
      }

      engaged = true;
      /* Eased falloff, not linear: a linear ramp makes the element twitch the
         instant the cursor crosses the radius. Squaring the remaining
         proportion starts the pull at zero slope. */
      const falloff = (1 - distance / radius) ** 2;

      /* The offset is normalised against the pull radius plus the half-box, so
         `strength` is a real ceiling in px no matter how large the element is. */
      const reach = radius + Math.max(halfW, halfH);
      const ux = gsap.utils.clamp(-1, 1, dx / reach);
      const uy = gsap.utils.clamp(-1, 1, dy / reach);

      moveX(ux * strength * falloff);
      moveY(uy * strength * falloff);
      textX?.(ux * textStrength * falloff);
      textY?.(uy * textStrength * falloff);
    });

    window.addEventListener('resize', invalidate);
    /* Passive, and it only sets a boolean — the measurement itself is deferred
       to the next frame callback, so a fast scroll costs one layout read per
       frame rather than one per scroll event. */
    window.addEventListener('scroll', invalidate, { passive: true });
    const observer = new ResizeObserver(invalidate);
    observer.observe(el);

    return () => {
      unsubscribe();
      window.removeEventListener('resize', invalidate);
      window.removeEventListener('scroll', invalidate);
      observer.disconnect();
      /* Kill before clearing: a quickTo still in flight would otherwise write
         its next frame over the cleared transform and strand the element
         off-centre for the life of the page. */
      gsap.killTweensOf(el);
      gsap.set(el, { clearProps: 'transform' });
      if (label) {
        gsap.killTweensOf(label);
        gsap.set(label, { clearProps: 'transform' });
      }
    };
  }, [enabled, radius, strength, textStrength]);

  return ref;
};
