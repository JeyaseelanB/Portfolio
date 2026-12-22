/* Author: Jeyaseelan B */
'use client';

import { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { scrollToSection } from '../../lib/scroll';
import { usePrefersReducedMotion, useIsDesktop } from '../../lib/scrollMotion';
import HeroShardPiece, { type ShardDirection } from './HeroShardPiece';
import HeroContent from './HeroContent';
import { getPanelGeometry } from './shardGeometry';
import './Hero.scss';

// one outward drift/tumble per steel panel, aimed roughly away from the
// card's centre so each plate falls off in the direction it already sits —
// tumbling on all three axes rather than swinging on a hinge, so it reads as
// a solid piece of debris, not a flat cutout sliding sideways
const PIECE_DIRECTIONS: ShardDirection[] = [
  { x: -170, y: -70, rotateZ: -18, rotateX: 16, rotateY: -22 }, // upper-left
  { x: -20, y: -185, rotateZ: 11, rotateX: -22, rotateY: 14 }, // central wedge
  { x: 185, y: -110, rotateZ: 21, rotateX: 18, rotateY: 26 }, // right panel
  { x: -150, y: 135, rotateZ: -22, rotateX: -16, rotateY: -18 }, // lower-left
  { x: -10, y: 190, rotateZ: 9, rotateX: 22, rotateY: 10 }, // lower-centre
  { x: 175, y: 150, rotateZ: -13, rotateX: -19, rotateY: 20 }, // lower-right
];

const Hero = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const reducedMotion = usePrefersReducedMotion();
  const isDesktop = useIsDesktop(901);

  // the card is deliberately still under the cursor — the portrait and the
  // atmosphere behind it used to counter-move on a spring-smoothed pointer,
  // which read as the subject drifting away from the frame on hover. Scroll
  // still drives the panel shatter; the mouse drives nothing.

  // shatter progress: 0 while the card still fills the screen, 1 by the time
  // its own centre reaches the viewport top — finishing within half the
  // card's height keeps the pieces from still being mid-flight by the time
  // they'd otherwise linger, half-visible, behind the fixed glass navbar.
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start start', 'center start'],
  });
  const contentOpacity = useTransform(
    scrollYProgress,
    [0, 0.6, 1],
    reducedMotion ? [1, 1, 1] : [1, 1, 0]
  );
  const contentY = useTransform(scrollYProgress, [0, 1], reducedMotion ? [0, 0] : [0, -24]);

  const { panels } = getPanelGeometry(isDesktop);

  return (
    <section id="home" className="hero" data-theme-section="dark">
      <div ref={containerRef} className="hero__container">
        <div className="hero__shatter" role="img" aria-label="Jeyaseelan B">
          {panels.map((poly, i) => (
            <HeroShardPiece
              key={i}
              poly={poly}
              pieceId={i}
              direction={PIECE_DIRECTIONS[i]}
              scrollYProgress={scrollYProgress}
              reducedMotion={reducedMotion}
            />
          ))}
        </div>

        <motion.span
          className="hero__legibility-scrim"
          style={{ opacity: contentOpacity }}
          aria-hidden="true"
        />

        <motion.div className="hero__content" style={{ opacity: contentOpacity, y: contentY }}>
          <HeroContent
            onExplore={() => scrollToSection('projects')}
            onContact={() => scrollToSection('contact')}
          />
        </motion.div>
      </div>
    </section>
  );
};

export default Hero;
