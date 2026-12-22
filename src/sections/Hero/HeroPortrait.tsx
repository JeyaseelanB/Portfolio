/* Author: Jeyaseelan B */
'use client';

import Image from 'next/image';
import { motion } from 'framer-motion';
import portraitImg from '../../Images/portrait-cutout.png';
import { EASE_POWER3_OUT } from '../../lib/scrollMotion';

type HeroPortraitProps = {
  decorative?: boolean;
};

/**
 * Transparent portrait cutout, blended into the cinematic smoke with a red
 * rim-light hugging the alpha silhouette (stacked `drop-shadow()` filters
 * follow the cutout's edge, so the glow traces the hair/shoulders instead of
 * forming a generic box). The backlight glow itself is a sibling in Hero.tsx,
 * not nested here — see Hero.scss's `.hero__portrait-backlight` comment for
 * why.
 *
 * Rendered once per HeroShardPiece to build the scroll-shatter
 * effect — `decorative` marks every copy but one as alt="" so screen readers
 * hear the photo described once, not four times.
 */
const HeroPortrait = ({ decorative = false }: HeroPortraitProps) => (
  <motion.div
    className="hero__portrait"
    initial={{ opacity: 0, y: 40, scale: 1.04 }}
    animate={{ opacity: 1, y: 0, scale: 1 }}
    transition={{ duration: 1.1, delay: 0.3, ease: EASE_POWER3_OUT }}
  >
    <Image
      src={portraitImg}
      alt={decorative ? '' : 'Jeyaseelan B'}
      className="hero__portrait-img"
      decoding="async"
      priority
    />
  </motion.div>
);

export default HeroPortrait;
