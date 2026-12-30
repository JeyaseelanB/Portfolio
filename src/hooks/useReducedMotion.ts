/* Author: Jeyaseelan B */
'use client';

import { useEffect, useState } from 'react';

/**
 * Live `prefers-reduced-motion`, not a snapshot.
 *
 * Subscribed rather than read once because several of the effects this gates
 * are infinite loops — a visitor who turns Reduce Motion on while the tab is
 * open was previously stuck with them for the life of the page.
 *
 * Starts `false` on purpose: the first render happens before any media query
 * can be consulted, and the effect corrects it in the same commit. Starting
 * `true` would make every motion-gated branch flash its static fallback first.
 */
export const useReducedMotion = (): boolean => {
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

/**
 * True when the primary input device can hover and points precisely — a mouse
 * or a trackpad, not a finger.
 *
 * Every pointer-driven effect on the page is gated on this AND on
 * `useReducedMotion`. Together they are the whole "is this visitor getting the
 * interactive layer" question, which is why they live in one file.
 */
export const useFinePointer = (): boolean => {
  const [fine, setFine] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(pointer: fine) and (hover: hover)');
    const update = () => setFine(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  return fine;
};

/** The common gate: pointer effects run only when both of the above allow it. */
export const usePointerEffectsEnabled = (): boolean => {
  const reduced = useReducedMotion();
  const fine = useFinePointer();
  return fine && !reduced;
};
