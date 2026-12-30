/* Author: Jeyaseelan B */
'use client';

import { useEffect, useRef, type ElementType, type ReactNode } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useReducedMotion } from '../../hooks/useReducedMotion';

gsap.registerPlugin(ScrollTrigger);

export interface ScrollRevealProps {
  children: ReactNode;
  className?: string;
  /** The element to render. A wrapper has to be *something*. */
  as?: ElementType;
  /**
   * `mask` wipes the block in from its lower edge behind a clip rectangle and
   * lifts it the last few px — the transition the hero hands over to.
   * `fade` is the plain opacity-and-offset version, for anything that should
   * arrive without announcing itself.
   */
  variant?: 'mask' | 'fade';
  /** ScrollTrigger `start`. Default fires as the block's top passes 85vh. */
  start?: string;
  duration?: number;
}

/**
 * Reveals a block as it scrolls into view, through ScrollTrigger.
 *
 * The site already has a reveal system — `data-reveal` plus an
 * IntersectionObserver, in src/lib/reveal.ts — and this does NOT replace it.
 * That one is right for the dozens of small elements inside each section: it
 * is CSS-driven, costs one observer for the whole page, and has no JavaScript
 * in its hot path at all. This is for the handful of places that have to be
 * on the same clock as a GSAP timeline, which is the hero's handover to the
 * section below it: the hero's exit is a ScrollTrigger, and the thing it
 * hands over to has to be measured by the same scroller or the two drift
 * apart by a frame at every scroll velocity.
 *
 * The from-state is written by GSAP, never by CSS. If this component's chunk
 * fails to load, or ScrollTrigger throws, or the browser is one that does not
 * run any of it, the content is simply visible — which is the rule the reveal
 * system states for itself and the reason it is worth restating here.
 */
const ScrollReveal = ({
  children,
  className,
  as: Tag = 'div',
  variant = 'mask',
  start = 'top 85%',
  duration = 1,
}: ScrollRevealProps) => {
  const ref = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const el = ref.current;
    if (!el || reduced) return undefined;

    const from =
      variant === 'mask'
        ? { clipPath: 'inset(12% 0% 0% 0%)', y: 48, opacity: 0 }
        : { y: 28, opacity: 0 };

    const tween = gsap.fromTo(
      el,
      from,
      {
        clipPath: variant === 'mask' ? 'inset(0% 0% 0% 0%)' : undefined,
        y: 0,
        opacity: 1,
        duration,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: el,
          start,
          /* Once. A block that re-hides itself on the way back up is a
             scroll-position trap: the visitor scrolls up two lines to re-read
             a sentence and it vanishes. */
          once: true,
        },
        /* The clip is what produces the mask, and a clip-path on a block that
           contains `position: fixed` or `sticky` descendants makes them
           resolve against this box instead of the viewport. Clearing it the
           moment the reveal finishes means the containing-block change exists
           only for the second the animation is running — which matters here,
           because the Projects rail below pins with `position: sticky`. */
        onComplete: () => {
          gsap.set(el, { clearProps: 'clipPath' });
        },
      }
    );

    return () => {
      tween.scrollTrigger?.kill();
      tween.kill();
      gsap.set(el, { clearProps: 'all' });
    };
  }, [duration, reduced, start, variant]);

  return (
    <Tag className={className} ref={ref}>
      {children}
    </Tag>
  );
};

export default ScrollReveal;
