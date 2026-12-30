/* Author: Jeyaseelan B */
'use client';

type TimelineMilestoneProps = {
  /** 1-based position in the career, printed beside the dot. */
  index: number;
  /** The running role gets a slow pulse instead of a static ring. */
  current: boolean;
};

/**
 * One dot on the career rail.
 *
 * Entirely decorative: everything it indicates — which role, in what order,
 * whether it is the current one — is written out in words in the panel next to
 * it, so this carries `aria-hidden` and a screen reader never hears a count of
 * concentric circles.
 *
 * `data-xp-milestone` is the hook `useTimelineProgress` lights as the dot
 * reaches the fold. The lit state is additive — the dot is already visible,
 * sized and placed before anything runs — so a visitor with JavaScript off, or
 * one who has asked for reduced motion, still gets a readable rail rather than
 * a column of empty rings.
 */
const TimelineMilestone = ({ index, current }: TimelineMilestoneProps) => (
  <div
    className="xp-milestone"
    data-xp-milestone
    data-current={current ? '' : undefined}
    aria-hidden="true"
  >
    <span className="xp-milestone__halo" />
    <span className="xp-milestone__ring" />
    <span className="xp-milestone__dot" />
    <span className="xp-milestone__index">{String(index).padStart(2, '0')}</span>
  </div>
);

export default TimelineMilestone;
