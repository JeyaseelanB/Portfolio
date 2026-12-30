/* Author: Jeyaseelan B */
'use client';

import { useRef, type CSSProperties } from 'react';
import SkillIcon from './SkillIcon';
import { useActiveWhenVisible } from '../../lib/skillsMotion';
import { ALL_SKILLS } from '../../data/portfolio';

/**
 * The technology band under the heading.
 *
 * ── how the loop is seamless ─────────────────────────────────────────────
 * The track holds the list TWICE and travels exactly -50% of its own width,
 * so the moment the first copy has left, the second is sitting precisely
 * where the first began and the animation restarts with nothing to see. The
 * duplicate carries `aria-hidden`: a screen reader should hear the stack
 * once, not twice.
 *
 * It is one CSS animation on one element — a transform, so the compositor
 * owns it and the main thread never wakes for it. A JavaScript marquee here
 * would be a rAF loop running for the whole life of the page, competing with
 * the section's own effects for the same frames.
 *
 * ── it is decoration, and it says so ─────────────────────────────────────
 * Nothing here is the only place a technology appears: every one of these is
 * also named, with a description, inside the bento card for its category. So
 * when the movement is turned off — reduced motion, a hover, a tab in the
 * background, the section scrolled past — nothing is lost.
 *
 * The strip is focusable because under reduced motion it becomes a plain
 * horizontally scrollable region, and a scroll region a keyboard cannot
 * reach is a scroll region a keyboard user cannot read.
 */

/** Seconds for one full pass. Scaled off the list so adding a technology
    slows the band down rather than speeding every item up. */
const SECONDS_PER_ITEM = 2.6;

const TechnologyMarquee = () => {
  const rootRef = useRef<HTMLDivElement>(null);
  const live = useActiveWhenVisible(rootRef);

  const items = ALL_SKILLS.map((skill) => (
    <li
      key={skill.id}
      className="sk-marquee__item"
      data-cursor="tech"
      style={skill.brandColor ? ({ '--accent': skill.brandColor } as CSSProperties) : undefined}
    >
      <SkillIcon id={skill.id} className="sk-marquee__icon" />
      {skill.name}
    </li>
  ));

  return (
    <div
      className="sk-marquee"
      data-sk="marquee"
      ref={rootRef}
      data-live={live ? '' : undefined}
      tabIndex={0}
      role="group"
      aria-label="Technologies used across this stack"
      style={
        {
          '--sk-marquee-time': `${(ALL_SKILLS.length * SECONDS_PER_ITEM).toFixed(0)}s`,
        } as CSSProperties
      }
    >
      <div className="sk-marquee__track">
        <ul className="sk-marquee__row">{items}</ul>
        <ul className="sk-marquee__row" aria-hidden="true">
          {items}
        </ul>
      </div>
    </div>
  );
};

export default TechnologyMarquee;
