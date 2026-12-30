/* Author: Jeyaseelan B */
'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { DiagonalArrow } from '../Icon/Arrows';

/**
 * The pieces every Work layout is assembled from. They live here rather than
 * in ProjectShowcase so the four variants can import them without importing
 * the dispatcher that imports the four variants.
 */

/**
 * Relative luminance, so a project's own brand colour can decide whether the
 * panel it paints needs light or dark text. The alternative was a second data
 * field saying "this one is dark", which is one more thing to forget to change
 * when a colour changes.
 */
export const isDarkHex = (hex: string): boolean => {
  const raw = hex.replace('#', '');
  const full =
    raw.length === 3
      ? raw
          .split('')
          .map((c) => c + c)
          .join('')
      : raw;
  const n = Number.parseInt(full, 16);
  if (Number.isNaN(n)) return false;
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255 < 0.5;
};

/**
 * The large index. Not decorative — it is the only thing that tells a reader
 * how far through the set they are, now that there is no carousel counter.
 */
export const ProjectNumber = ({ num, total }: { num: string; total: number }) => (
  <p className="wk-num" data-wk="num">
    <span className="wk-num__value">{num}</span>
    <span className="wk-num__total" aria-hidden="true">
      / {String(total).padStart(2, '0')}
    </span>
  </p>
);

/**
 * A masked word reveal: one clip box per word, so the stagger reads left to
 * right and a long title still wraps like ordinary text.
 *
 * The word gap is a margin rather than a space — a trailing space inside an
 * inline-block is trimmed and the words would run together — which means this
 * carries no readable whitespace and every box is hidden from assistive tech.
 * **The caller owns the accessible name**: either an `aria-label` on the link
 * wrapping this, or a visually-hidden copy of the text beside it. A heading
 * built only out of these and nothing else is an empty heading.
 *
 * `mark` is the handle the GSAP entrance uses (see src/lib/workMotion.ts).
 * Passing `undefined` opts out, for the one heading — the section's own — that
 * is revealed by the page's CSS reveal system instead.
 *
 * `startIndex` continues the `--i` counter across a multi-line heading, so the
 * second line carries on the stagger rather than restarting under the first.
 */
export const MaskedWords = ({
  text,
  className = '',
  startIndex = 0,
  mark = 'title',
}: {
  text: string;
  className?: string;
  startIndex?: number;
  mark?: string;
}) => (
  <span className={`wk-masked ${className}`.trim()} data-wk={mark} aria-hidden="true">
    {text.split(/\s+/).map((word, i) => (
      <span className="wk-mask" key={`${word}-${i}`}>
        <span className="wk-mask__inner" style={{ ['--i' as string]: startIndex + i }}>
          {word}
        </span>
      </span>
    ))}
  </span>
);

/**
 * The project name, as the link into its case study. The arrow rotates and
 * the rule draws on hover (see `.wk-title` in Work.scss); `data-flip` is what
 * the shared-element transition looks for.
 */
export const ProjectTitle = ({
  title,
  slug,
  className = '',
}: {
  title: string;
  slug: string;
  className?: string;
}) => (
  <h3 className={`wk-title ${className}`.trim()}>
    <Link
      href={`/work/${slug}`}
      className="wk-title__link"
      data-cursor="action"
      data-flip=""
      aria-label={`View case study: ${title}`}
    >
      <MaskedWords text={title} className="wk-title__text" />
      <DiagonalArrow size={28} stroke={1.4} className="wk-title__arrow" />
      <span className="wk-title__rule" aria-hidden="true" />
    </Link>
  </h3>
);

/** The eyebrow over a showcase: discipline, in mono caps. */
export const ProjectCategory = ({ children }: { children: ReactNode }) => (
  <p className="wk-category">{children}</p>
);

/**
 * The device composition, as a link.
 *
 * The brief asks for the preview itself to open the case study, which means
 * it has to be a real anchor rather than a div with a click handler — a
 * handler is invisible to the keyboard, unopenable in a new tab, and gives
 * the browser nothing to show in the status bar.
 *
 * `tabIndex={-1}` is the one concession: the title above it and the button
 * below it already go to the same page, and three tab stops per project —
 * eighteen across the section — is a worse keyboard experience than two. It
 * stays in the accessibility tree, named, and reachable by every other means.
 *
 * `data-cursor="project"` is what expands the page's shared cursor into its
 * yellow "View project" disc; `data-flip` is the transition's handle.
 */
export const StageLink = ({
  slug,
  title,
  className,
  children,
}: {
  slug: string;
  title: string;
  className: string;
  children: ReactNode;
}) => (
  <Link
    href={`/work/${slug}`}
    className={className}
    data-cursor="project"
    data-flip=""
    tabIndex={-1}
    aria-label={`View case study: ${title}`}
  >
    {children}
  </Link>
);
