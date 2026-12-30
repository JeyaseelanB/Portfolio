/* Author: Jeyaseelan B */
'use client';

import { useEffect, useLayoutEffect, useState, type RefObject } from 'react';
import { gsap } from 'gsap';
import { describeRenderedFace, waitForFonts, type FontFaceSpec } from '../../lib/fontsReady';
import { markOpeningPlayed, openingHasPlayed } from './openingPlayed';
/* The from-state this hook animates out of is declared there, and the two
   cannot ship apart — see the long note at the top of that file. */
import './entrance.scss';

/* ── the markup contract ──────────────────────────────────────────────────
   The hook finds its targets by data attribute inside `scope` rather than
   through a dozen threaded refs. `data-hero` is a space-separated token list
   matched with `~=`, so one element carries both its from-state and its beat:

     data-hero="rise cta"      rises into place, on the CTA beat
     data-hero="rise stat"     rises into place, on the stat beat

   The required shape, in document order:

     <section ref={scope} className="hero">
       <HeroBackdrop />                        data-hero="backdrop"
       <span data-hero="erule" />              the eyebrow's accent rule
       <p    data-hero="rise eyebrow" />
       <p    data-hero="rise status" />        optional — see the data file
       <h1><span className="hero__hl-line">
             <span data-hero="hline" />        one per headline line
       </span></h1>
       <p    data-hero="rise designation" />
       <p    data-hero="rise description" />
       <span data-hero="rise cta" />           x2
       <li   data-hero="rise social" />        x3
       <HeroPortrait />                        pglow / pdisc / pring / pcut
                                               / pchip
       <li   data-hero="rise stat" />          x3
       <div  data-hero="marquee" />
       <button data-hero="rise cue" />
     </section>

   One beat is not in this subtree: the navigation bar, which is a sibling of
   <main>. It is found on `document` and its from-state is keyed on
   `:root[data-hero-phase]`, written by this hook alongside the hero's own.
   The alternative was an event or a context for a single tween.
   ──────────────────────────────────────────────────────────────────────── */

const SEL = {
  backdrop: '[data-hero~="backdrop"]',
  erule: '[data-hero~="erule"]',
  eyebrow: '[data-hero~="eyebrow"]',
  status: '[data-hero~="status"]',
  hline: '[data-hero~="hline"]',
  designation: '[data-hero~="designation"]',
  description: '[data-hero~="description"]',
  cta: '[data-hero~="cta"]',
  social: '[data-hero~="social"]',
  pglow: '[data-hero~="pglow"]',
  pdisc: '[data-hero~="pdisc"]',
  pring: '[data-hero~="pring"]',
  pcut: '[data-hero~="pcut"]',
  pchip: '[data-hero~="pchip"]',
  stat: '[data-hero~="stat"]',
  marquee: '[data-hero~="marquee"]',
  cue: '[data-hero~="cue"]',
} as const;

/** The navigation bar. Outside the hero, so it is queried on `document`. */
const SEL_CHROME = '[data-hero~="chrome"]';

/** Everything GSAP writes inline, so one clearProps can undo all of it. */
const ALL_TARGETS = Object.values(SEL).join(', ');

/**
 * The properties the teardown clears — and the reason it is a LIST rather
 * than `clearProps: "all"`.
 *
 * `all` does not mean "everything this timeline wrote". It wipes the
 * element's inline styles outright, including the ones React put there — and
 * two things in this hero are positioned entirely from the `style` prop: the
 * floating technology marks around the portrait (`left`/`top`/
 * `animation-delay`) and the particles in the backdrop. With `all`, the three
 * marks lost their coordinates the instant the entrance finished and stacked
 * up in the stage's top-left corner, which looks exactly like a layout bug
 * and is not one.
 *
 * So the list is the five properties this timeline actually writes.
 * `transform` covers every x/y/scale/rotation GSAP composes into it.
 */
const CLEARED = 'opacity,transform,transformOrigin,clipPath,visibility';

/* ── the beats, in seconds ────────────────────────────────────────────────
   The budget is 2.5s and the sequence lands at ~2.35. Three movements:

     the stage      0.00  the backdrop lifts out of black
                    0.15  the light and the disc scale up
                    0.40  the rings arrive, a little wider
                    0.45  the figure rises out of the disc

     the word       0.25  the eyebrow's rule draws
                    0.38  HELLO, I'M JEYASEELAN B
                    0.50  the availability chip, when there is one
                    0.58  the three headline lines, 0.1 apart
                    1.12  the designation
                    1.22  the description

     the chrome     1.18  the navigation bar drops in
                    1.32  the two CTAs
                    1.46  the social icons
                    1.40  the floating technology marks
                    1.52  the experience strip
                    1.70  the technology band
                    1.80  the scroll cue

   The three movements overlap on purpose: the composition should be building
   itself in two places at once rather than ticking through a list. */
const T = {
  backdrop: 0,
  pglow: 0.15,
  pdisc: 0.15,
  pring: 0.4,
  pcut: 0.45,
  erule: 0.25,
  eyebrow: 0.38,
  status: 0.5,
  headline: 0.58,
  designation: 1.12,
  description: 1.22,
  chrome: 1.18,
  cta: 1.32,
  pchip: 1.4,
  social: 1.46,
  stat: 1.52,
  marquee: 1.7,
  cue: 1.8,
} as const;

/** The masked line reveal, and the gap between consecutive lines. */
const LINE_REVEAL = 0.9;
const LINE_STAGGER = 0.1;
/** The generic "arrives late" tween. */
const RISE = 0.75;

export type HeroPhase = 'running' | 'done';

export interface UseHeroEntranceOptions {
  /** The hero section. Doubles as the GSAP context scope. */
  scope: RefObject<HTMLElement | null>;
  /** False renders the finished hero outright. */
  enabled?: boolean;
  /** Give up on the webfont after this long and start anyway. */
  fontTimeoutMs?: number;
}

/** Guards against the SSR warning without pulling in @gsap/react for one line. */
const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

/**
 * Owns the hero's opening timeline.
 *
 * Returns the phase. `'done'` is the signal the hero uses to switch on its
 * interactive layer — the pointer parallax, the magnetic buttons, the
 * scroll-linked exit. None of those may run while this is going: two systems
 * writing transforms to one element is how a hero lands somewhere nobody
 * chose.
 *
 * ── three things in here are load-bearing ───────────────────────────────
 *
 *  1. **The phase attribute is never rendered by React.** The hook writes it
 *     straight to the DOM. A re-render mid-flight that reset it would throw
 *     the running timeline back to its from-state.
 *
 *  2. **The scroll is not locked.** The previous hero held a scroll lock for
 *     the whole of its opening, which was defensible there — it ran a Flip
 *     and had to measure rects against a viewport that could not move.
 *     Nothing here measures anything, so the lock would be pure imposition:
 *     2.4 seconds in which the page ignores the visitor. Instead the first
 *     scroll ENDS the entrance and lands the finished state, which is both
 *     the respectful behaviour and the one that cannot leave the timeline
 *     fighting a moving page.
 *
 *  3. **Reduced motion is a different render, not a slower one.** Under the
 *     query no timeline is built at all and no from-state is ever applied;
 *     the hero simply exists, with one 0.25s opacity fade so it does not read
 *     as a failed load. See the closing note in entrance.scss for why
 *     declaring the from-states anyway would be a trap.
 */
export const useHeroEntrance = ({
  scope,
  enabled = true,
  fontTimeoutMs = 900,
}: UseHeroEntranceOptions): HeroPhase => {
  const [phase, setPhase] = useState<HeroPhase>('running');

  useIsomorphicLayoutEffect(() => {
    const root = scope.current;
    if (!root) return undefined;

    /* The finished state, reached from every exit there is: played already,
       reduced motion, a thrown build, the visitor scrolling, a tab sent to
       the background, an unmount mid-flight.

       Setting the attribute BEFORE clearing GSAP's inline styles is what
       stops a one-frame flash of the from-state — `done` is what makes those
       rules inert, and clearing the inline styles first would leave a frame
       in which the element is hidden by CSS with no animation left to reveal
       it. */
    const settle = (markPlayed = true): void => {
      const targets = root.querySelectorAll(ALL_TARGETS);
      const chrome = document.querySelectorAll(SEL_CHROME);
      /* Kill before clearing: a tween still in flight would otherwise write
         its next frame over the cleared styles and strand an element
         half-revealed for the life of the page. */
      gsap.killTweensOf(targets);
      gsap.killTweensOf(chrome);
      root.setAttribute('data-hero-phase', 'done');
      document.documentElement.removeAttribute('data-hero-phase');
      gsap.set(targets, { clearProps: CLEARED });
      gsap.set(chrome, { clearProps: CLEARED });
      /* `markPlayed` is false only on the teardown path. A finished entrance
         should not replay, but one torn down half-way — React 19 Strict
         Mode's throwaway first mount, a fast refresh in dev — must leave the
         DOM visible WITHOUT claiming it has been seen, or the real mount that
         follows would skip an animation that never actually played. */
      if (markPlayed) markOpeningPlayed();
      setPhase('done');
    };

    const reduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!enabled || reduced || openingHasPlayed()) {
      settle();
      /* Opacity only, no travel. A hero that simply exists on frame one reads
         as a failed load rather than as a choice someone made — and a 250ms
         cross-fade is not motion in the sense WCAG 2.3.3 is about. Skipped
         entirely on a repeat visit, where there is nothing to introduce. */
      if (reduced && enabled) {
        gsap.fromTo(root, { opacity: 0 }, { opacity: 1, duration: 0.25, ease: 'none' });
      }
      return undefined;
    }

    root.setAttribute('data-hero-phase', 'running');
    document.documentElement.setAttribute('data-hero-phase', 'running');

    let finished = false;
    let cancelled = false;
    const timelineRef: { current: gsap.core.Timeline | null } = { current: null };

    const finish = (): void => {
      if (finished) return;
      finished = true;
      timelineRef.current?.kill();
      settle();
    };

    /* Three ways the entrance can be cut short, and all three land on the
       finished state rather than on a half-played one:

         scroll        the visitor has decided to get on with it
         resize        the composition has changed under a running timeline
         hidden tab    rAF stops in a background tab, so without this the
                       animation resumes mid-flight whenever they come back —
                       a two-second-late introduction to a page they believe
                       they are already looking at */
    const onScroll = (): void => finish();

    /* ── why the resize guard is a WIDTH guard ────────────────────────────
       This was `finish()` on any resize at all, which is correct reasoning
       on a desktop and wrong on a phone.

       A mobile browser fires `resize` for things that are not a change to
       the composition: the address bar retracting, the keyboard opening, the
       toolbar settling a few hundred milliseconds after load. All of those
       change the viewport HEIGHT and nothing else — and every one of them
       cut the opening off mid-sentence on exactly the devices the brief asks
       for it to work on. The hero is sized in `svh` precisely so that a
       toolbar moving does not re-lay it out, so there was nothing to protect
       against in the first place.

       A width change is different: that one does re-flow the headline, and a
       timeline mid-reveal through a mask that has changed size is the case
       the guard exists for. So the comparison is against the last width, and
       an orientation change — which always changes the width — still lands
       on the finished state the way it should. */
    let lastWidth = window.innerWidth;
    const onResize = (): void => {
      if (window.innerWidth === lastWidth) return;
      lastWidth = window.innerWidth;
      finish();
    };

    const onVisibility = (): void => {
      if (document.visibilityState === 'hidden') finish();
    };

    window.addEventListener('scroll', onScroll, { passive: true, once: true });
    window.addEventListener('resize', onResize);
    document.addEventListener('visibilitychange', onVisibility);

    const q = (selector: string): HTMLElement[] =>
      gsap.utils.toArray<HTMLElement>(root.querySelectorAll(selector));

    const lines = q(SEL.hline);
    if (lines.length === 0) {
      finish();
      return undefined;
    }

    /* There is deliberately no `gsap.context` around what follows. A context
       only collects the animations created SYNCHRONOUSLY inside its function,
       and the timeline below is built in a promise callback — so it would
       collect nothing and `revert()` would be a no-op that looked like
       cleanup. The teardown is explicit instead: `settle(false)` kills every
       tween on every target and clears what they wrote, which is the same
       guarantee without the trap. */

    /* ── the font gate ──────────────────────────────────────────────
         Nothing here measures a rect, so a late webfont cannot land the
         animation off its mark the way it could in the previous hero's
         Flip. What it CAN do is swap the face mid-reveal, which on a
         64px display line is a visible reflow inside a mask. So this
         waits — but unlike the old hook it does not bail when the wait
         times out, because there is no correctness argument for bailing,
         only an aesthetic one.

         The face is asked of the element that will render it: next/font
         hashes the family name per build and there is nothing safe to
         hard-code. */
      const face = describeRenderedFace(lines[0]);
      const faces: FontFaceSpec[] = face ? [face] : [];

      void waitForFonts(faces, { timeoutMs: fontTimeoutMs }).then(() => {
        if (cancelled || finished) return;

        const tl = gsap.timeline({
          defaults: { ease: 'power3.out' },
          onComplete: finish,
        });
        timelineRef.current = tl;

        /* A small helper for the eight beats that are the same tween with a
           different target and a different time. Written out longhand it was
           eight near-identical eleven-line blocks, which is eight places for
           the duration to drift. */
        const rise = (
          selector: string,
          at: number,
          { stagger = 0, duration = RISE }: { stagger?: number; duration?: number } = {}
        ): void => {
          const targets = q(selector);
          if (targets.length === 0) return;
          tl.fromTo(
            targets,
            { opacity: 0, y: 18 },
            { opacity: 1, y: 0, duration, stagger },
            at
          );
        };

        /* ── the stage ─────────────────────────────────────────────── */
        const backdrop = q(SEL.backdrop);
        if (backdrop.length > 0) {
          tl.fromTo(
            backdrop,
            { opacity: 0 },
            { opacity: 1, duration: 1.1, ease: 'power2.out' },
            T.backdrop
          );
        }

        const glow = q(SEL.pglow);
        if (glow.length > 0) {
          tl.fromTo(glow, { opacity: 0 }, { opacity: 1, duration: 1.2 }, T.pglow);
        }

        const disc = q(SEL.pdisc);
        if (disc.length > 0) {
          tl.fromTo(
            disc,
            { opacity: 0, scale: 0.82 },
            { opacity: 1, scale: 1, duration: 1.1, ease: 'power3.out' },
            T.pdisc
          );
        }

        /* The rings settle INWARD from a wider radius while the disc grows
           outward. The two crossing is what makes the stage read as
           assembling rather than as one object appearing. */
        const rings = q(SEL.pring);
        if (rings.length > 0) {
          tl.fromTo(
            rings,
            { opacity: 0, scale: 1.1 },
            { opacity: 1, scale: 1, duration: 1.1, ease: 'power3.out' },
            T.pring
          );
        }

        /* The figure rises out of the disc. The clip and the travel are one
           tween so they cannot separate — a cutout whose clip has finished
           while it is still moving looks like it is sliding behind glass. */
        const cut = q(SEL.pcut);
        if (cut.length > 0) {
          tl.fromTo(
            cut,
            { clipPath: 'inset(100% 0 0 0)', y: 26 },
            {
              clipPath: 'inset(0% 0 0 0)',
              y: 0,
              duration: 1.25,
              ease: 'power3.out',
            },
            T.pcut
          );
        }

        /* ── the word ──────────────────────────────────────────────── */
        const erule = q(SEL.erule);
        if (erule.length > 0) {
          tl.fromTo(
            erule,
            { scaleX: 0 },
            { scaleX: 1, duration: 0.7, ease: 'power3.inOut' },
            T.erule
          );
        }

        rise(SEL.eyebrow, T.eyebrow, { duration: 0.6 });
        rise(SEL.status, T.status, { duration: 0.6 });

        /* The headline. Each line travels inside its own mask — see
           `.hero__hl-line` in Hero.scss, which is the `overflow: hidden` box
           this is sliding through. */
        tl.fromTo(
          lines,
          { yPercent: 110 },
          {
            yPercent: 0,
            duration: LINE_REVEAL,
            ease: 'power4.out',
            stagger: LINE_STAGGER,
          },
          T.headline
        );

        rise(SEL.designation, T.designation, { duration: 0.65 });
        rise(SEL.description, T.description, { duration: 0.65 });

        /* ── the chrome ────────────────────────────────────────────── */
        const chrome = gsap.utils.toArray<HTMLElement>(document.querySelectorAll(SEL_CHROME));
        if (chrome.length > 0) {
          tl.fromTo(
            chrome,
            { opacity: 0, y: '-115%' },
            { opacity: 1, y: '0%', duration: 0.9, ease: 'power3.out' },
            T.chrome
          );
        }

        rise(SEL.cta, T.cta, { stagger: 0.09, duration: 0.6 });
        rise(SEL.social, T.social, { stagger: 0.07, duration: 0.5 });
        rise(SEL.stat, T.stat, { stagger: 0.09, duration: 0.6 });
        rise(SEL.marquee, T.marquee, { duration: 0.7 });
        rise(SEL.cue, T.cue, { duration: 0.6 });

        /* The technology marks pop rather than rise — they are the only
           things in the composition that are supposed to feel weightless. */
        const chips = q(SEL.pchip);
        if (chips.length > 0) {
          tl.fromTo(
            chips,
            { opacity: 0, scale: 0.6 },
            { opacity: 1, scale: 1, duration: 0.6, ease: 'back.out(2)', stagger: 0.1 },
            T.pchip
          );
        }
    });

    return () => {
      cancelled = true;
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibility);
      /* Visible, but not marked as played — see the note on `markPlayed`. */
      if (!finished) settle(false);
    };
  }, [enabled, fontTimeoutMs, scope]);

  return phase;
};
