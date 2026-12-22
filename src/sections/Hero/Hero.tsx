/* Author: Jeyaseelan B */
'use client';

import { useEffect, useRef, useState } from 'react';
import {
  motion,
  MotionConfig,
  useMotionValueEvent,
  useScroll,
  useTransform,
} from 'framer-motion';
import { scrollToSection } from '../../lib/scroll';
import { usePrefersReducedMotion, useIsDesktop } from '../../lib/scrollMotion';
import HeroShardPiece, { type ShardDirection } from './HeroShardPiece';
import { HeroAtmosphere, HeroPlateFace } from './HeroPlateLayers';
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

/**
 * The cinematic hero plate: a rounded landscape card of six machined steel
 * panels laid over the portrait and the smoke, with the copy column sitting
 * on top of the whole thing.
 *
 * Two clocks run here. On load the copy writes itself in — eyebrow and role
 * wiping left to right, the name hinging up letter by letter, CTAs and
 * socials staggering in behind it — while the panel borders carry a glint
 * travelling endlessly along each seam. On scroll the plate comes apart:
 * every panel is its own clipped copy of the full visual stack, so at rest
 * they reconstruct the card exactly and on the way out they tumble off along
 * the seams already drawn on the steel.
 */
const Hero = () => {
  const sectionRef = useRef<HTMLElement>(null);
  const reducedMotion = usePrefersReducedMotion();
  const isDesktop = useIsDesktop(901);

  // the card is deliberately still under the cursor — the portrait and the
  // atmosphere behind it used to counter-move on a spring-smoothed pointer,
  // which read as the subject drifting away from the frame on hover. Scroll
  // drives the panel shatter; the mouse drives nothing.

  /* Shatter progress is measured against the *hero section*, not the card.
     Tracking the card and ending at its centre ('center start') finished the
     whole effect by scrollY 538 of a 1030px-tall hero, so the last ~490px of
     the section was guaranteed to be empty: measured at scrollY 700 every
     hero layer was already at opacity 0 and there was a 307px void between
     the header and the About label below. Running 0->1 across the section's
     own exit keeps something painted for as long as the hero still owns the
     screen. The pieces are above the viewport top well before progress ends,
     so nothing lingers behind the fixed glass navbar either. */
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end start'],
  });
  const contentOpacity = useTransform(
    scrollYProgress,
    [0, 0.45, 0.72],
    reducedMotion ? [1, 1, 1] : [1, 1, 0]
  );
  const contentY = useTransform(scrollYProgress, [0, 0.72], reducedMotion ? [0, 0] : [0, -24]);
  const cueOpacity = useTransform(scrollYProgress, [0, 0.06], [1, 0]);

  /* The exit the static plate takes when there is no shatter (see `shatter`
     below). Transform and opacity only — one promoted layer sliding and
     fading, which a phone composites without repainting anything, where the
     shatter had it re-rasterising six clipped copies and six drop-shadows
     every frame. */
  const plateScale = useTransform(scrollYProgress, [0, 0.72], reducedMotion ? [1, 1] : [1, 0.9]);
  const plateY = useTransform(scrollYProgress, [0, 0.72], reducedMotion ? [0, 0] : [0, -40]);
  const plateOpacity = useTransform(
    scrollYProgress,
    [0, 0.45, 0.72],
    reducedMotion ? [1, 1, 1] : [1, 0.85, 0]
  );

  /* ---- the faded copy has to stop being clickable ----------------------
     An opacity-0 element is still focusable and still takes clicks, so once
     the copy column has faded out the five links in there (two CTAs and
     three socials) would be a band of invisible hit targets over the section
     below, and a keyboard user tabbing through them would get focus rings
     they cannot see. `inert` takes the subtree out of the tab order and out
     of hit testing in one attribute; pointerEvents is belt and braces for
     browsers without it. */
  const [copyLive, setCopyLive] = useState(true);
  const copyLiveRef = useRef(true);

  useMotionValueEvent(contentOpacity, 'change', (value) => {
    const next = value > 0.05;
    if (next !== copyLiveRef.current) {
      copyLiveRef.current = next;
      setCopyLive(next);
    }
  });

  /* ---- the hero has to stop costing anything once it is off screen ------
     Everything in here is painted continuously whether or not it is in
     view: six shard layers promoted with `will-change: transform, opacity,
     filter`, thirty-six animated SVG dashes travelling the panel seams,
     twelve blurred smoke spans on infinite keyframes, and six copies of the
     portrait each carrying a three-deep `drop-shadow()` stack. None of that
     stops when you scroll to About — it keeps compositing behind every
     other section on the page, which is what made scrolling the rest of the
     site feel like it was dragging.

     An IntersectionObserver flips one class on the section, and the
     stylesheet does the rest: animations paused, promotions dropped, the
     whole shatter taken out of painting. The 60% rootMargin means it idles
     only once the hero is well clear of the viewport, so nothing is ever
     caught mid-fade. */
  const [onScreen, setOnScreen] = useState(true);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || typeof IntersectionObserver === 'undefined') return undefined;

    const observer = new IntersectionObserver(
      ([entry]) => setOnScreen(entry.isIntersecting),
      { rootMargin: '60% 0px' }
    );
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  const { panels } = getPanelGeometry(isDesktop);

  /* The plate shatters on desktop only.

     A shard is not cheap: it is a full copy of the plate face — its own
     portrait under a three-deep `drop-shadow()` rim light, its own 30-path
     steel SVG with six animated seam glints — behind a clip-path, under a
     scroll-driven `drop-shadow()` of its own that has to be re-rasterised
     on every frame of the fall. Six of those is a fair price on a desktop
     GPU for an effect that fills the screen.

     On a phone it is not. Six portraits, 180 SVG paths and six animating
     filters on a mobile GPU is what made the break stutter and tear instead
     of fall, and the stacked layout made it worse: the drawn seams there are
     scoped to the portrait band, so the shards were cutting the plate along
     lines that only exist across the top third of it. Below 901px the plate
     leaves as one piece instead — a single layer scaling, lifting and
     fading on the compositor, which is the same scroll gesture reading as a
     clean exit rather than a janky one.

     `perPieceLight` follows the same split: with no shards to carry it, the
     atmosphere is painted once at container level. */
  const shatter = !reducedMotion && isDesktop;
  const perPieceLight = shatter;

  return (
    /* reducedMotion="user" makes framer drop transform animation for visitors
       who have asked for less of it, keeping opacity. Everything CSS-driven
       in this section is already gated behind a media query and every scroll
       transform behind usePrefersReducedMotion — but the entrance animations
       were not, so the twelve-letter 3D hinge on the name and the
       overshooting pop on the social discs still ran in full. One provider
       covers HeroContent, HeroPortrait, HeroSocials and both CTAs. */
    <MotionConfig reducedMotion="user">
      <section
        id="home"
        ref={sectionRef}
        className={`hero${onScreen ? '' : ' hero--idle'}`}
        data-theme-section="dark"
      >
        <div className="hero__container">
          {/* a flat sibling, never wrapped: a wrapper would open a stacking
              context and cut these layers' mix-blend-mode off from the
              backdrop they blend against */}
          {perPieceLight ? null : <HeroAtmosphere />}

          <div className="hero__shatter" role="img" aria-label="Jeyaseelan B">
            {shatter ? (
              panels.map((poly, i) => (
                <HeroShardPiece
                  key={i}
                  poly={poly}
                  pieceId={i}
                  direction={PIECE_DIRECTIONS[i]}
                  scrollYProgress={scrollYProgress}
                  reducedMotion={reducedMotion}
                  ownLight={perPieceLight}
                />
              ))
            ) : (
              <motion.div
                className="hero__plate-static"
                style={{ scale: plateScale, y: plateY, opacity: plateOpacity }}
              >
                <HeroPlateFace glass={isDesktop} />
              </motion.div>
            )}
          </div>

          <motion.span
            className="hero__legibility-scrim"
            style={{ opacity: contentOpacity }}
            aria-hidden="true"
          />

          <motion.div
            className="hero__content"
            inert={!copyLive}
            style={{
              opacity: contentOpacity,
              y: contentY,
              pointerEvents: copyLive ? 'auto' : 'none',
            }}
          >
            <HeroContent
              onExplore={() => scrollToSection('projects')}
              onContact={() => scrollToSection('contact')}
            />
          </motion.div>
        </div>

        {/* the plate only comes apart once you scroll, so it needs saying
            that there is something to scroll to */}
        <motion.span
          className="hero__scroll-cue"
          style={{ opacity: cueOpacity }}
          aria-hidden="true"
        >
          <span className="hero__scroll-cue-label">Scroll</span>
          <span className="hero__scroll-cue-rail">
            <span className="hero__scroll-cue-dot" />
          </span>
        </motion.span>
      </section>
    </MotionConfig>
  );
};

export default Hero;
