/* Author: Jeyaseelan B */
'use client';

import { useRef } from 'react';
import SkillsHeading from '../../Components/skills/SkillsHeading';
import SkillsBentoGrid from '../../Components/skills/SkillsBentoGrid';
import TechnologyMarquee from '../../Components/skills/TechnologyMarquee';
import { useSkillsEntrance, useSkillsPointer } from '../../lib/skillsMotion';
import { useScrollTriggerRefresh } from '../../lib/workMotion';
import { usePointerEffectsEnabled } from '../../hooks/useReducedMotion';
import '../../Components/skills/Skills.scss';
import './Skills.scss';

/**
 * Skills.
 *
 * What this replaced: five identical rows on a hairline table — a label on
 * the left, a wrap of small grey pills on the right, a divider under each,
 * and a screen of empty page between the heading and the first row. Every
 * category looked the same because every category WAS the same component
 * with a different array, and nothing on it moved, responded or explained
 * anything. It listed technologies; it did not demonstrate any of them.
 *
 * What it is now: an asymmetric twelve-column bento where each category is
 * drawn as the thing it is — the frontend stack as an orbit around the
 * initials, styling as one layout reflowing across three device widths,
 * state as a forking data-flow diagram, the tools as magnetic logos that
 * find their brand colour under the cursor, and the engineering skills as a
 * dark editorial panel with a code editor typing itself out.
 *
 * The section owns almost nothing. The motion lives in
 * src/lib/skillsMotion.ts, the cursor and the magnetic pull are the page's
 * shared ones, and src/data/portfolio decides what there is to draw — so
 * this file is three blocks and three page-level concerns.
 *
 * Every technology that was in the old list is still here, with the same
 * names in the same five categories. Nothing was added: no proficiency
 * percentages, no star ratings, no years-per-technology, no certifications.
 */
const Skills = () => {
  const rootRef = useRef<HTMLElement>(null);
  const pointerEffects = usePointerEffectsEnabled();

  useSkillsEntrance(rootRef);
  /* The section's own height changes after its triggers are built — a
     webfont settles, the lazy chunks above it arrive. Same refresh the Work
     and Experience sections use, for the same reason. */
  useScrollTriggerRefresh();
  useSkillsPointer(rootRef, pointerEffects);

  return (
    <section id="skills" className="skills section" ref={rootRef}>
      {/* The decorative layer: a thin drafting grid and the cursor-following
          wash. One element, painted entirely in CSS, under everything and
          inert to the pointer. */}
      <div className="skills__deco" aria-hidden="true">
        <span className="skills__grid-lines" />
        <span className="skills__spotlight" />
      </div>

      <div className="container skills__inner">
        <SkillsHeading />
        <TechnologyMarquee />
        <SkillsBentoGrid />
      </div>
    </section>
  );
};

export default Skills;
