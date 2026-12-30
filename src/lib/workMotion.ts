/* Author: Jeyaseelan B */
"use client";

/**
 * The motion layer behind the Work section.
 *
 * Everything here is GSAP + ScrollTrigger, and everything here is driven off
 * data attributes rather than refs threaded through props — a showcase marks
 * its parts with `data-wk="…"` and the hooks below find them inside one
 * `gsap.context` scoped to that showcase's root. That is what lets four quite
 * different layouts share one timeline: the composition changes, the names of
 * the parts do not.
 *
 * The attribute contract, in full:
 *
 *   data-wk="num|title|panel|desktop|mobile|tablet|meta|action|deco"
 *       a part of the entrance timeline
 *   data-wk-parallax="<px>"
 *       drifts +px to -px across the showcase's own scroll range (scrubbed)
 *   data-wk-depth="<px>"
 *       follows the pointer by at most px, on a fine pointer only
 *
 * Parallax and depth deliberately never land on the same element: parallax
 * owns `y`, depth owns `x` and `y`, and one would overwrite the other every
 * frame. The layouts nest them instead — a parallax wrapper around a depth
 * wrapper around the device.
 */

import { useEffect, useLayoutEffect, type RefObject } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { hasFinePointer, subscribePointer } from "./pointer";

/** Guards against the SSR warning without pulling in @gsap/react for one line. */
const useIsoLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

gsap.registerPlugin(ScrollTrigger);

/** Only ever asked at effect time, so `window` is always there. */
const prefersReduced = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* Note what is NOT in this file: anything that tells ScrollTrigger when Lenis
   has scrolled, and anything that runs its own requestAnimationFrame. Both
   already exist once for the whole page — the Lenis/ScrollTrigger handshake in
   SmoothScroll.tsx, and the single ticker-driven pointer loop in
   src/lib/pointer.ts. Re-adding either here would be the second one. */

/* ── the shared refresh ──────────────────────────────────────────────────
   Three sections ask for a ScrollTrigger refresh — Work, Skills, Experience —
   and each of them used to ask up to three times: once on mount, once on
   `load`, once when the fonts settled. Up to nine refreshes, several of them
   in the same frame, each one a full remeasure of every trigger on the page.

   That was wasteful, and it was also a bug. The on-mount call ran
   SYNCHRONOUSLY inside the effect, which is to say while React was still
   committing the rest of that render — including the effects in sibling
   sections that were busy creating the very triggers this was remeasuring.
   ScrollTrigger threw from inside `refresh()` ("Cannot read properties of
   undefined (reading 'end')"), the throw propagated out of the effect, and
   React tore down the tree: the home page rendered as a single viewport with
   no sections in it at all. Reproduced at roughly one load in ten, at every
   width, which is exactly the shape of a commit-order race.

   So the refresh is now one module-level scheduler rather than a hook-local
   call, and it does three things the old version did not:

     - it never runs synchronously inside an effect. The soonest it can run
       is the next frame, by which point React has finished committing and
       every trigger in that commit exists.
     - it coalesces. Nine requests in one frame are one remeasure.
     - it cannot take the page down. A remeasure is an optimisation — the
       triggers still work against their original measurements if it fails —
       so a throw here is logged and swallowed rather than propagated. */
let refreshQueued = false;

const runRefresh = (): void => {
  refreshQueued = false;
  try {
    ScrollTrigger.refresh();
  } catch (error) {
    /* Never fatal: a failed remeasure leaves the triggers on their previous
       numbers, which is a cosmetic drift. Letting it reach React instead
       unmounted the entire page. */
    if (process.env.NODE_ENV !== "production") {
      console.warn("ScrollTrigger.refresh() failed; keeping prior measurements", error);
    }
  }
};

/** Coalesces every caller in a frame into one remeasure, never synchronous. */
export const scheduleScrollTriggerRefresh = (): void => {
  if (refreshQueued || typeof window === "undefined") return;
  refreshQueued = true;
  window.requestAnimationFrame(runRefresh);
};

/**
 * ScrollTrigger measures against the page as it is at creation time. Project
 * screenshots are lazy, the heading uses a webfont, and the sections above
 * this one mount from their own chunks — all three change the page's height
 * after the triggers exist, and a stale trigger fires at the wrong scroll
 * position. One refresh once this section has mounted, one on window load,
 * one when the fonts settle — all three deferred and coalesced by the
 * scheduler above.
 */
export const useScrollTriggerRefresh = (): void => {
  useEffect(() => {
    let cancelled = false;
    const refresh = () => {
      if (!cancelled) scheduleScrollTriggerRefresh();
    };

    /* Deferred even when the document is already complete — see the note
       above for what calling this synchronously did. */
    refresh();
    if (document.readyState !== "complete") {
      window.addEventListener("load", refresh, { once: true });
    }

    document.fonts?.ready.then(refresh).catch(() => {
      /* No webfonts, or a face that failed to load. The other two refreshes
         still happen and the triggers are still measured; the only thing
         lost is the remeasure after a late face changes the layout. */
    });

    return () => {
      cancelled = true;
      window.removeEventListener("load", refresh);
    };
  }, []);
};

/**
 * `gsap.set([])` and `timeline.to([], …)` both log "GSAP target not found",
 * and most layouts legitimately lack some parts — a split project has no
 * tablet, a bento has no `deco`. Skipping an empty list keeps the console
 * clean without reaching for `nullTargetWarn: false`, which would also
 * swallow the warning when a selector is genuinely wrong.
 *
 * The timeline uses absolute positions, so a skipped tween shifts nothing.
 */
const setPart = (targets: HTMLElement[], vars: gsap.TweenVars): void => {
  if (targets.length) gsap.set(targets, vars);
};

const addPart = (
  tl: gsap.core.Timeline,
  targets: HTMLElement[],
  vars: gsap.TweenVars,
  at: number,
): gsap.core.Timeline => (targets.length ? tl.to(targets, vars, at) : tl);

/** Every part the entrance timeline knows how to animate, in timeline order. */
type Parts = Record<string, HTMLElement[]>;

const collect = (root: HTMLElement): Parts => {
  const by = (name: string) =>
    Array.from(root.querySelectorAll<HTMLElement>(`[data-wk="${name}"]`));
  return {
    num: by("num"),
    title: Array.from(
      root.querySelectorAll<HTMLElement>('[data-wk="title"] .wk-mask__inner'),
    ),
    panel: by("panel"),
    desktop: by("desktop"),
    desktopShot: Array.from(
      root.querySelectorAll<HTMLElement>('[data-wk="desktop"] img'),
    ),
    mobile: by("mobile"),
    tablet: by("tablet"),
    meta: Array.from(
      root.querySelectorAll<HTMLElement>('[data-wk="meta"] > *'),
    ),
    action: by("action"),
    deco: by("deco"),
  };
};

/**
 * The entrance. One timeline per showcase, fired once when its top passes 78%
 * of the viewport, and never replayed — a showcase that re-animates every time
 * it is scrolled back past reads as a glitch rather than as a reveal.
 *
 * Two rules the brief is explicit about and that are easy to get wrong:
 *
 *  - every part finishes at its own resting style, so the end state of this
 *    timeline is the stylesheet's state and nothing is left at a reduced
 *    opacity. No project is ever dimmed for not being the active one.
 *  - the from-states are set synchronously in a layout effect, before paint.
 *    `gsap.from()` would have the browser paint the resting state for one
 *    frame first, which on a six-panel section is six visible flashes.
 *
 * Under reduced motion none of this is built: the matchMedia query simply
 * never matches, and the markup renders at rest.
 */
export const useShowcaseEntrance = (
  rootRef: RefObject<HTMLElement | null>,
): void => {
  useIsoLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;

    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const p = collect(root);

        /* Held back before the first paint. Anything the timeline does not
           know about is simply never hidden, so a part added to a layout and
           not to this list degrades to "visible", not to "invisible forever". */
        setPart([p.num, p.meta, p.action].flat(), { opacity: 0 });
        setPart(p.num, { y: 34 });
        setPart(p.meta, { y: 22 });
        setPart(p.action, {
          clipPath: "inset(0 100% 0 0 round 6px)",
          opacity: 1,
        });
        setPart(p.title, { yPercent: 108 });
        setPart(p.panel, { opacity: 0, scale: 0.985 });
        setPart(p.desktop, { clipPath: "inset(0 0 100% 0)" });
        setPart(p.desktopShot, { scale: 1.06 });
        setPart([p.mobile, p.tablet].flat(), { opacity: 0, y: 56 });
        setPart(p.deco, { opacity: 0, scale: 0.6 });

        const tl = gsap.timeline({
          defaults: { duration: 0.9, ease: "power3.out" },
          scrollTrigger: { trigger: root, start: "top 78%", once: true },
        });

        addPart(tl, p.panel, { opacity: 1, scale: 1, duration: 1.1 }, 0);
        addPart(tl, p.num, { opacity: 1, y: 0, duration: 0.7 }, 0.05);
        addPart(
          tl,
          p.title,
          { yPercent: 0, duration: 1, stagger: 0.08, ease: "power4.out" },
          0.1,
        );
        addPart(
          tl,
          p.desktop,
          { clipPath: "inset(0 0 0% 0)", duration: 1.15, ease: "power3.inOut" },
          0.18,
        );
        addPart(
          tl,
          p.desktopShot,
          { scale: 1, duration: 1.5, ease: "power3.out" },
          0.18,
        );
        addPart(tl, p.tablet, { opacity: 1, y: 0, duration: 1 }, 0.42);
        addPart(tl, p.mobile, { opacity: 1, y: 0, duration: 1 }, 0.52);
        addPart(
          tl,
          p.deco,
          { opacity: 1, scale: 1, duration: 0.8, ease: "back.out(1.7)" },
          0.5,
        );
        addPart(
          tl,
          p.meta,
          { opacity: 1, y: 0, duration: 0.7, stagger: 0.06 },
          0.58,
        );
        addPart(
          tl,
          p.action,
          {
            clipPath: "inset(0 0% 0 0 round 6px)",
            duration: 0.8,
            ease: "power3.inOut",
          },
          0.74,
        );

        /* Scrubbed layer drift. Each layer declares its own travel in px, so
           the depth order is readable in the markup rather than encoded here. */
        root
          .querySelectorAll<HTMLElement>("[data-wk-parallax]")
          .forEach((el) => {
            const travel = Number(el.dataset.wkParallax) || 0;
            if (!travel) return;
            gsap.fromTo(
              el,
              { y: travel },
              {
                y: -travel,
                ease: "none",
                scrollTrigger: {
                  trigger: root,
                  start: "top bottom",
                  end: "bottom top",
                  scrub: 0.7,
                },
              },
            );
          });

        return () => {
          tl.scrollTrigger?.kill();
          tl.kill();
        };
      });

      return () => mm.revert();
    }, root);

    return () => ctx.revert();
  }, [rootRef]);
};

/**
 * Pointer-reactive depth, capped at whatever each layer asks for (8–15px in
 * practice), so the devices sit on slightly different planes as the cursor
 * crosses a showcase.
 *
 * It reads the shared pointer store rather than attaching a listener: that is
 * one passive `pointermove` and one GSAP ticker callback for the whole page,
 * however many showcases subscribe. Six showcases with six listeners each
 * firing at mouse polling rate was the thing to avoid.
 *
 * The offsets are measured from the showcase's own centre, and a showcase that
 * is off-screen or that the pointer is nowhere near simply resolves to zero
 * and costs two subtractions a frame. `IntersectionObserver` parks it
 * completely while the section is out of view.
 */
export const usePointerDepth = (
  rootRef: RefObject<HTMLElement | null>,
): void => {
  useEffect(() => {
    const root = rootRef.current;
    if (!root || !hasFinePointer() || prefersReduced()) return undefined;

    const layers = Array.from(
      root.querySelectorAll<HTMLElement>("[data-wk-depth]"),
    ).map((el) => ({
      el,
      amount: Number(el.dataset.wkDepth) || 10,
      toX: gsap.quickTo(el, "x", { duration: 0.7, ease: "power3.out" }),
      toY: gsap.quickTo(el, "y", { duration: 0.7, ease: "power3.out" }),
    }));
    if (!layers.length) return undefined;

    /* Parked while the showcase is off screen: five of the six always are, and
       a subscriber that returns on its first line costs nothing. This is also
       what keeps the one `getBoundingClientRect` below from running sixty
       times a second for six sections nobody is looking at. */
    let visible = false;

    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        if (visible) return;
        for (const layer of layers) {
          layer.toX(0);
          layer.toY(0);
        }
      },
      { rootMargin: "10% 0px" },
    );
    observer.observe(root);

    const unsubscribe = subscribePointer((p) => {
      if (!visible || p.type !== "mouse" || !p.inside) return;
      /* Read fresh rather than cached: the box moves with every scrolled
         pixel, and caching it means keeping it in step with scroll, resize,
         and every lazy image that changes the height above. One read per
         frame, on at most the one or two showcases actually on screen. */
      const rect = root.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      // -1 … +1 from the centre of this showcase, clamped at its edges
      const nx = gsap.utils.clamp(
        -1,
        1,
        ((p.x - rect.left) / rect.width) * 2 - 1,
      );
      const ny = gsap.utils.clamp(
        -1,
        1,
        ((p.y - rect.top) / rect.height) * 2 - 1,
      );
      for (const layer of layers) {
        layer.toX(nx * layer.amount);
        layer.toY(ny * layer.amount);
      }
    });

    return () => {
      unsubscribe();
      observer.disconnect();
      for (const layer of layers) gsap.set(layer.el, { x: 0, y: 0 });
    };
  }, [rootRef]);
};
