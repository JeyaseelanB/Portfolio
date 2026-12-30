'use client';

import type { ComponentPropsWithRef, ElementType, ReactNode } from 'react';

/**
 * Thin wrappers over the attribute contract in src/styles/reveal.scss. They
 * render ordinary markup with `data-reveal` on it — there is no state, no
 * effect and no motion component here, so a section full of these costs the
 * same as a section of plain divs.
 */

export type RevealKind =
  /** lift out of a blur — paragraphs, cards, rows */
  | 'block'
  /** overshooting scale from nothing — icons, pills, discs */
  | 'pop'
  /** frame uncovers upward while the picture settles out of an over-scale */
  | 'img'
  /** rounded clip wipe, left to right — buttons and chips */
  | 'wipe'
  /** a rule drawing itself across, from whichever edge it is anchored to */
  | 'line-x'
  /** container only unhides; the `.rv-w` spans inside do the work */
  | 'words';

type RevealProps<T extends ElementType> = {
  as?: T;
  kind?: RevealKind;
  /** Pin the start time in seconds instead of taking the reading-order slot. */
  delay?: number;
  /** Hold the element back — e.g. while its data is still loading. */
  hold?: boolean;
  children?: ReactNode;
  /* React 19 passes `ref` through as an ordinary prop, so it lands on the
     host element via the spread below — no forwardRef wrapper needed. */
} & Omit<ComponentPropsWithRef<T>, 'as' | 'children'>;

/**
 * `delay` opts out of the automatic stagger. Left off, the observer gives the
 * element its slot in reading order among everything arriving on the same
 * tick, which is almost always what you want — pin it only to hold one
 * element back behind a group it would otherwise land with.
 */
export const Reveal = <T extends ElementType = 'div'>({
  as,
  kind = 'block',
  delay,
  hold = false,
  children,
  ...rest
}: RevealProps<T>) => {
  const Tag = (as ?? 'div') as ElementType;

  return (
    <Tag
      data-reveal={kind}
      data-reveal-delay={delay === undefined ? undefined : delay}
      data-reveal-hold={hold ? '' : undefined}
      {...rest}
    >
      {children}
    </Tag>
  );
};

type TextReelProps = {
  /** Every value the reel can show, in order. */
  values: readonly string[];
  /** Index of the one currently parked in the window. */
  index: number;
  className?: string;
};

/**
 * Slot-machine roller. The window is exactly one line tall and the strip is
 * shifted by whole lines, so changing `index` rolls to the new value instead
 * of swapping it — the digit that changes is the only thing that moves.
 *
 * The strip holds every value at once, so it is hidden from assistive tech
 * and the one currently showing is mirrored into a visually-hidden span.
 * `aria-live` is deliberately absent: these roll on scroll, and announcing
 * each step would talk over everything else on the page.
 */
export const TextReel = ({ values, index, className = '' }: TextReelProps) => {
  const safe = Math.max(0, Math.min(values.length - 1, index));

  return (
    <span className={`rv-reel ${className}`.trim()}>
      <span className="rv-reel__label">{values[safe]}</span>
      <span className="rv-strip" style={{ ['--to' as string]: safe }} aria-hidden="true">
        {values.map((value, i) => (
          <span key={`${value}-${i}`}>{value}</span>
        ))}
      </span>
    </span>
  );
};
