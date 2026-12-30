/* Author: Jeyaseelan B */
'use client';

import { Fragment } from 'react';
import Eyebrow from '../Eyebrow/Eyebrow';

/**
 * The section's opening statement.
 *
 * Two lines of oversized sans with one word carried in the italic serif
 * accent face, a yellow rule that draws itself across underneath, and an
 * oversized diagonal arrow that drifts with the pointer. The arrow and the
 * rule are decoration; the two lines and the paragraph are the content, and
 * both are plain markup that reads correctly with every script on the page
 * switched off.
 *
 * Nothing animates from here. The words are spans marked `data-sk-word`
 * inside a line mask, and src/lib/skillsMotion.ts drives them once the
 * section reaches the fold — so a long heading stays a handful of static
 * spans rather than a motion component per word.
 */

type Word = { text: string; accent?: boolean };

/**
 * One array per rendered line. The break is content, not reflow: "Tools I
 * use. / Things I build." is a two-beat statement, and letting it wrap
 * wherever the viewport happens to land would turn it into one sentence.
 */
const HEADING_LINES: Word[][] = [
  [{ text: 'Tools' }, { text: 'I' }, { text: 'use.' }],
  [{ text: 'Things' }, { text: 'I' }, { text: 'build.', accent: true }],
];

const HEADING_LABEL = HEADING_LINES.map((line) => line.map((w) => w.text).join(' ')).join(' ');

const SkillsHeading = () => (
  <header className="sk-heading">
    <div className="sk-heading__main">
      <div data-sk="eyebrow">
        <Eyebrow>Technology / My toolkit</Eyebrow>
      </div>

      {/* The accessible name is the flat sentence: the visible spans are a
          typographic composition, and read out one box at a time they are
          not one. */}
      <h2 className="sk-heading__title" data-sk="heading" aria-label={HEADING_LABEL}>
        {HEADING_LINES.map((line, li) => (
          <span className="sk-heading__line" key={`line-${li}`} aria-hidden="true">
            {line.map((word, i) => (
              <Fragment key={`${word.text}-${li}-${i}`}>
                <span className="sk-heading__word" data-sk-word>
                  {word.accent ? <i className="accent-word">{word.text}</i> : word.text}
                </span>
              </Fragment>
            ))}
          </span>
        ))}
      </h2>

      <span className="sk-heading__rule" data-sk="rule" aria-hidden="true" />
    </div>

    <div className="sk-heading__aside">
      {/* 12px of travel at most, which is the top of the brief's band — the
          arrow is the one element here with nothing underneath it to knock
          out of alignment. */}
      <span className="sk-heading__arrow" data-sk-drift="12" aria-hidden="true">
        <svg viewBox="0 0 64 64" fill="none" focusable="false">
          <path
            d="M14 14h36v36M14 50 50 14"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>

      <p className="sk-heading__lead" data-sk="lead">
        Combining technology, creativity and engineering to build scalable, responsive and
        meaningful digital experiences.
      </p>
    </div>
  </header>
);

export default SkillsHeading;
