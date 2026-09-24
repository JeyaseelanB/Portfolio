/**
 * Scroll-motion helpers shared by the page sections.
 */
import { useEffect, useState } from 'react';

/** True once the visitor has asked for reduced motion (live, not a snapshot). */
export const usePrefersReducedMotion = () => {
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
