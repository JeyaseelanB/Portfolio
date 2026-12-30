/* Author: Jeyaseelan B */
'use client';

import { useRef, type ReactElement } from 'react';
import AnimatedCodeEditor from './AnimatedCodeEditor';
import { useActiveWhenVisible } from '../../lib/skillsMotion';
import type { SkillCategory } from '../../data/portfolio';

/**
 * The closing panel: the part of frontend work that has no pixels.
 *
 * Five skills, each with a drawing of what it actually is rather than an
 * icon standing in for it — a request going out and a response coming back,
 * a lock closing, a gauge sweeping, four components wired together, three
 * rows of a table. All five are a handful of `<rect>`s and `<path>`s with
 * CSS keyframes on them; none of them is an image, a sprite or a Lottie
 * file, and the whole set costs less than one logo PNG would.
 *
 * Everything moves only while `data-live` is on the list, which the shared
 * visibility hook sets when the panel is actually on screen and the tab is
 * in front — and never under reduced motion.
 *
 * ── the one number that is not here ──────────────────────────────────────
 * The performance drawing is a gauge with no scale and no figure on it. A
 * portfolio that prints "98 Lighthouse" next to a skill is quoting a
 * benchmark nobody ran, against a site nobody named. The sweep says "this is
 * measured and tuned"; it does not claim a score.
 */

type EngineeringProps = { category: SkillCategory };

/* ── the five drawings ───────────────────────────────────────────────────
   One fixed viewBox for all of them, so the row reads as a set rather than
   as five unrelated graphics at five different optical sizes. */

const VIEW = '0 0 72 48';

const RestApiArt = (): ReactElement => (
  <svg viewBox={VIEW} className="sk-art sk-art--rest" fill="none" focusable="false">
    <rect className="sk-art__box" x="2.5" y="12.5" width="17" height="23" rx="3.5" />
    <path className="sk-art__detail" d="M6.5 18h9M6.5 22h6" />

    <g className="sk-art__stack">
      <rect className="sk-art__box" x="52.5" y="11.5" width="17" height="7" rx="2.5" />
      <rect className="sk-art__box" x="52.5" y="20.5" width="17" height="7" rx="2.5" />
      <rect className="sk-art__box" x="52.5" y="29.5" width="17" height="7" rx="2.5" />
    </g>

    <path className="sk-art__lane" d="M20 18h32" />
    <path className="sk-art__lane" d="M52 30H20" />

    <circle className="sk-art__packet sk-art__packet--out" cx="20" cy="18" r="2.6" />
    <circle className="sk-art__packet sk-art__packet--back" cx="52" cy="30" r="2.6" />
  </svg>
);

const AuthArt = (): ReactElement => (
  <svg viewBox={VIEW} className="sk-art sk-art--auth" fill="none" focusable="false">
    <path
      className="sk-art__shield"
      d="M36 4.5 52 10v12.5c0 9.3-6.6 17.4-16 21-9.4-3.6-16-11.7-16-21V10z"
    />
    <rect className="sk-art__lock-body" x="29.5" y="23.5" width="13" height="10" rx="2.5" />
    <path className="sk-art__shackle" d="M32 23.5v-3a4 4 0 0 1 8 0v3" />
    <circle className="sk-art__keyhole" cx="36" cy="28.5" r="1.6" />
  </svg>
);

const PerformanceArt = (): ReactElement => (
  <svg viewBox={VIEW} className="sk-art sk-art--perf" fill="none" focusable="false">
    <path className="sk-art__track" d="M14 36a22 22 0 0 1 44 0" />
    <path className="sk-art__arc" d="M14 36a22 22 0 0 1 44 0" />
    <g className="sk-art__needle">
      <path d="M36 36 24 24" />
    </g>
    <circle className="sk-art__pivot" cx="36" cy="36" r="2.8" />
    <path className="sk-art__ticks" d="M17 28.5l3 1.5M36 14v3M55 28.5l-3 1.5" />
  </svg>
);

const ArchitectureArt = (): ReactElement => (
  <svg viewBox={VIEW} className="sk-art sk-art--arch" fill="none" focusable="false">
    <path className="sk-art__link" d="M36 14v8M22 30h28M22 30v-8M50 30v-8" />
    <rect className="sk-art__node" data-i="0" x="28.5" y="5.5" width="15" height="9" rx="2.5" />
    <rect className="sk-art__node" data-i="1" x="14.5" y="29.5" width="15" height="9" rx="2.5" />
    <rect className="sk-art__node" data-i="2" x="28.5" y="29.5" width="15" height="9" rx="2.5" />
    <rect className="sk-art__node" data-i="3" x="42.5" y="29.5" width="15" height="9" rx="2.5" />
  </svg>
);

const SqlArt = (): ReactElement => (
  <svg viewBox={VIEW} className="sk-art sk-art--sql" fill="none" focusable="false">
    <ellipse className="sk-art__disc" cx="36" cy="11" rx="15" ry="5.5" />
    <path className="sk-art__drum" d="M21 11v26c0 3 6.7 5.5 15 5.5s15-2.5 15-5.5V11" />
    <path className="sk-art__row" data-i="0" d="M23.5 20.5c3 1.7 7.6 2.6 12.5 2.6s9.5-.9 12.5-2.6" />
    <path className="sk-art__row" data-i="1" d="M23.5 28.5c3 1.7 7.6 2.6 12.5 2.6s9.5-.9 12.5-2.6" />
    <path className="sk-art__row" data-i="2" d="M23.5 36c3 1.7 7.6 2.6 12.5 2.6S45.5 37.7 48.5 36" />
  </svg>
);

const ART: Record<string, () => ReactElement> = {
  'rest-api': RestApiArt,
  authentication: AuthArt,
  performance: PerformanceArt,
  architecture: ArchitectureArt,
  sql: SqlArt,
};

const EngineeringSkills = ({ category }: EngineeringProps) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const live = useActiveWhenVisible(cardRef);

  return (
    <article
      className="sk-card sk-card--engineering"
      data-sk="panel"
      data-tone="dark"
      ref={cardRef}
      aria-labelledby={`sk-title-${category.id}`}
    >
      <div className="sk-eng__top">
        <div className="sk-eng__intro">
          <span className="sk-card__index">05</span>
          <h3 className="sk-card__title sk-card__title--lg" id={`sk-title-${category.id}`}>
            {category.title}
          </h3>
          <p className="sk-card__note">{category.description}</p>
        </div>

        <AnimatedCodeEditor />
      </div>

      <ul className="sk-eng__grid" data-live={live ? '' : undefined}>
        {category.skills.map((skill) => {
          const Art = ART[skill.id];
          return (
            <li className="sk-eng__item" key={skill.id} data-sk-stagger data-cursor="tech">
              <span className="sk-eng__art" aria-hidden="true">
                {Art ? <Art /> : null}
              </span>
              <h4 className="sk-eng__name">{skill.name}</h4>
              <p className="sk-eng__desc">{skill.description}</p>
            </li>
          );
        })}
      </ul>
    </article>
  );
};

export default EngineeringSkills;
