/* Author: Jeyaseelan B */
'use client';

import { useId, useState, type CSSProperties, type TransitionEvent } from 'react';
import { LuCalendar, LuMapPin, LuHourglass, LuPlus } from 'react-icons/lu';
import MagneticButton from '../animations/MagneticButton';
import { DiagonalArrow } from '../Icon/Arrows';
import TechnologyStack from './TechnologyStack';
import { refreshExperienceTriggers } from '../../lib/experienceMotion';
import {
  formatDuration,
  formatRange,
  roleMonths,
  type Experience,
  type MonthStamp,
} from '../../data/portfolio';

/** Responsibilities shown without asking. The rest live behind the toggle. */
const PREVIEW_COUNT = 3;

type CompanyPanelProps = {
  role: Experience;
  /** 1-based, used for the oversized background number and the index chip. */
  index: number;
  /** The month "Present" currently means — see `useLiveMonth`. */
  asOf: MonthStamp;
};

/**
 * A lightweight drawing per panel, so the composition has something graphical
 * in it that is not a number or a rule.
 *
 * Two variants rather than one repeated: the first role is enterprise product
 * work, drawn as an application frame, and the second is component work, drawn
 * as code brackets. Both are hairline strokes at low alpha behind the content,
 * which is the whole budget they get — a decorative layer that competes with
 * the company name has failed at its job.
 */
const PanelGlyph = ({ variant }: { variant: number }) =>
  variant % 2 === 1 ? (
    <svg
      className="xp-panel__glyph"
      viewBox="0 0 160 120"
      fill="none"
      aria-hidden="true"
      focusable="false"
      data-xp-drift="7"
    >
      <rect x="1" y="1" width="158" height="118" rx="8" stroke="currentColor" />
      <path d="M1 25h158" stroke="currentColor" />
      <circle cx="14" cy="13" r="3" stroke="currentColor" />
      <circle cx="26" cy="13" r="3" stroke="currentColor" />
      <circle cx="38" cy="13" r="3" stroke="currentColor" />
      <rect x="14" y="40" width="44" height="66" rx="4" stroke="currentColor" />
      <path
        d="M72 42h74M72 58h74M72 74h50M72 90h62"
        stroke="currentColor"
        strokeLinecap="round"
      />
    </svg>
  ) : (
    <svg
      className="xp-panel__glyph"
      viewBox="0 0 160 120"
      fill="none"
      aria-hidden="true"
      focusable="false"
      data-xp-drift="7"
    >
      <path
        d="M46 22 12 60l34 38M114 22l34 38-34 38"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M92 16 68 104" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );

/**
 * One role, as a graphical panel rather than an accordion row.
 *
 * What is visible without touching anything: the index, the current-role flag,
 * the company, the designation, the date range, how long the role ran, the
 * location, the full technology stack, and the first three responsibilities.
 * The brief's rule — "do not hide all professional information inside
 * collapsed panels" — is the reason the preview exists at all; the toggle only
 * ever adds the remaining detail, it never guards the facts.
 *
 * The collapse is `grid-template-rows: 0fr -> 1fr` on each hidden item rather
 * than a measured max-height. Measured heights are what produce the sudden
 * jump at the end of an accordion animation, and they go wrong the moment a
 * line of text rewraps at a different width.
 *
 * Note what this component does NOT do: it registers no pointer listener. Its
 * hover states are CSS, its magnetic button comes from the shared hook, and
 * the section's one subscription drives everything that follows the cursor.
 */
const CompanyPanel = ({ role, index, asOf }: CompanyPanelProps) => {
  const [open, setOpen] = useState(false);
  const listId = useId();

  const extra = Math.max(0, role.responsibilities.length - PREVIEW_COUNT);
  const duration = formatDuration(roleMonths(role, asOf));
  const number = String(index).padStart(2, '0');

  /* The panel grows by a few hundred pixels, which moves everything below it —
     including the start/end positions every ScrollTrigger in this section was
     built against. Refreshing when the growth finishes, rather than on every
     frame of it, costs one measurement per click. */
  const handleTransitionEnd = (event: TransitionEvent<HTMLDivElement>) => {
    if (event.propertyName === 'grid-template-rows') refreshExperienceTriggers();
  };

  return (
    <article
      className={`xp-panel${open ? ' xp-panel--open' : ''}`}
      data-xp="panel"
      data-current={role.current ? '' : undefined}
      data-cursor="panel"
      aria-labelledby={`${listId}-company`}
    >
      <span className="xp-panel__ghost" aria-hidden="true" data-xp-drift="9">
        {number}
      </span>
      <span className="xp-panel__spot" aria-hidden="true" />
      <PanelGlyph variant={index} />

      <div className="xp-panel__body">
        <div className="xp-panel__top" data-xp-stagger>
          <span className="xp-panel__index">{number}</span>
          {role.current && (
            <span className="xp-panel__now">
              <span className="xp-panel__pulse" aria-hidden="true" />
              Current role
            </span>
          )}
        </div>

        <h3 className="xp-panel__company" id={`${listId}-company`} data-xp-stagger>
          <span className="xp-panel__company-text">{role.company}</span>
          <DiagonalArrow className="xp-panel__arrow" size={28} stroke={1.4} />
        </h3>

        <p className="xp-panel__role" data-xp-stagger>
          {role.designation}
        </p>

        <ul className="xp-panel__meta" data-xp-stagger>
          <li>
            <LuCalendar aria-hidden="true" />
            {formatRange(role)}
          </li>
          <li>
            <LuHourglass aria-hidden="true" />
            {duration}
          </li>
          <li>
            <LuMapPin aria-hidden="true" />
            {role.location}
          </li>
        </ul>

        <TechnologyStack technologies={role.technologies} company={role.company} />

        <div className="xp-panel__points-wrap" onTransitionEnd={handleTransitionEnd}>
          <ul className="xp-panel__points" id={`${listId}-points`}>
            {role.responsibilities.map((point, i) => {
              const hidden = i >= PREVIEW_COUNT;
              return (
                <li
                  className="xp-panel__point"
                  key={point}
                  data-extra={hidden ? '' : undefined}
                  data-xp-stagger={hidden ? undefined : ''}
                  /* Collapsed detail is out of the accessibility tree as well
                     as out of sight — a disclosure that only hides visually
                     announces content the button says is not there yet. */
                  aria-hidden={hidden && !open ? true : undefined}
                  style={
                    hidden
                      ? ({ ['--i' as string]: i - PREVIEW_COUNT } as CSSProperties)
                      : undefined
                  }
                >
                  <span>{point}</span>
                </li>
              );
            })}
          </ul>
        </div>

        {extra > 0 && (
          <MagneticButton className="xp-panel__explore-wrap" strength={10} textStrength={4}>
            <button
              type="button"
              className="xp-panel__explore"
              aria-expanded={open}
              aria-controls={`${listId}-points`}
              data-cursor="explore"
              onClick={() => setOpen((v) => !v)}
            >
              <span data-magnetic-text>
                {open ? 'Show less' : 'Explore responsibilities'}
                <span className="xp-panel__count" aria-hidden="true">
                  {open ? '' : `+${extra}`}
                </span>
              </span>
              <span className="xp-panel__explore-icon" aria-hidden="true">
                <LuPlus />
              </span>
            </button>
          </MagneticButton>
        )}
      </div>
    </article>
  );
};

export default CompanyPanel;
