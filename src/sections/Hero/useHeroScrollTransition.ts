/* Author: Jeyaseelan B */
'use client';

import { useEffect, type RefObject } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useReducedMotion } from '../../hooks/useReducedMotion';

gsap.registerPlugin(ScrollTrigger);

/* ── the exit, in px of extra travel over the hero's own screen ──────────
   Every number is "how much FURTHER than the scroll this element moves", so a
   larger magnitude reads as nearer to the viewer. The ladder is the
   composition's own depth, read front to back:

     the copy      nearest, and the first thing to go — it is the one thing on
                   this screen that cannot be read while it is moving
     the foot      a band of small type, which leaves with the copy but more
                   slowly, because it is physically lower and has less screen
                   left to cross
     the portrait  the middle plane; it recedes rather than leaves
     the word      scenery, and the slowest thing here */
const CONTENT_Y = -78;
const FOOT_Y = -34;
const PORTRAIT_Y = -42;
/** The scenery, in percent of its own height — see the note below about why
    this one is not in px like the rest. */
const WORD_YPCT = -34;

/** Fraction of the hero's screen over which the copy finishes fading. */
const CONTENT_FADE = 0.68;
/** How far the picture grows on its way out. The brief's "subtle image
    scaling": 8% over a whole screen of scroll is about one pixel of growth
    per thirty of travel. */
const PORTRAIT_SCALE = 1.08;
/** Px of scroll in which the scroll cue fades out and its rail fills. */
const CUE_SPAN = 320;

export interface UseHeroScrollTransitionOptions {
  /** The hero section. */
  scope: RefObject<HTMLElement | null>;
  /** False until the entrance has finished and cleared its inline styles. */
  enabled: boolean;
}

/**
 * The hero's handover to the page below it.
 *
 * One scrubbed ScrollTrigger over the hero's own screen. No pin, no snap and
 * no scroll hijacking: the page scrolls exactly as far as it would without
 * this, and the only thing that changes is how fast each layer leaves. The
 * About section reveals itself with a masked ScrollReveal on the same
 * scroller, so the two halves of the transition share one clock — and the
 * dark-to-paper fade they cross is a static gradient (`.hero__seam`), which
 * means the colour handover cannot drift out of step with the movement
 * however fast the visitor scrolls.
 *
 * ── what gets a transform, and what does not ────────────────────────────
 * Four systems want to move things inside this hero, and the rule throughout
 * the folder is one transform per element:
 *
 *   .hero__content      this hook
 *   .hero__foot         this hook
 *   .hero-portrait      this hook — the whole stage, rings and all
 *   .hero-portrait__cut this hook — the scale, so the figure grows INSIDE a
 *                       stage that is itself travelling
 *   [data-parallax-layer]  PortraitParallax, pointer only
 *   [data-depth]        HeroBackdrop, pointer only
 *
 * The one overlap is deliberate: `.hero-backdrop__word` carries a pointer
 * depth AND the scroll travel below. GSAP writes both through its own
 * transform cache on the same element, so `x`/`y` from the pointer and `y`
 * from the scroll would fight — which is why the scroll tween targets
 * `yPercent` instead. Different property, same element, no collision.
 */
export const useHeroScrollTransition = ({
  scope,
  enabled,
}: UseHeroScrollTransitionOptions): void => {
  const reduced = useReducedMotion();

  useEffect(() => {
    const hero = scope.current;
    if (!hero || !enabled || reduced) return undefined;

    const q = <T extends Element>(selector: string): T | null => hero.querySelector<T>(selector);

    const content = q('.hero__content');
    const foot = q('.hero__foot');
    const portrait = q('.hero-portrait');
    const cut = q('.hero-portrait__cut');
    const backdrop = q('.hero-backdrop');
    const word = q('.hero-backdrop__word');
    const cue = q('.hero__scroll');
    const cueFill = q('.hero__scroll-fill');

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: hero,
          start: 'top top',
          end: 'bottom top',
          /* A little scrub rather than `true`. At 0 the layers are welded to
             the scrollbar and a trackpad's pixel-level jitter shows up as the
             headline shivering; 0.6s of catch-up smooths that without the
             content ever feeling detached from the gesture. */
          scrub: 0.6,
        },
      });

      if (content) tl.to(content, { y: CONTENT_Y, opacity: 0, duration: CONTENT_FADE }, 0);
      if (foot) tl.to(foot, { y: FOOT_Y, opacity: 0, duration: 0.85 }, 0);

      /* The stage travels and the figure inside it grows. Two elements, so
         the two transforms compose instead of overwriting each other every
         frame — see the layer table above. */
      if (portrait) tl.to(portrait, { y: PORTRAIT_Y, duration: 1 }, 0);
      if (cut) tl.to(cut, { scale: PORTRAIT_SCALE, duration: 1 }, 0);

      /* The backdrop recedes rather than leaves. It is the ground the next
         section fades up out of, and a ground that travels with the content
         takes the sense of depth with it. */
      if (backdrop) tl.to(backdrop, { opacity: 0.45, duration: 1 }, 0);
      if (word) tl.to(word, { yPercent: WORD_YPCT, duration: 1 }, 0);

      /* The cue is on its own, much shorter trigger: it answers the question
         "is there more below this?", and the moment the visitor starts
         scrolling they have answered it themselves.

         `autoAlpha` rather than `opacity` — it adds `visibility: hidden` at
         zero, which takes a control that is no longer visible out of the tab
         order instead of leaving an invisible focus stop in the margin. */
      if (cue) {
        gsap.to(cue, {
          autoAlpha: 0,
          y: 14,
          ease: 'none',
          scrollTrigger: { trigger: hero, start: 'top top', end: `+=${CUE_SPAN}`, scrub: true },
        });
      }

      if (cueFill) {
        gsap.fromTo(
          cueFill,
          { scaleY: 0 },
          {
            scaleY: 1,
            ease: 'none',
            scrollTrigger: { trigger: hero, start: 'top top', end: `+=${CUE_SPAN}`, scrub: true },
          }
        );
      }
    }, hero);

    return () => ctx.revert();
  }, [enabled, reduced, scope]);
};
