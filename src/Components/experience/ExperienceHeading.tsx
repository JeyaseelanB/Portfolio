/* Author: Jeyaseelan B */
'use client';

import { ElbowArrow } from '../Icon/Arrows';

/**
 * The heading block: eyebrow, the oversized two-line statement, the yellow
 * rule that draws itself across under it, and the large decorative arrow that
 * sits behind the whole thing.
 *
 * The heading is NOT built with the page's shared `RevealText`. That component
 * animates word by word out of a blur against the CSS reveal system, which is
 * exactly right for a 46px section title — but this one is roughly twice that
 * size and wants a line-by-line reveal out of a hard mask, which is a different
 * effect and belongs to this section's GSAP timeline rather than to the global
 * stylesheet. The eyebrow chip and the `.accent-word` italic serif are still
 * the shared ones, so the section opens in the same voice as every other.
 *
 * `aria-label` carries the heading as one sentence and every visual fragment is
 * hidden, so assistive tech hears "Building experience. Creating impact." and
 * not four disconnected spans.
 */
const ExperienceHeading = () => (
  <header className="xp-head">
    <div className="xp-head__eyebrow section-eyebrow" data-xp="eyebrow">
      <span className="section-label">Professional journey / Experience</span>
      <span className="section-eyebrow__arrow" aria-hidden="true">
        <ElbowArrow size={18} stroke={1.2} />
      </span>
    </div>

    <h2
      className="xp-head__title"
      data-xp="heading"
      data-xp-drift="5"
      aria-label="Building experience. Creating impact."
    >
      <span className="xp-mask" aria-hidden="true">
        <span className="xp-mask__inner" data-xp-line>
          Building experience.
        </span>
      </span>
      <span className="xp-mask" aria-hidden="true">
        <span className="xp-mask__inner" data-xp-line>
          Creating <em className="accent-word">impact.</em>
        </span>
      </span>
    </h2>

    <div className="xp-head__rule" data-xp="rule" aria-hidden="true" />

    {/* The decorative arrow. Drawn rather than imported: the page's shared
        `DiagonalArrow` is a 24px control glyph whose stroke is compensated for
        small sizes, and scaling it to 200px gives a hairline that disappears.
        This is the same gesture at poster weight, and it drifts with the
        pointer through the section's one shared subscription. */}
    <svg
      className="xp-head__arrow"
      viewBox="0 0 120 120"
      fill="none"
      aria-hidden="true"
      focusable="false"
      data-xp-drift="10"
    >
      <path
        d="M14 106 106 14M50 14h56v56"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  </header>
);

export default ExperienceHeading;
