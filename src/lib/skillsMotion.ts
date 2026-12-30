/* Author: Jeyaseelan B */
'use client';

/**
 * The motion layer behind the Skills section.
 *
 * Built the same way as src/lib/experienceMotion.ts, and for the same reason:
 * the parts mark themselves with `data-sk="…"` and the hooks here find them
 * inside one `gsap.context` scoped to the section root. Nothing is threaded
 * through props, so a card can be re-laid-out at any breakpoint without the
 * timeline knowing or caring.
 *
 * The attribute contract, in full:
 *
 *   data-sk="eyebrow|heading|rule|lead|marquee|card|panel"
 *       a block of the scroll sequence, revealed in the order it appears
 *   data-sk-word
 *       a word inside a masked heading line — the thing that actually travels
 *   data-sk-stagger
 *       a part of a card's own cascade (a logo, a tile, an illustration)
 *   data-sk-fade
 *       the same cascade, but opacity ONLY — for anything whose transform is
 *       owned by a frame loop. See the note on `fades` below.
 *   data-sk-draw
 *       an SVG path that draws itself in when its card arrives
 *   data-sk-drift="<px>"
 *       follows the pointer by at most px, on a fine pointer only
 *   data-sk-tilt="<deg>"
 *       tips toward the pointer by at most deg, on a fine pointer only
 *
 * Three things are deliberately absent, because each already exists once for
 * the whole page and a second copy would be the bug:
 *
 *   - no requestAnimationFrame loop. The pointer work rides GSAP's ticker via
 *     src/lib/pointer.ts, which is the page's single pointer listener.
 *   - no Lenis/ScrollTrigger handshake. SmoothScroll.tsx owns it.
 *   - no React state on any per-frame path. Scroll and pointer both write to
 *     the DOM directly; nothing here causes a render.
 */

import { useEffect, useLayoutEffect, useState, type RefObject } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { subscribePointer } from './pointer';

/** Guards the SSR warning without pulling in @gsap/react for one line. */
const useIsoLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

gsap.registerPlugin(ScrollTrigger);

/* ── the entrance ────────────────────────────────────────────────────────── */

const q = (root: HTMLElement, name: string): HTMLElement[] =>
  Array.from(root.querySelectorAll<HTMLElement>(`[data-sk="${name}"]`));

const qa = (root: HTMLElement, selector: string): HTMLElement[] =>
  Array.from(root.querySelectorAll<HTMLElement>(selector));

/**
 * Reveals each block as it reaches the fold, in page order.
 *
 * One ScrollTrigger per block rather than one long pinned timeline. The
 * sequence the brief describes — heading, underline, cards, logos, then each
 * card's own illustration — is simply the order those blocks occupy in the
 * document, so scrolling produces it for free. Pinning would buy nothing here
 * and would cost the reader control of the page.
 *
 * Two rules, both easy to get wrong:
 *
 *   - every tween ENDS at the element's own resting style. The stylesheet
 *     paints the finished state and GSAP only ever supplies a from-state.
 *     That is what guarantees "keep all cards visible after their entrance
 *     animation", and what makes this whole layer safe to not run at all.
 *   - from-states are set inside a `matchMedia` block for
 *     `no-preference` only, so a visitor who asked for reduced motion never
 *     has anything hidden from them in the first place.
 */
export const useSkillsEntrance = (rootRef: RefObject<HTMLElement | null>): void => {
  useIsoLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;

    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        /* `once: true` throughout — a section that re-animates on the way
           back up reads as a glitch rather than as a reveal. */
        const lift = (targets: HTMLElement[], y: number, start = 'top 88%') => {
          if (targets.length === 0) return;
          gsap.set(targets, { opacity: 0, y });
          gsap.to(targets, {
            opacity: 1,
            y: 0,
            duration: 0.9,
            ease: 'power3.out',
            stagger: 0.08,
            scrollTrigger: { trigger: targets[0], start, once: true },
          });
        };

        /* 1. the eyebrow. */
        lift(q(root, 'eyebrow'), 14);

        /* 2. the heading — word by word, out of a line mask. The words are
              the travellers; the line around them is the mask, so there is
              one movement here rather than a line slide and a word slide
              fighting over the same pixels. */
        for (const heading of q(root, 'heading')) {
          const words = qa(heading, '[data-sk-word]');
          if (words.length === 0) continue;
          gsap.set(words, { yPercent: 112, opacity: 0 });
          gsap.to(words, {
            yPercent: 0,
            opacity: 1,
            duration: 1.05,
            ease: 'power4.out',
            stagger: 0.055,
            scrollTrigger: { trigger: heading, start: 'top 86%', once: true },
          });
        }

        /* 3. the yellow underline drawing itself across. */
        for (const rule of q(root, 'rule')) {
          gsap.set(rule, { scaleX: 0, transformOrigin: 'left center' });
          gsap.to(rule, {
            scaleX: 1,
            duration: 1.3,
            ease: 'power3.inOut',
            scrollTrigger: { trigger: rule, start: 'top 94%', once: true },
          });
        }

        /* 4-5. the supporting copy and the marquee strip. */
        lift(q(root, 'lead'), 22);
        lift(q(root, 'marquee'), 18, 'top 94%');

        /* 6-9. each bento card: the card itself, then its own parts a beat
                behind it — logos, tiles, illustrations, whatever the card
                happens to have marked. */
        for (const card of [...q(root, 'card'), ...q(root, 'panel')]) {
          const parts = qa(card, '[data-sk-stagger]');
          /* Elements whose transform belongs to something else. The orbit's
             six logos are the case this exists for: their position is written
             to `style.transform` every frame by the card's own loop, and a
             stagger that lands on `y: 0, scale: 1` writes `translate(0,0)`
             over the top of it. While the orbit is running the loop wins the
             next frame and nobody sees it — but below 560px the orbit is
             parked, so GSAP's write was the last one and all six logos sat on
             top of each other in the corner for the life of the page.

             The rule this encodes: anything positioned by a frame loop gets
             `data-sk-fade`, never `data-sk-stagger`. */
          const fades = qa(card, '[data-sk-fade]');
          const paths = qa(card, '[data-sk-draw]') as unknown as SVGPathElement[];

          const tl = gsap.timeline({
            scrollTrigger: { trigger: card, start: 'top 84%', once: true },
          });

          gsap.set(card, { opacity: 0, y: 44 });
          tl.to(card, { opacity: 1, y: 0, duration: 1, ease: 'power3.out' });

          if (parts.length > 0) {
            gsap.set(parts, { opacity: 0, y: 16, scale: 0.92 });
            tl.to(
              parts,
              {
                opacity: 1,
                y: 0,
                scale: 1,
                duration: 0.7,
                ease: 'back.out(1.6)',
                stagger: 0.045,
              },
              '-=0.7'
            );
          }

          if (fades.length > 0) {
            gsap.set(fades, { opacity: 0 });
            tl.to(
              fades,
              { opacity: 1, duration: 0.55, ease: 'power2.out', stagger: 0.05 },
              '-=0.6'
            );
          }

          /* The state-management connectors. `getTotalLength` is the one
             measurement here that has to happen after layout, which is why
             this runs in a layout effect rather than at module scope. */
          if (paths.length > 0) {
            for (const path of paths) {
              const length = path.getTotalLength();
              gsap.set(path, { strokeDasharray: length, strokeDashoffset: length });
            }
            tl.to(
              paths,
              { strokeDashoffset: 0, duration: 1.1, ease: 'power2.inOut', stagger: 0.09 },
              '-=0.6'
            );
          }
        }
      });

      return () => mm.revert();
    }, root);

    return () => ctx.revert();
  }, [rootRef]);
};

/* ── continuous animation, gated ─────────────────────────────────────────── */

/**
 * True only while the element is on screen AND the tab is in front AND the
 * visitor has not asked for reduced motion.
 *
 * Every looping animation in this section — the orbit, the responsive
 * playground, the data-flow packets, the marquee — hangs off one of these.
 * A loop that keeps running in a background tab or four screens up the page
 * is the single easiest way to spend a phone's battery on nothing.
 */
export const useActiveWhenVisible = (ref: RefObject<HTMLElement | null>): boolean => {
  const [active, setActive] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;

    const reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let onScreen = false;

    const sync = () => setActive(onScreen && !document.hidden && !reduceQuery.matches);

    const observer = new IntersectionObserver(
      (entries) => {
        onScreen = entries.some((entry) => entry.isIntersecting);
        sync();
      },
      /* Zero threshold: a card taller than the viewport never reaches a
         fractional one, and "any part of it is visible" is exactly the
         question being asked. */
      { threshold: 0 }
    );
    observer.observe(el);

    document.addEventListener('visibilitychange', sync);
    reduceQuery.addEventListener('change', sync);

    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', sync);
      reduceQuery.removeEventListener('change', sync);
    };
  }, [ref]);

  return active;
};

/**
 * A media query as a boolean, subscribed rather than sampled.
 *
 * Starts `false` on purpose: the first render happens before any query can
 * be consulted, and the effect corrects it in the same commit. Starting from
 * a `window.innerWidth` read instead would be a hydration mismatch waiting
 * for the first server-rendered page that uses it.
 */
export const useMediaQuery = (query: string): boolean => {
  const [matches, setMatches] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia(query);
    const update = () => setMatches(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, [query]);

  return matches;
};

/* ── the pointer layer ───────────────────────────────────────────────────── */

/** How long a drifting element takes to catch up, in seconds. */
const DRIFT_SETTLE = 0.6;

/** The brief's movement band. Past this a decorative layer stops reading as
    depth and starts reading as a layout bug. */
const DRIFT_MAX = 12;

/** And the rotation band. Four degrees is where type starts to look soft. */
const TILT_MAX = 4;

/** Vertical slack either side of the section, so the wash is already fading
    in as the section arrives rather than snapping on at its exact top edge. */
const SPOTLIGHT_MARGIN = 200;

/** How far outside a tilting card's own box the pointer still tips it. */
const TILT_MARGIN = 40;

type Drifter = {
  el: HTMLElement;
  reach: number;
  x: (value: number) => void;
  y: (value: number) => void;
};

type Tilter = {
  el: HTMLElement;
  max: number;
  rx: (value: number) => void;
  ry: (value: number) => void;
  /* The card's own box, cached. Reading it per frame would force a layout
     flush on every frame of every scroll. */
  cx: number;
  cy: number;
  halfW: number;
  halfH: number;
  engaged: boolean;
};

/**
 * The section's entire mouse-responsive layer, on ONE subscription.
 *
 * Three jobs:
 *
 *   - writes the cursor position into `--sk-mx` / `--sk-my` on the section
 *     root, in px relative to the section itself, which the stylesheet uses
 *     to place a very low-opacity radial spotlight. One pair of custom
 *     properties for the whole section, so the number of cards does not
 *     change the cost.
 *   - drifts every `[data-sk-drift="<px>"]` element toward the cursor by at
 *     most that many px.
 *   - tips every `[data-sk-tilt="<deg>"]` card toward the cursor by at most
 *     that many degrees, which is the brief's 2-4deg perspective band.
 *
 * No card registers a listener of its own. The section subscribes once and
 * src/lib/pointer.ts fans a single passive listener out on GSAP's existing
 * ticker.
 *
 * `enabled` carries the fine-pointer-and-not-reduced-motion gate down from
 * the component, so on a phone this attaches nothing at all.
 */
export const useSkillsPointer = (
  rootRef: RefObject<HTMLElement | null>,
  enabled: boolean
): void => {
  useEffect(() => {
    const root = rootRef.current;
    if (!root || !enabled) return undefined;

    const drifters: Drifter[] = Array.from(
      root.querySelectorAll<HTMLElement>('[data-sk-drift]')
    ).map((el) => ({
      el,
      reach: gsap.utils.clamp(0, DRIFT_MAX, Number(el.dataset.skDrift) || 8),
      x: gsap.quickTo(el, 'x', { duration: DRIFT_SETTLE, ease: 'power3.out' }),
      y: gsap.quickTo(el, 'y', { duration: DRIFT_SETTLE, ease: 'power3.out' }),
    }));

    const tilters: Tilter[] = Array.from(
      root.querySelectorAll<HTMLElement>('[data-sk-tilt]')
    ).map((el) => {
      /* The perspective has to live on the tween, not on a CSS ancestor: a
         `perspective` declared on the grid would be measured from the grid's
         centre, so the same rotation would read differently on a card at the
         left edge than on one in the middle. */
      gsap.set(el, { transformPerspective: 1000, transformOrigin: 'center center' });
      return {
        el,
        max: gsap.utils.clamp(0, TILT_MAX, Number(el.dataset.skTilt) || 2.5),
        rx: gsap.quickTo(el, 'rotationX', { duration: 0.7, ease: 'power3.out' }),
        ry: gsap.quickTo(el, 'rotationY', { duration: 0.7, ease: 'power3.out' }),
        cx: 0,
        cy: 0,
        halfW: 0,
        halfH: 0,
        engaged: false,
      };
    });

    /* The section's own box, cached for the same reason. */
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

      for (const t of tilters) {
        const box = t.el.getBoundingClientRect();
        t.cx = box.left + box.width / 2;
        t.cy = box.top + box.height / 2;
        t.halfW = box.width / 2;
        t.halfH = box.height / 2;
      }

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
          root.style.setProperty('--sk-on', '0');
          for (const d of drifters) {
            d.x(0);
            d.y(0);
          }
          for (const t of tilters) {
            t.engaged = false;
            t.rx(0);
            t.ry(0);
          }
        }
        return;
      }

      engaged = true;
      root.style.setProperty('--sk-on', '1');
      root.style.setProperty('--sk-mx', `${x}px`);
      root.style.setProperty('--sk-my', `${y}px`);

      /* -1..1 from the section's own centre, so the drift reads against this
         section rather than against the viewport. */
      const nx = gsap.utils.clamp(-1, 1, (x / width) * 2 - 1);
      const ny = gsap.utils.clamp(-1, 1, (y / height) * 2 - 1);
      for (const d of drifters) {
        d.x(nx * d.reach);
        d.y(ny * d.reach);
      }

      for (const t of tilters) {
        if (t.halfW === 0 && t.halfH === 0) continue;
        const dx = p.x - t.cx;
        const dy = p.y - t.cy;
        const inside =
          Math.abs(dx) < t.halfW + TILT_MARGIN && Math.abs(dy) < t.halfH + TILT_MARGIN;

        if (!inside) {
          if (t.engaged) {
            t.engaged = false;
            t.rx(0);
            t.ry(0);
          }
          continue;
        }

        t.engaged = true;
        /* Pointer above centre tips the top edge away, which is the way
           round that reads as the card leaning toward the cursor. */
        t.rx(gsap.utils.clamp(-1, 1, -dy / t.halfH) * t.max);
        t.ry(gsap.utils.clamp(-1, 1, dx / t.halfW) * t.max);
      }
    });

    window.addEventListener('resize', invalidate);
    /* Passive, and it only sets a boolean — the measurement itself is
       deferred to the next frame callback, so a fast scroll costs one layout
       read per frame rather than one per scroll event. */
    window.addEventListener('scroll', invalidate, { passive: true });
    const observer = new ResizeObserver(invalidate);
    observer.observe(root);

    return () => {
      unsubscribe();
      window.removeEventListener('resize', invalidate);
      window.removeEventListener('scroll', invalidate);
      observer.disconnect();
      root.style.removeProperty('--sk-on');
      root.style.removeProperty('--sk-mx');
      root.style.removeProperty('--sk-my');
      for (const d of drifters) {
        /* Kill before clearing: a quickTo still in flight would write its
           next frame over the cleared transform and strand the element
           off-centre for the life of the page. */
        gsap.killTweensOf(d.el);
        gsap.set(d.el, { clearProps: 'transform' });
      }
      for (const t of tilters) {
        gsap.killTweensOf(t.el);
        gsap.set(t.el, { clearProps: 'transform,perspective' });
      }
    };
  }, [rootRef, enabled]);
};
