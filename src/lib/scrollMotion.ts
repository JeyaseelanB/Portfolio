/**
 * Scroll-motion helpers shared by the page sections.
 */
import { useEffect, useRef, useState, type RefObject } from 'react';
import { useInView } from 'framer-motion';

/** True once the visitor has asked for reduced motion (live, not a snapshot). */
export const usePrefersReducedMotion = (): boolean => {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  return reduced;
};

/** True when the primary pointer is a mouse/trackpad (not touch), so
 * hover/tilt effects don't get stuck "on" after a tap on touch devices. */
export const useHasFinePointer = (): boolean => {
  const [fine, setFine] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(pointer: fine)');
    const update = () => setFine(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  return fine;
};

/** True while the viewport is at least `breakpoint`px wide (live, resize-aware). */
export const useIsDesktop = (breakpoint = 900): boolean => {
  const [isDesktop, setIsDesktop] = useState(
    () => typeof window !== 'undefined' && window.innerWidth >= breakpoint
  );

  useEffect(() => {
    const mq = window.matchMedia(`(min-width: ${breakpoint}px)`);
    const update = () => setIsDesktop(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, [breakpoint]);

  return isDesktop;
};

/* cubic-bezier approximations of the reference site's GSAP eases, so the
   framer-motion reveals here land on the same curve. */
export const EASE_POWER3_OUT: [number, number, number, number] = [0.165, 0.84, 0.44, 1];
export const EASE_BACK_OUT: [number, number, number, number] = [0.34, 1.4, 0.64, 1];

/* the reference's ScrollTrigger reveals fire at "top 75-80%" and
   `toggleActions: "play none none reverse"` — i.e. replay every time the
   element crosses back into view, not just once. This margin shrinks the
   effective viewport so whileInView fires at the same point. */
export const revealViewport = {
  once: false,
  amount: 0.2,
  margin: '0px 0px -20% 0px',
} as const;

/** y/opacity fade-up matching the reference's section-header reveal. */
export const headerReveal = {
  initial: { opacity: 0, y: 20 },
  whileInView: { opacity: 1, y: 0 },
  viewport: revealViewport,
  transition: { duration: 0.6, ease: EASE_POWER3_OUT },
} as const;

/** stagger container for grids/lists of pills, cards, or icons. */
export const staggerContainer = (stagger = 0.06) => ({
  hidden: {},
  visible: { transition: { staggerChildren: stagger } },
});

/** overshoot pop-in used for individual items inside a staggered grid. */
export const staggerItem = {
  hidden: { opacity: 0, y: 25, x: -10 },
  visible: { opacity: 1, y: 0, x: 0, transition: { duration: 0.45, ease: EASE_BACK_OUT } },
} as const;

/**
 * Counts a numeric value up from 0 over `duration` seconds once the element
 * scrolls into view, using the same 2.2s power3.out curve the reference
 * site drives its stat counters with. `suffix` (e.g. "+") is appended once
 * counting finishes. Returns [ref, display, progress] — progress (0-1)
 * drives a companion scaleX progress-bar fill.
 */
export const useCountUp = (
  target: number,
  { suffix = '', duration = 2200 }: { suffix?: string; duration?: number } = {}
): [RefObject<HTMLSpanElement | null>, string, number] => {
  const ref = useRef<HTMLSpanElement | null>(null);
  const inView = useInView(ref, { once: true, amount: 0.6 });
  const [display, setDisplay] = useState('0');
  const [progress, setProgress] = useState(0);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    if (!inView) return undefined;
    if (reduced) {
      setDisplay(`${target}${suffix}`);
      setProgress(1);
      return undefined;
    }

    let rafId: number;
    const start = performance.now();
    // matches GSAP's power3.out: 1 - (1 - t)^3... power3 uses an exponent of 3
    const powerOut = (t: number) => 1 - (1 - t) ** 3;

    const tick = (now: number) => {
      const t = Math.min((now - start) / duration, 1);
      const eased = powerOut(t);
      setDisplay(`${Math.round(target * eased)}${suffix}`);
      setProgress(eased);
      if (t < 1) rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [inView, target, suffix, duration, reduced]);

  return [ref, display, progress];
};
