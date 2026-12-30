'use client';

import type { ReactNode } from 'react';
import './StackSection.scss';

type StackSectionProps = {
  children: ReactNode;
  className?: string;
};

/**
 * A plain wrapper now. It used to dim each section to 50% opacity as the
 * section left through the top of the viewport, which worked on the old
 * black page — content faded into the background it was leaving against.
 * On paper it does the opposite: the text greys out and the section reads as
 * unfinished rather than as receding, and the reference has no equivalent
 * effect at all. The component stays so the lazy-chunk boundaries above it
 * are untouched, and so restoring the effect is a local change.
 */
const StackSection = ({ children, className = '' }: StackSectionProps) => (
  <div className={`stack-section ${className}`.trim()}>{children}</div>
);

export default StackSection;
