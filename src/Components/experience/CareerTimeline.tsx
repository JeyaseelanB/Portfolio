/* Author: Jeyaseelan B */
'use client';

import { useRef } from 'react';
import CompanyPanel from './CompanyPanel';
import TimelineMilestone from './TimelineMilestone';
import { useLiveMonth, useTimelineProgress } from '../../lib/experienceMotion';
import { EXPERIENCE } from '../../data/portfolio';

/**
 * The career rail and the panels hanging off it.
 *
 * The rail stays on the left at every width rather than zig-zagging around a
 * centred spine. A centred rail is the usual choice for this layout and it is
 * the usual source of its bugs: it needs two mirrored grid definitions, it
 * breaks the moment a company name is long enough to wrap, and it has to be
 * thrown away and rebuilt as a left rail below 900px anyway. One rail that
 * never moves means the asymmetry can live where it reads better — in the
 * panels' own indent and internal composition, which `CompanyPanel` alternates
 * from the index.
 *
 * `useLiveMonth` is called once, here, and the month is passed down. Each
 * panel needs it to say how long its role ran, and a hook per panel would mean
 * a mount effect and a state update per company for one value they all share.
 *
 * The list is `<ol>` because the order is the point — this is a sequence of
 * roles in time, not a bag of them.
 */
const CareerTimeline = () => {
  const railRef = useRef<HTMLDivElement>(null);
  const asOf = useLiveMonth();

  useTimelineProgress(railRef);

  return (
    <div className="xp-timeline" ref={railRef}>
      {/* Masked at both ends so the line fades in and out rather than
          stopping dead above the first dot and below the last. */}
      <div className="xp-timeline__rail" aria-hidden="true">
        <span className="xp-timeline__track" />
        <span className="xp-timeline__fill" data-xp-fill />
      </div>

      <ol className="xp-timeline__list">
        {EXPERIENCE.map((role, i) => (
          <li className="xp-timeline__item" key={role.id}>
            <TimelineMilestone index={i + 1} current={role.current} />
            <CompanyPanel role={role} index={i + 1} asOf={asOf} />
          </li>
        ))}
      </ol>
    </div>
  );
};

export default CareerTimeline;
