/* Author: Jeyaseelan B */
'use client';

import { useRef } from 'react';
import ExperienceHeading from '../../Components/experience/ExperienceHeading';
import ExperienceStats from '../../Components/experience/ExperienceStats';
import CareerTimeline from '../../Components/experience/CareerTimeline';
import CareerClosing from '../../Components/experience/CareerClosing';
import { useExperienceEntrance, useExperiencePointer } from '../../lib/experienceMotion';
import { useScrollTriggerRefresh } from '../../lib/workMotion';
import { usePointerEffectsEnabled } from '../../hooks/useReducedMotion';
import '../../Components/experience/Experience.scss';
import './Experience.scss';

/**
 * Experience.
 *
 * What this replaced: two accordion rows on a warm near-black slab, with 22px
 * company names, every responsibility folded away behind a plus, a sticky
 * heading, and a screen of empty page under the second row. It read as a CV
 * table that had been given a dark background.
 *
 * What it is now: an editorial spread — an oversized two-line statement, three
 * derived figures, and a scroll-driven career rail with a graphical panel per
 * role. Nothing is hidden that a reader needs: company, designation, dates,
 * how long each role ran, location, the full stack and the first three
 * responsibilities are all on the page before anything is clicked.
 *
 * The section owns almost nothing. The motion lives in
 * src/lib/experienceMotion.ts, the cursor and the magnetic pull are the page's
 * shared ones, and src/data/portfolio decides what there is to draw — so this
 * file is four blocks and three page-level concerns.
 *
 * `data-tone="dark"` sits on the inner slab rather than on the <section>. The
 * section's last few rem are a gradient down into the light page below, and
 * the header decides its own colour by hit-testing whatever is under it: with
 * the attribute on the <section> the bar would still think it was over a dark
 * surface while sitting on a nearly white one, and paint itself white on
 * white. The slab stops where the dark does.
 */
const Experience = () => {
  const rootRef = useRef<HTMLElement>(null);
  const pointerEffects = usePointerEffectsEnabled();

  useExperienceEntrance(rootRef);
  /* The section's own height changes after its triggers are built — a webfont
     settles, the lazy chunks above it arrive, a panel expands. Same refresh
     the Work section uses, for the same reason. */
  useScrollTriggerRefresh();
  useExperiencePointer(rootRef, pointerEffects);

  return (
    <section id="experience" className="experience" ref={rootRef}>
      <div className="experience__slab" data-tone="dark">
        {/* The decorative layer: a thin grid, two soft orbits and the
            cursor-following wash. One element, painted entirely in CSS, under
            everything and inert to the pointer. */}
        <div className="experience__deco" aria-hidden="true">
          <span className="experience__grid-lines" />
          <span className="experience__orbit experience__orbit--a" data-xp-drift="8" />
          <span className="experience__orbit experience__orbit--b" data-xp-drift="12" />
          <span className="experience__spotlight" />
        </div>

        <div className="container experience__inner">
          <ExperienceHeading />
          <ExperienceStats />
          <CareerTimeline />
          <CareerClosing />
        </div>
      </div>

      {/* The hand-off into Contact. A band of pure gradient rather than a hard
          edge — and deliberately outside the dark slab, so the header reads it
          as the light surface it mostly is. */}
      <div className="experience__exit" aria-hidden="true" />
    </section>
  );
};

export default Experience;
