/**
 * Scroll-motion helpers shared by the page sections.
 *
 * This file used to be the project's second animation system. It imported
 * framer-motion for `useInView`, exported two more copies of the reduced-motion
 * and fine-pointer queries that already live in src/hooks/useReducedMotion.ts,
 * and carried two cubic-bezier constants nothing read any more. What is left is
 * the one thing in it that is actually its own: the stat counter.
 */
import { useEffect, useRef, useState, type RefObject } from 'react';
import { useReducedMotion } from '../hooks/useReducedMotion';

/**
 * How far into view the element has to come before the count starts. The
 * number is the fraction of the element's own box, which is what
 * `IntersectionObserver`'s `threshold` means — the same thing framer's
 * `amount: 0.6` meant, without the library.
 */
const START_AT = 0.6;

export interface CountUp<T extends HTMLElement, B extends HTMLElement> {
  /** Goes on the element whose arrival starts the count. */
  ref: RefObject<T | null>;
  /** Goes on the progress-bar fill; the hook writes its transform directly. */
  barRef: RefObject<B | null>;
  /** The number as it should read right now, suffix included. */
  display: string;
}

/**
 * Counts a value up from zero once its element scrolls into view, on the same
 * 2.2s power3.out curve the rest of the site eases with, and drives a
 * companion progress bar alongside it.
 *
 * ── two things in here are deliberate ───────────────────────────────────
 *
 *  1. **The bar is written to the DOM, not held in state.** Its fill is a
 *     continuous 0-to-1 value, so putting it in state meant a React render on
 *     every frame of the animation, for each of the three counters. The
 *     displayed NUMBER is state, because it is not continuous — counting to
 *     "2+" has three distinct values in the whole 2.2 seconds, and the guard
 *     below means three renders rather than a hundred and thirty.
 *
 *  2. **It is generic over both elements.** It used to return a
 *     `RefObject<HTMLSpanElement>` that About attached to a `<div>`, which
 *     needed `as unknown as Ref<HTMLDivElement>` at the call site to compile —
 *     a double assertion standing in for a type parameter.
 */
export const useCountUp = <T extends HTMLElement = HTMLElement, B extends HTMLElement = HTMLElement>(
  target: number,
  { suffix = '', duration = 2200 }: { suffix?: string; duration?: number } = {}
): CountUp<T, B> => {
  const ref = useRef<T | null>(null);
  const barRef = useRef<B | null>(null);
  const [display, setDisplay] = useState('0');
  const reduced = useReducedMotion();

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;

    const paintBar = (value: number) => {
      const bar = barRef.current;
      if (bar) bar.style.transform = `scaleX(${value})`;
    };

    /* Under reduced motion the figure is simply the figure. No count, no
       timer, nothing to interrupt. */
    if (reduced) {
      setDisplay(`${target}${suffix}`);
      paintBar(1);
      return undefined;
    }

    let rafId = 0;
    let cancelled = false;

    const run = () => {
      const start = performance.now();
      // power3.out, matching GSAP's own curve: 1 - (1 - t)^3
      const powerOut = (t: number) => 1 - (1 - t) ** 3;
      let shown = '';

      const tick = (now: number) => {
        if (cancelled) return;
        const t = Math.min((now - start) / duration, 1);
        const eased = powerOut(t);

        /* The bar every frame, straight to the element. */
        paintBar(eased);

        /* The number only when it changes — see note 1 above. */
        const next = `${Math.round(target * eased)}${suffix}`;
        if (next !== shown) {
          shown = next;
          setDisplay(next);
        }

        if (t < 1) rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
    };

    /* One-shot: a counter that re-runs every time it is scrolled back past
       reads as a glitch rather than as a reveal — the same rule the showcase
       entrances and the reveal observer follow. */
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          observer.disconnect();
          run();
        }
      },
      { threshold: START_AT }
    );
    observer.observe(el);

    return () => {
      cancelled = true;
      observer.disconnect();
      cancelAnimationFrame(rafId);
    };
  }, [target, suffix, duration, reduced]);

  return { ref, barRef, display };
};
