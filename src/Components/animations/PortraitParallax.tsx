/* Author: Jeyaseelan B */
'use client';

import { useEffect, useRef, type HTMLAttributes, type ReactNode } from 'react';
import { gsap } from 'gsap';
import { subscribePointer } from '../../lib/pointer';
import { usePointerEffectsEnabled } from '../../hooks/useReducedMotion';

export interface PortraitParallaxProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  /** Applied to the element this component renders — it IS the host box. */
  className?: string;
  /** Max px of translation, on each axis. The brief's 8-12 band. */
  shift?: number;
  /** Max degrees of perspective rotation. The brief's 2-3 band. */
  tilt?: number;
  /** Scale applied to any `[data-parallax-zoom]` descendant while hovered. */
  zoom?: number;
  /** Suppresses everything without unmounting — e.g. while the opening runs. */
  disabled?: boolean;
}

/**
 * Gives a block a small, slow response to the pointer: it drifts toward the
 * cursor and turns a couple of degrees to face it.
 *
 * It renders the host element itself rather than wrapping one, because the
 * portrait it was written for is absolutely positioned from CSS custom
 * properties — an extra wrapper would have to carry that positioning, and the
 * four other elements in the hero that align to the picture read those same
 * properties. One box, one set of coordinates.
 *
 * ── host, and the layer it actually moves ────────────────────────────────
 * The host is what is MEASURED and what the hover is detected on. What gets
 * transformed is `[data-parallax-layer]` inside it, when there is one.
 *
 * That split is the single most important decision in this file, and it is
 * the hero's two-tone initial that forces it. The white half of that letter
 * is a copy clipped to a box sized and positioned to the portrait; the black
 * half is a separate element in the page's own coordinates. Translate or
 * rotate the portrait's outer rectangle and the clip no longer lands on the
 * picture's edge — the colour split walks off the boundary it exists to sit
 * on, by up to 15px at a 2.5-degree tilt, which reads as a printing fault.
 *
 * So the frame stays still and the PICTURE moves inside it. The visitor gets
 * the drift, the tilt and the depth; the plate's edge does not move by a
 * pixel. Scroll-linked movement of the whole plate is still fine and does
 * happen (see useHeroScrollTransition) — that one moves the clip box on the
 * same scrubbed timeline, so the two stay in lockstep by construction.
 *
 * ── on the perspective ───────────────────────────────────────────────────
 * Applied through GSAP's `transformPerspective`, which writes `perspective()`
 * INSIDE the layer's own transform rather than relying on a `perspective`
 * property on an ancestor. Putting one on the hero would establish a 3D
 * rendering context for the oversized name and the overlay as well — which is
 * exactly the kind of change that makes text go soft on a high-DPI screen for
 * no visible reason.
 *
 * Nothing in here fights the opening animation. The hero holds `disabled`
 * true until the opening has finished and cleared its own inline styles.
 */
const PortraitParallax = ({
  children,
  className,
  shift = 10,
  tilt = 2.5,
  zoom = 1.04,
  disabled = false,
  ...rest
}: PortraitParallaxProps) => {
  const ref = useRef<HTMLDivElement>(null);
  const enabled = usePointerEffectsEnabled() && !disabled;

  useEffect(() => {
    const el = ref.current;
    if (!el || !enabled) return undefined;

    const zoomTarget = el.querySelector<HTMLElement>('[data-parallax-zoom]');
    /* The layer that moves. Falls back to the host, which is right for any
       block whose own edges are not load-bearing. */
    const layer = el.querySelector<HTMLElement>('[data-parallax-layer]') ?? el;

    /* 1.1s is slow — deliberately. A portrait that tracks the cursor tightly
       reads as a gimmick; one that drifts behind it reads as depth. */
    const moveX = gsap.quickTo(layer, 'x', { duration: 1.1, ease: 'power3.out' });
    const moveY = gsap.quickTo(layer, 'y', { duration: 1.1, ease: 'power3.out' });
    const rotX = gsap.quickTo(layer, 'rotationX', { duration: 1.1, ease: 'power3.out' });
    const rotY = gsap.quickTo(layer, 'rotationY', { duration: 1.1, ease: 'power3.out' });

    gsap.set(layer, { transformPerspective: 900, transformOrigin: '50% 50%' });

    /* Cached, never read inside the loop. Scroll is corrected arithmetically
       for the same reason it is in InteractiveText — a `getBoundingClientRect`
       per frame during a smooth scroll is a forced layout per frame. */
    let cx = 0;
    let cy = 0;
    let baseScrollY = 0;
    let dirty = true;
    let visible = true;

    const invalidate = (): void => {
      dirty = true;
    };

    const measure = (): void => {
      const rect = el.getBoundingClientRect();
      cx = rect.left + rect.width / 2;
      cy = rect.top + rect.height / 2;
      baseScrollY = window.scrollY;
      dirty = false;
    };

    const unsubscribe = subscribePointer((p) => {
      if (!visible) return;
      if (dirty) measure();

      /* Normalised against half the viewport rather than against the
         element's own box: the picture should answer to the cursor being
         anywhere on the first screen, not only to it being inside the frame.
         Inside the frame both terms are already clamped at full deflection,
         which is what makes the tilt read as "facing" the pointer. */
      const nx = gsap.utils.clamp(-1, 1, (p.x - cx) / (window.innerWidth * 0.5));
      const ny = gsap.utils.clamp(
        -1,
        1,
        (p.y - (cy - (window.scrollY - baseScrollY))) / (window.innerHeight * 0.5)
      );

      moveX(nx * shift);
      /* Vertical travel is damped to 45%. Partly taste — the eye reads
         vertical movement as larger — and partly budget: in the hero this
         layer is an over-sized photograph cropped inside a window, and the
         crop leaves only ~2.5% of the plate's width as spare source above the
         hair. Translation plus tilt has to stay inside that or the charcoal
         ground shows along the top edge. */
      moveY(ny * shift * 0.45);
      /* Signs: a cursor BELOW the picture should tip its bottom edge toward
         the viewer, which is a negative rotationX in CSS's left-handed screen
         space. Getting this backwards is the classic tilt bug — the card
         leans away from the pointer and reads as repelled. */
      rotX(-ny * tilt);
      rotY(nx * tilt);
    });

    /* The zoom is a hover state, not a per-frame value, so it stays an
       ordinary pair of tweens on an ordinary pair of events. */
    const onEnter = (): void => {
      if (zoomTarget) gsap.to(zoomTarget, { scale: zoom, duration: 0.8, ease: 'power3.out' });
    };
    const onLeave = (): void => {
      if (zoomTarget) gsap.to(zoomTarget, { scale: 1, duration: 0.9, ease: 'power3.out' });
    };
    el.addEventListener('pointerenter', onEnter);
    el.addEventListener('pointerleave', onLeave);

    window.addEventListener('resize', invalidate);
    const resizeObserver = new ResizeObserver(invalidate);
    resizeObserver.observe(el);

    const viewObserver = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        if (visible) dirty = true;
      },
      { rootMargin: '150px' }
    );
    viewObserver.observe(el);

    return () => {
      unsubscribe();
      el.removeEventListener('pointerenter', onEnter);
      el.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('resize', invalidate);
      resizeObserver.disconnect();
      viewObserver.disconnect();
      gsap.killTweensOf(layer);
      gsap.set(layer, { clearProps: 'transform' });
      if (zoomTarget) {
        gsap.killTweensOf(zoomTarget);
        gsap.set(zoomTarget, { clearProps: 'scale' });
      }
    };
  }, [enabled, shift, tilt, zoom]);

  /* `...rest` exists for one concrete reason: the hero's portrait carries
     `data-cursor="portrait"`, which is what turns the custom cursor into the
     yellow HELLO! disc. Since this component renders the host element rather
     than wrapping one, there is nowhere else for that attribute to go. */
  return (
    <div className={className} ref={ref} {...rest}>
      {children}
    </div>
  );
};

export default PortraitParallax;
