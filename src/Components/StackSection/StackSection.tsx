'use client';

import { useRef, type ReactNode } from 'react';
import { motion, useScroll, useTransform, useReducedMotion } from 'framer-motion';
import './StackSection.scss';

type StackSectionProps = {
  children: ReactNode;
  className?: string;
};

/**
 * Scroll-linked exit for a page section: it dims as it leaves through the top
 * of the viewport, so attention moves to the section arriving underneath.
 *
 * Deliberately opacity-only. Scaling or translating the wrapper shrinks it
 * away from its own layout box, and the page background shows through the
 * difference as an empty band above the next section.
 */
const StackSection = ({ children, className = '' }: StackSectionProps) => {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start start', 'end start'],
  });

  const opacity = useTransform(scrollYProgress, [0.6, 1], [1, 0.5]);

  if (reduced) {
    return <div className={`stack-section ${className}`}>{children}</div>;
  }

  return (
    <motion.div ref={ref} className={`stack-section ${className}`} style={{ opacity }}>
      {children}
    </motion.div>
  );
};

export default StackSection;
