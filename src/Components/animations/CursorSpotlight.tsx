/* Author: Jeyaseelan B */
'use client';

import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { subscribePointer } from '../../lib/pointer';
import { usePointerEffectsEnabled } from '../../hooks/useReducedMotion';
import './CursorSpotlight.scss';

export interface CursorSpotlightProps {
  className?: string;
  /** Diameter of the glow, in px. */
  size?: number;
  /** Peak opacity. Deliberately low — this is a warm spot, not a torch. */
  intensity?: number;
}

/**
 * A soft warm light that trails the cursor across its host section.
 *
 * It is a **moved element**, not a moved gradient, and that is the whole
 * implementation note. The obvious version — a full-size layer painting
 * `radial-gradient(… at var(--x) var(--y) …)` and updating the two custom
 * properties every frame — repaints the entire layer on every single frame,
 * because changing a gradient's position invalidates the whole paint of the
 * box. Here one fixed-size circle is translated instead: the gradient is
 * rasterised once and every subsequent frame is a compositor transform.
 *
 * Mounted inside the section it lights, and it is the FIRST child of that
 * section on purpose. The hero's remaining children are positioned without a
 * z-index, so they paint after this in document order — the light falls on the
 * page, never on the face or the type.
 */
const CursorSpotlight = ({ className, size = 760, intensity = 0.14 }: CursorSpotlightProps) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const enabled = usePointerEffectsEnabled();

  useEffect(() => {
    const root = rootRef.current;
    if (!root || !enabled) return undefined;

    const glow = root.querySelector<HTMLElement>('.cursor-spot__glow');
    const host = root.parentElement;
    if (!glow || !host) return undefined;

    /* Slower than the cursor ring, and much slower than the dot. Light with a
       hard edge that keeps up exactly with the pointer reads as a cursor
       artefact; light that lags reads as light. */
    const moveX = gsap.quickTo(glow, 'x', { duration: 0.85, ease: 'power3.out' });
    const moveY = gsap.quickTo(glow, 'y', { duration: 0.85, ease: 'power3.out' });

    let left = 0;
    let top = 0;
    let baseScrollY = 0;
    let dirty = true;
    let onScreen = true;

    const invalidate = (): void => {
      dirty = true;
    };

    const measure = (): void => {
      const rect = root.getBoundingClientRect();
      left = rect.left;
      top = rect.top;
      baseScrollY = window.scrollY;
      dirty = false;
    };

    const unsubscribe = subscribePointer((p) => {
      if (!onScreen) return;
      if (dirty) measure();
      /* Host-local coordinates. The scroll delta is applied arithmetically
         rather than by re-measuring, for the same reason as everywhere else in
         this folder: a rect read per frame during a smooth scroll is a forced
         layout per frame. */
      moveX(p.x - left);
      moveY(p.y - top - (window.scrollY - baseScrollY));
    });

    const onEnter = (): void => {
      gsap.to(glow, { opacity: intensity, duration: 0.5, ease: 'power2.out' });
    };
    const onLeave = (): void => {
      gsap.to(glow, { opacity: 0, duration: 0.6, ease: 'power2.out' });
    };
    host.addEventListener('pointerenter', onEnter);
    host.addEventListener('pointerleave', onLeave);

    window.addEventListener('resize', invalidate);
    const resizeObserver = new ResizeObserver(invalidate);
    resizeObserver.observe(root);

    const viewObserver = new IntersectionObserver(
      ([entry]) => {
        onScreen = entry.isIntersecting;
        if (onScreen) dirty = true;
      },
      { rootMargin: '100px' }
    );
    viewObserver.observe(root);

    return () => {
      unsubscribe();
      host.removeEventListener('pointerenter', onEnter);
      host.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('resize', invalidate);
      resizeObserver.disconnect();
      viewObserver.disconnect();
      gsap.killTweensOf(glow);
      gsap.set(glow, { clearProps: 'all' });
    };
  }, [enabled, intensity]);

  if (!enabled) return null;

  return (
    <div className={`cursor-spot${className ? ` ${className}` : ''}`} ref={rootRef} aria-hidden="true">
      <span className="cursor-spot__glow" style={{ width: size, height: size, margin: -size / 2 }} />
    </div>
  );
};

export default CursorSpotlight;
