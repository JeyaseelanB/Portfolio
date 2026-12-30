/* Author: Jeyaseelan B */
'use client';

import { useRef } from 'react';
import ProjectShowcase from '../../Components/work/ProjectShowcase';
import WorkIntro from '../../Components/work/WorkIntro';
import { useProjectTransition } from '../../Components/work/ProjectTransition';
import { useScrollTriggerRefresh } from '../../lib/workMotion';
import { PROJECTS } from '../../data/projects';
import '../../Components/work/Work.scss';

/**
 * Projects.
 *
 * What this replaced: a pinned horizontal rail that consumed a screen and a
 * half of scroll to move six small tiles sideways, dimmed five of them to 35%
 * opacity at any moment, drained them to greyscale, clamped every blurb to
 * four lines, and told the reader to "Scroll" under a progress bar. Six
 * identical cards, most of them unreadable, in a fixed-height stage that left
 * a column of empty page down the left.
 *
 * What it is now: six full compositions, stacked vertically, each one drawn in
 * one of four layouts on its own brand colour, with the project's real desktop,
 * tablet and phone screenshots laid over it. Nothing is ever dimmed for not
 * being the active one — once a showcase has arrived it stays at full
 * strength, which is the single biggest readability change.
 *
 * The section owns almost nothing. The showcases carry their own motion
 * (src/lib/workMotion.ts), the cursor is the page's shared one, and the data
 * decides the layout — so this file is a list, an intro and two page-level
 * concerns that have nowhere better to live.
 */
const Work = () => {
  const rootRef = useRef<HTMLElement>(null);

  /* Six lazy screenshots and a webfont all change the page's height after the
     showcases' triggers were created. Without this they fire against the
     layout as it was at mount. */
  useScrollTriggerRefresh();

  /* Click interception for the case-study hand-off. It lives at the section
     root rather than on each link so there is one listener for all twelve. */
  useProjectTransition(rootRef);


  return (
    <section id="work" className="work section" ref={rootRef}>
      <WorkIntro count={PROJECTS.length} />

      <div className="work__list">
        {PROJECTS.map((project, index) => (
          <ProjectShowcase
            key={project.slug}
            project={project}
            /* How many earlier projects share this one's layout. The
               asymmetric variants flip left/right on it, so two projects in
               the same layout never sit the same way round — counting down
               the whole list instead would give every featured project the
               same parity and alternate nothing. */
            variantIndex={
              PROJECTS.slice(0, index).filter(
                (earlier) => earlier.layoutVariant === project.layoutVariant
              ).length
            }
            total={PROJECTS.length}
          />
        ))}
      </div>
    </section>
  );
};

export default Work;
