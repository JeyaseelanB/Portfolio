/* Author: Jeyaseelan B */
'use client';

/**
 * Shared SVG goo (metaball) filter for the hero CTAs. Blurring then
 * hard-thresholding the alpha channel makes two separate shapes fuse into one
 * blob as soon as their blurred edges overlap — that's what lets the cursor
 * blob melt into the button instead of just sitting next to it.
 *
 * Rendered once per page (from HeroContent) so both buttons share one filter id.
 */
const GooFilter = () => (
  <svg className="hero-goo-defs" aria-hidden="true" focusable="false">
    <defs>
      <filter id="hero-btn-goo" x="-50%" y="-50%" width="200%" height="200%">
        <feGaussianBlur in="SourceGraphic" stdDeviation="11" result="blur" />
        <feColorMatrix
          in="blur"
          type="matrix"
          values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 26 -12"
        />
      </filter>
    </defs>
  </svg>
);

export default GooFilter;
