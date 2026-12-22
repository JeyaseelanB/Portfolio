/* Author: Jeyaseelan B */
'use client';

import { motion, useTransform, type MotionValue } from 'framer-motion';
import SteelPanelOverlay from './SteelPanelOverlay';
import HeroPortrait from './HeroPortrait';
import { polyToClipPath, polyToTransformOrigin, type Poly } from './shardGeometry';

// eases each piece in like it's actually accelerating away under its own
// weight (slow to start, fast by the end) instead of sliding at a constant
// rate locked 1:1 to the scrollbar — the "steel plate" read depends on it
// looking like inertia, not a scrubbed keyframe
const EASE_IN = [0, 0.18, 0.5, 1];
const ease = (direction: number) => EASE_IN.map((t) => t * direction);

export type ShardDirection = {
  x: number;
  y: number;
  rotateZ: number;
  rotateX: number;
  rotateY: number;
};

type HeroShardPieceProps = {
  poly: Poly;
  pieceId: number;
  direction: ShardDirection;
  scrollYProgress: MotionValue<number>;
  reducedMotion: boolean;
};

/**
 * One plate of the hero card's scroll-triggered shatter: a full copy of the
 * smoke/portrait/steel visual stack, clipped to a single steel panel (the
 * same geometry the panel borders are drawn from, via `poly`), that tumbles
 * away on all three axes and fades along its own `direction` as
 * `scrollYProgress` runs 0->1. One per panel, so together they reconstruct
 * the intact card exactly at rest (progress 0) and break apart along the
 * seams already visible on the steel. A scroll-driven drop-shadow (which,
 * unlike box-shadow, follows the piece's actual clipped silhouette) sells
 * each piece as a solid plate casting a shadow as it separates, not a flat,
 * borderless cutout.
 */
const HeroShardPiece = ({
  poly,
  pieceId,
  direction,
  scrollYProgress,
  reducedMotion,
}: HeroShardPieceProps) => {
  const clipPath = polyToClipPath(poly);
  const transformOrigin = polyToTransformOrigin(poly);
  /* Compressed against the section-length scroll range Hero now drives this
     with: the travel is done by 0.92, leaving the tail of the range for the
     pieces to be gone rather than still drifting. Spreading it to 1 left
     8%-opacity fragments painting over the About heading below, since a
     piece's box is the whole container and nothing clips it to the hero. */
  const input = [0, 0.28, 0.65, 0.92];
  const off = reducedMotion ? () => [0, 0, 0, 0] : ease;

  const x = useTransform(scrollYProgress, input, off(direction.x));
  const y = useTransform(scrollYProgress, input, off(direction.y));
  const rotateZ = useTransform(scrollYProgress, input, off(direction.rotateZ));
  const rotateX = useTransform(scrollYProgress, input, off(direction.rotateX));
  const rotateY = useTransform(scrollYProgress, input, off(direction.rotateY));
  const scale = useTransform(scrollYProgress, [0, 0.92], reducedMotion ? [1, 1] : [1, 0.82]);
  /* reaches 0 at 0.92, i.e. just before the hero's bottom edge clears the
     viewport top — late enough that the plate is never gone while the hero
     still owns the screen, early enough not to ghost over the next section */
  const opacity = useTransform(
    scrollYProgress,
    [0, 0.68, 0.92],
    reducedMotion ? [1, 1, 1] : [1, 0.42, 0]
  );
  const shadow = useTransform(
    scrollYProgress,
    [0, 0.92],
    reducedMotion
      ? ['drop-shadow(0 0 0 rgba(0,0,0,0))', 'drop-shadow(0 0 0 rgba(0,0,0,0))']
      : ['drop-shadow(0 0 0 rgba(0,0,0,0))', 'drop-shadow(18px 26px 22px rgba(0,0,0,0.55))']
  );

  return (
    <motion.div
      className="hero__shard-piece"
      style={{
        clipPath,
        transformOrigin,
        x,
        y,
        rotateZ,
        rotateX,
        rotateY,
        scale,
        opacity,
        filter: shadow,
      }}
      aria-hidden="true"
    >
      {/* kept as individual siblings rather than wrapped together: a wrapper
          would open a stacking context and cut these layers' mix-blend-mode
          off from the backdrop they need to blend against */}
      <span className="hero__smoke hero__smoke--1" />
      <span className="hero__smoke hero__smoke--2" />
      <span className="hero__reflection" />
      <span className="hero__portrait-backlight" />
      <HeroPortrait decorative />
      <div className="hero__glass">
        <SteelPanelOverlay idSuffix={`-${pieceId}`} />
      </div>
    </motion.div>
  );
};

export default HeroShardPiece;
