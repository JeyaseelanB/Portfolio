/* Author: Jeyaseelan B */
'use client';

import type { ReactNode } from 'react';
import { useMagneticEffect } from '../../hooks/useMagneticEffect';
import './MagneticButton.scss';

export interface MagneticButtonProps {
  children: ReactNode;
  className?: string;
  /** Max px the wrapper travels toward the cursor. The brief's 8-15 band. */
  strength?: number;
  /** Max px any `[data-magnetic-text]` descendant travels, on a slower ease. */
  textStrength?: number;
  /** How far outside its own box the pull starts. */
  radius?: number;
  /** Turns the pull off without unmounting — e.g. while the opening runs. */
  disabled?: boolean;
  /** `block` when the wrapper has to fill a grid or flex cell. */
  display?: 'inline-flex' | 'block';
}

/**
 * Wraps a control so it leans toward an approaching cursor.
 *
 * It is a WRAPPER rather than a polymorphic `as`-prop component, and that is
 * the whole design. The alternative — `<MagneticButton as={Link} href=…>` —
 * means reproducing the prop types of every element it could render, and in
 * this codebase that includes `next/link`, a plain `<a download>` and a
 * `<button type="submit">`. A wrapper keeps those untouched: the real control
 * stays exactly the element it was, with its own props, its own ref and its
 * own accessible semantics, and only gains a parent that moves.
 *
 * Three consequences worth stating, because each one is a requirement:
 *
 *  - **The hit area is never changed.** A transform moves the element and its
 *    hit box together, so the control is still exactly where it looks.
 *  - **Keyboard access is untouched.** The wrapper is a plain `<span>` with no
 *    tabindex and no role; focus, Enter and Space all land on the real control
 *    inside it.
 *  - **It is inert where it should be.** `useMagneticEffect` is gated on a
 *    fine pointer and on `prefers-reduced-motion`, so on a phone and for a
 *    visitor who asked for less motion this renders a `<span>` that does
 *    nothing at all.
 */
const MagneticButton = ({
  children,
  className,
  strength = 12,
  textStrength = 5,
  radius = 70,
  disabled = false,
  display = 'inline-flex',
}: MagneticButtonProps) => {
  const ref = useMagneticEffect<HTMLSpanElement>({
    strength,
    textStrength,
    radius,
    disabled,
  });

  return (
    <span
      ref={ref}
      className={`magnetic${display === 'block' ? ' magnetic--block' : ''}${
        className ? ` ${className}` : ''
      }`}
    >
      {children}
    </span>
  );
};

export default MagneticButton;
