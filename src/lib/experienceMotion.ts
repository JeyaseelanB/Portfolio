/* Author: Jeyaseelan B */
'use client';

/**
 * The motion layer behind the Experience section.
 *
 * Built the same way as src/lib/workMotion.ts, and for the same reason: the
 * parts mark themselves with `data-xp="…"` and the hooks here find them inside
 * one `gsap.context` scoped to the section root. Nothing is threaded through
 * props, so a panel can be re-laid-out at any breakpoint without the timeline
 * knowing or caring.
 *
 * The attribute contract, in full:
 *
 *   data-xp="eyebrow|heading|rule|stats|panel|closing"
 *       a block of the scroll sequence, revealed in the order it appears
 *   data-xp-line
 *       a masked line inside a heading — the thing that actually travels
 *   data-xp-stagger / data-xp-chip
 *       a part of a panel's own cascade, and its technology labels behind it
 *   data-xp-drift="<px>"
 *       follows the pointer by at most px, on a fine pointer only
 *   data-xp-milestone
 *       a timeline dot; gains `data-active` as it reaches the fold
 *   data-xp-fill
 *       the yellow progress line, scrubbed against the rail's scroll range
 *
 * Three things are deliberately absent, because each already exists once for
 * the whole page and a second copy would be the bug:
 *
 *   - no requestAnimationFrame loop. The pointer work rides GSAP's ticker via
 *     src/lib/pointer.ts, which is the page's single pointer listener.
 *   - no Lenis/ScrollTrigger handshake. SmoothScroll.tsx owns it.
 *   - no React state anywhere on these paths. Scroll and pointer both write to
 *     the DOM directly; nothing here causes a render.
 */

import { useEffect, useLayoutEffect, useState, type RefObject } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { subscribePointer } from './pointer';
import { EXPERIENCE_AS_OF, type MonthStamp } from '../data/portfolio';

/** Guards the SSR warning without pulling in @gsap/react for one line. */
const useIsoLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

gsap.registerPlugin(ScrollTrigger);

/* ── the live clock ──────────────────────────────────────────────────────── */

/**
 * The current month as a `YYYY-MM` stamp — but only after mount.
 *
 * Returns `EXPERIENCE_AS_OF` on the server and on the first client render, so
 * the two agree and hydration is clean, then swaps in the real month in the
 * mount effect. On a build opened the same month — the overwhelming case — the
 * two values are identical and nothing visibly changes; months later the
 * figure corrects itself instead of quietly ageing.
 */
export const useLiveMonth = (): MonthStamp => {
  const [month, setMonth] = useState<MonthStamp>(EXPERIENCE_AS_OF);

  useEffect(() => {
    const now = new Date();
    const stamp = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
      2,
      '0'
    )}` as MonthStamp;
    setMonth((current) => (current === stamp ? current : stamp));
  }, []);

  return month;
};

/* ── the entrance ────────────────────────────────────────────────────────── */

const q = (root: HTMLElement, name: string): HTMLElement[] =>
  Array.from(root.querySelectorAll<HTMLElement>(`[data-xp="${name}"]`));

/**
 * Reveals each block as it reaches the fold, in page order.
 *
 * One ScrollTrigger per block rather than one long pinned timeline. The
 * sequence the brief describes — eyebrow, heading, statistics, the rail, the
 * first milestone, its details, its technologies, then the second — is simply
 * the order those blocks occupy in the document, so scrolling produces it for
 * free. Pinning would buy nothing here and would cost the reader control of
 * the page.
 *
 * Two rules, both easy to get wrong:
 *
 *   - every tween ENDS at the element's own resting style. The stylesheet
 *     paints the finished state and GSAP only ever supplies a from-state.
 *     That is what guarantees the brief's "keep all content visible after the
 *     entrance animation", and what makes this whole layer safe to not run.
 *   - from-states are set in a layout effect, before paint. `gsap.from()`
 *     would let the browser paint the resting state for one frame first, which
 *     on a section this tall is a visible flash of the finished layout.
 */
export const useExperienceEntrance = (rootRef: RefObject<HTMLElement | null>): void => {
  useIsoLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;

    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        /* `once: true` throughout — a section that re-animates on the way back
           up reads as a glitch rather than as a reveal. */
        const lift = (targets: HTMLElement[], y: number) => {
          if (targets.length === 0) return;
          gsap.set(targets, { opacity: 0, y });
          gsap.to(targets, {
            opacity: 1,
            y: 0,
            duration: 0.9,
            ease: 'power3.out',
            stagger: 0.08,
            scrollTrigger: { trigger: targets[0], start: 'top 88%', once: true },
          });
        };

        /* 1. the eyebrow. */
        lift(q(root, 'eyebrow'), 14);

        /* 2. the heading, line by line out of its masks. */
        for (const heading of q(root, 'heading')) {
          const lines = Array.from(heading.querySelectorAll<HTMLElement>('[data-xp-line]'));
          if (lines.length === 0) continue;
          gsap.set(lines, { yPercent: 108, opacity: 0 });
          gsap.to(lines, {
            yPercent: 0,
            opacity: 1,
            duration: 1.05,
            ease: 'power4.out',
            stagger: 0.1,
            scrollTrigger: { trigger: heading, start: 'top 85%', once: true },
          });
        }

        /* 3. the yellow rule drawing itself across under the heading. */
        for (const rule of q(root, 'rule')) {
          gsap.set(rule, { scaleX: 0, transformOrigin: 'left center' });
          gsap.to(rule, {
            scaleX: 1,
            duration: 1.4,
            ease: 'power3.inOut',
            scrollTrigger: { trigger: rule, start: 'top 94%', once: true },
          });
        }

        /* 4. the statistics, each one as its own column. */
        for (const stats of q(root, 'stats')) {
          const items = Array.from(stats.children) as HTMLElement[];
          if (items.length === 0) continue;
          gsap.set(items, { opacity: 0, y: 26 });
          gsap.to(items, {
            opacity: 1,
            y: 0,
            duration: 0.9,
            ease: 'power3.out',
            stagger: 0.1,
            scrollTrigger: { trigger: stats, start: 'top 90%', once: true },
          });

          /* The one figure that slides out of a mask instead of counting —
             only `y` here, since the column around it already carries the
             fade and two opacity tweens on nested nodes would double it. */
          const lines = Array.from(stats.querySelectorAll<HTMLElement>('[data-xp-line]'));
          if (lines.length > 0) {
            gsap.set(lines, { yPercent: 108 });
            gsap.to(lines, {
              yPercent: 0,
              duration: 1,
              ease: 'power4.out',
              scrollTrigger: { trigger: stats, start: 'top 90%', once: true },
            });
          }
        }

        /* 5-9. each company panel: the panel itself, then its own parts, then
           its technology labels a beat behind them. */
        for (const panel of q(root, 'panel')) {
          const body = Array.from(panel.querySelectorAll<HTMLElement>('[data-xp-stagger]'));
          const chips = Array.from(panel.querySelectorAll<HTMLElement>('[data-xp-chip]'));

          const tl = gsap.timeline({
            scrollTrigger: { trigger: panel, start: 'top 82%', once: true },
          });

          gsap.set(panel, { opacity: 0, y: 48 });
          tl.to(panel, { opacity: 1, y: 0, duration: 1, ease: 'power3.out' });

          if (body.length > 0) {
            gsap.set(body, { opacity: 0, y: 20 });
            tl.to(
              body,
              { opacity: 1, y: 0, duration: 0.8, ease: 'power3.out', stagger: 0.07 },
              '-=0.72'
            );
          }

          if (chips.length > 0) {
            gsap.set(chips, { opacity: 0, y: 12 });
            tl.to(
              chips,
              { opacity: 1, y: 0, duration: 0.55, ease: 'power2.out', stagger: 0.035 },
              '-=0.45'
            );
          }
        }

        /* 10. the closing block, which hands over to Contact. */
        lift(q(root, 'closing'), 36);
      });

      return () => mm.revert();
    }, root);

    return () => ctx.revert();
  }, [rootRef]);
};

/**
 * Re-measures every ScrollTrigger on the page.
 *
 * Called when a panel finishes expanding. The panel grows by a few hundred
 * pixels and everything below it moves, so each trigger's start and end — all
 * of which were computed against the layout as it was — now fire at the wrong
 * scroll position. One measurement per click, after the growth, rather than on
 * every frame of it.
 */
export const refreshExperienceTriggers = (): void => {
  ScrollTrigger.refresh();
};

/* ── the timeline rail ───────────────────────────────────────────────────── */

/**
 * Drives the yellow progress fill down the rail and lights each milestone as
 * it arrives.
 *
 * The fill is scrubbed — it is a readout of scroll position, so it has to
 * track the scroll rather than play on its own — while the milestones toggle,
 * because a dot caught half-lit reads as broken. That is why the two are
 * separate triggers rather than one timeline.
 *
 * Under reduced motion the rail is drawn full and every milestone is marked
 * active up front. What a lit milestone carries is "the role sits here", and
 * withholding that from a visitor who asked for less motion would be
 * withholding content rather than withholding motion.
 */
export const useTimelineProgress = (railRef: RefObject<HTMLElement | null>): void => {
  useIsoLayoutEffect(() => {
    const rail = railRef.current;
    if (!rail) return undefined;

    const fill = rail.querySelector<HTMLElement>('[data-xp-fill]');
    const milestones = Array.from(rail.querySelectorAll<HTMLElement>('[data-xp-milestone]'));

    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();

      mm.add('(prefers-reduced-motion: reduce)', () => {
        if (fill) gsap.set(fill, { scaleY: 1, transformOrigin: 'top center' });
        for (const dot of milestones) dot.setAttribute('data-active', '');
      });

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        if (fill) {
          gsap.set(fill, { scaleY: 0, transformOrigin: 'top center' });
          gsap.to(fill, {
            scaleY: 1,
            ease: 'none',
            scrollTrigger: { trigger: rail, start: 'top 62%', end: 'bottom 75%', scrub: 0.6 },
          });
        }

        for (const dot of milestones) {
          ScrollTrigger.create({
            trigger: dot,
            start: 'top 70%',
            onEnter: () => dot.setAttribute('data-active', ''),
            onLeaveBack: () => dot.removeAttribute('data-active'),
          });
        }
      });

      return () => mm.revert();
    }, rail);

    return () => {
      ctx.revert();
      /* `ctx.revert()` undoes the tweens, not the attribute `onEnter` wrote —
         without this a fast refresh leaves every dot permanently lit. */
      for (const dot of milestones) dot.removeAttribute('data-active');
    };
  }, [railRef]);
};

/* ── the pointer layer ───────────────────────────────────────────────────── */

/** How long a drifting element takes to catch up, in seconds. */
const DRIFT_SETTLE = 0.6;

/** The brief's movement band. Past this a decorative layer stops reading as
    depth and starts reading as a layout bug. */
const DRIFT_MAX = 12;

/** Vertical slack either side of the section, so the wash is already fading
    in as the section arrives rather than snapping on at its exact top edge. */
const SPOTLIGHT_MARGIN = 200;

/**
 * The section's entire mouse-responsive layer, on ONE subscription.
 *
 * Two jobs:
 *
 *   - writes the cursor position into `--xp-mx` / `--xp-my` on the section
 *     root, in px relative to the section itself, which the stylesheet uses to
 *     place a very low-opacity radial wash. One pair of custom properties for
 *     the whole section, so the number of panels does not change the cost.
 *   - drifts every `[data-xp-drift="<px>"]` element toward the cursor by at
 *     most that many px.
 *
 * The brief is explicit that each company panel must NOT register its own
 * mousemove listener, and this is how that is honoured: the panels declare
 * nothing, the section subscribes once, and src/lib/pointer.ts fans a single
 * passive listener out on GSAP's existing ticker.
 *
 * `enabled` carries the fine-pointer-and-not-reduced-motion gate down from the
 * component, so on a phone this attaches nothing at all.
 */
export const useExperiencePointer = (
  rootRef: RefObject<HTMLElement | null>,
  enabled: boolean
): void => {
  useEffect(() => {
    const root = rootRef.current;
    if (!root || !enabled) return undefined;

    const drifters = Array.from(root.querySelectorAll<HTMLElement>('[data-xp-drift]')).map(
      (el) => ({
        el,
        reach: gsap.utils.clamp(0, DRIFT_MAX, Number(el.dataset.xpDrift) || 8),
        x: gsap.quickTo(el, 'x', { duration: DRIFT_SETTLE, ease: 'power3.out' }),
        y: gsap.quickTo(el, 'y', { duration: DRIFT_SETTLE, ease: 'power3.out' }),
      })
    );

    /* The section's box, cached. Reading it inside the frame callback would
       force a layout flush on every frame of every scroll. */
    let top = 0;
    let left = 0;
    let width = 1;
    let height = 1;
    let dirty = true;

    const invalidate = (): void => {
      dirty = true;
    };

    const measure = (): void => {
      const r = root.getBoundingClientRect();
      top = r.top;
      left = r.left;
      width = r.width || 1;
      height = r.height || 1;
      dirty = false;
    };

    /* Latched, so the "go home" write happens once when the pointer leaves
       rather than on every frame it spends elsewhere on the page. */
    let engaged = false;

    const unsubscribe = subscribePointer((p) => {
      if (dirty) measure();

      const x = p.x - left;
      const y = p.y - top;
      const near = p.inside && y > -SPOTLIGHT_MARGIN && y < height + SPOTLIGHT_MARGIN;

      if (!near) {
        if (engaged) {
          engaged = false;
          root.style.setProperty('--xp-on', '0');
          for (const d of drifters) {
            d.x(0);
            d.y(0);
          }
        }
        return;
      }

      engaged = true;
      root.style.setProperty('--xp-on', '1');
      root.style.setProperty('--xp-mx', `${x}px`);
      root.style.setProperty('--xp-my', `${y}px`);

      /* -1..1 from the section's own centre, so the drift reads against this
         section rather than against the viewport. */
      const nx = gsap.utils.clamp(-1, 1, (x / width) * 2 - 1);
      const ny = gsap.utils.clamp(-1, 1, (y / height) * 2 - 1);
      for (const d of drifters) {
        d.x(nx * d.reach);
        d.y(ny * d.reach);
      }
    });

    window.addEventListener('resize', invalidate);
    window.addEventListener('scroll', invalidate, { passive: true });
    const observer = new ResizeObserver(invalidate);
    observer.observe(root);

    return () => {
      unsubscribe();
      window.removeEventListener('resize', invalidate);
      window.removeEventListener('scroll', invalidate);
      observer.disconnect();
      root.style.removeProperty('--xp-on');
      root.style.removeProperty('--xp-mx');
      root.style.removeProperty('--xp-my');
      for (const d of drifters) {
        /* Kill before clearing: a quickTo still in flight would write its next
           frame over the cleared transform and strand the element off-centre. */
        gsap.killTweensOf(d.el);
        gsap.set(d.el, { clearProps: 'transform' });
      }
    };
  }, [rootRef, enabled]);
};
