'use client';

import { Fragment, useMemo, type ElementType } from 'react';
import './RevealText.scss';

type RevealTextProps = {
  as?: ElementType;
  /**
   * The heading. A newline forces a line break, and `*starred words*` are
   * set in the italic serif accent face — the reference marks its accent
   * phrases in CMS copy exactly this way.
   */
  text: string;
  className?: string;
  /** Pin the start time in seconds instead of taking the reading-order slot. */
  delay?: number;
  /** Ceiling for the gap between consecutive words, in milliseconds. */
  stagger?: number;
};

type Word = { text: string; accent: boolean };

/**
 * Splits one line into words, carrying an `accent` flag through from the
 * `*...*` spans. The markers can wrap several words, and they are stripped
 * from both the rendered text and the accessible label.
 */
const parseLine = (line: string): Word[] => {
  const words: Word[] = [];
  // split on the markers, keeping them so the segments alternate
  for (const [i, segment] of line.split('*').entries()) {
    if (!segment) continue;
    const accent = i % 2 === 1;
    for (const text of segment.trim().split(/\s+/)) {
      if (text) words.push({ text, accent });
    }
  }
  return words;
};

/**
 * Word-by-word heading reveal: each word lifts a third of an em and resolves
 * out of an 8px blur, a stagger apart.
 *
 * Nothing animates from here. The words are plain spans carrying their index
 * in `--i`, and the stylesheet does the rest once the observer in
 * src/lib/reveal.ts marks the heading as in view — so a long heading is a
 * dozen static spans, not a dozen live motion components.
 *
 * One word of an otherwise sans headline set in italic serif is the single
 * most identifying detail of the reference's typography, which is why the
 * accent face is wired into the heading component rather than left to each
 * call site to remember.
 */
const RevealText = ({
  as: Tag = 'span',
  text,
  className = '',
  delay,
  stagger = 40,
}: RevealTextProps) => {
  const raw = String(text);
  const lines = useMemo(() => raw.split('\n').map(parseLine), [raw]);
  const label = useMemo(
    () => lines.map((words) => words.map((w) => w.text).join(' ')).join(' '),
    [lines]
  );

  /* `--i` has to keep counting across a line break, or the second line would
     restart at zero and land underneath the first instead of after it. */
  let wordIndex = 0;

  /* The gap between words is capped so the whole heading still lands inside
     800ms however many words it has. At the flat 40ms it was, a long line
     would still be arriving a second after the short one above it had
     settled, which reads as the page struggling rather than as a reveal. */
  const count = lines.reduce((total, words) => total + words.length, 0);
  const step = Math.min(stagger, count > 0 ? 800 / count : stagger);

  return (
    <Tag
      className={`reveal-text ${className}`.trim()}
      data-reveal="words"
      data-reveal-delay={delay === undefined ? undefined : delay}
      style={{ ['--rv-step' as string]: `${step}ms` }}
      aria-label={label}
    >
      {lines.map((words, li) => (
        <span className="reveal-text__line" key={`line-${li}`} aria-hidden="true">
          {words.map((word, i) => (
            <Fragment key={`${word.text}-${li}-${i}`}>
              <span
                className={`rv-w${word.accent ? ' accent-word' : ''}`}
                style={{ ['--i' as string]: wordIndex++ }}
              >
                {word.text}
              </span>
              {/* the gap is a text node between the boxes rather than
                  whitespace inside one: a trailing space inside an
                  inline-block is trimmed, which would run the words
                  together, and a non-breaking space inside it would travel
                  with the word as it lifts */}
              {i < words.length - 1 ? ' ' : null}
            </Fragment>
          ))}
        </span>
      ))}
    </Tag>
  );
};

export default RevealText;
