/* Author: Jeyaseelan B */
'use client';

/**
 * Coming back from a case study to the project you left.
 *
 * ── why this is not as simple as it sounds ──────────────────────────────
 * Both the browser and the App Router restore a scroll position on a back
 * navigation, and on this page both are wrong. The home page's sections are
 * lazy chunks behind Suspense, and the Work section is now around nine
 * thousand pixels tall; its placeholder is not. So at the instant the router
 * restores, the document is far shorter than the one the reader left, the
 * restore is clamped to the shorter height, and the reader lands roughly
 * 1900px above the project they clicked (measured, not estimated).
 *
 * Two consequences shape everything here:
 *
 *  1. **A pixel value cannot be restored, so an element is.** What is written
 *     down is a slug and the offset that showcase had from the top of the
 *     viewport. That answer stays correct however much the page above it has
 *     or has not finished loading.
 *
 *  2. **This cannot live inside the Work section.** That was the first
 *     attempt, and it never fired in time: the section is the lazy chunk, so
 *     a hook inside it does not run until well after the router has already
 *     restored — in development, more than a second and a half after. So the
 *     module is deliberately tiny and dependency-free, and the home page
 *     imports it eagerly; the loop then waits for the element to appear
 *     rather than racing it.
 *
 * It is the reason this file holds no GSAP import. Pulling the transition
 * module in eagerly would drag Flip into the first load for the sake of a few
 * lines of sessionStorage.
 */

import { useEffect } from 'react';

const RETURN_KEY = 'work:return';

/** Long enough for a slow lazy chunk, short enough not to outlive interest. */
const MAX_FRAMES = 240;
/** Frames the position must already be right before the loop lets go. */
const SETTLED_FRAMES = 20;
/** Older than this and it is a stale tab, not this journey. */
const MAX_AGE_MS = 5 * 60_000;

export type ReturnPoint = {
  /** Project slug, so the showcase can be found again by id. */
  slug: string;
  /** Where that showcase's top sat in the viewport when the reader left. */
  top: number;
  at: number;
};

/**
 * Records where the reader was. Called from the Work section's click handler
 * for every case-study link, including under reduced motion — remembering a
 * position is not an animation.
 */
export const rememberReturn = (point: ReturnPoint): void => {
  try {
    sessionStorage.setItem(RETURN_KEY, JSON.stringify(point));
  } catch {
    /* private mode, or storage disabled — the browser's restore is the
       fallback, and it is only wrong rather than broken */
  }
};

/**
 * Drops the recorded point.
 *
 * Called by the case study's own "back to the work" links. They are the
 * explicit version of the same journey, and the difference matters: pressing
 * Back means "put me where I was", while clicking "All work" means "show me
 * the top of the section". The two arrive at the identical URL — the header's
 * scroll-spy has already written `/#work` into the address bar by the time
 * anyone clicks a project — so the link saying so when it is used is the only
 * reliable way to tell them apart.
 */
export const forgetReturn = (): void => {
  try {
    sessionStorage.removeItem(RETURN_KEY);
  } catch {
    /* nothing stored, nothing to drop */
  }
};

const takeReturn = (): ReturnPoint | null => {
  try {
    const raw = sessionStorage.getItem(RETURN_KEY);
    sessionStorage.removeItem(RETURN_KEY);
    if (!raw) return null;
    const point = JSON.parse(raw) as ReturnPoint;
    if (!point?.slug || typeof point.top !== 'number') return null;
    if (Date.now() - point.at > MAX_AGE_MS) return null;
    return point;
  } catch {
    return null;
  }
};

/** One at a time, and outside React's lifecycle — see the note below. */
let restoring = false;

/**
 * Whether the Work restore currently owns the scroll position.
 *
 * Read by the hash landing in src/lib/hashLanding.ts, which is the only other
 * thing on this page that moves the reader without being asked to on the
 * frame it happens. Both are correct in isolation and they must not both run:
 * a return from a case study arrives at `/#work` WITH a recorded point, and
 * "the top of the Work section" is not the place the reader left. This one
 * wins, because it knows the exact pixel and the hash only knows the section.
 */
export const isRestoringWorkScroll = (): boolean => restoring;

/**
 * Holds the reader at `point` until the page stops moving under them.
 *
 * Deliberately a module-level routine rather than something an effect owns.
 * As an effect it was cancelled by its own cleanup when React settled the
 * Suspense boundary, a few hundred milliseconds before the router applied the
 * position it was there to correct — the loop has to outlive the mount that
 * started it.
 *
 * It ends on whichever comes first: the position holding steady for a few
 * frames, the frame budget, or the reader touching the page. That last one
 * matters most — being dragged back by a script is worse than landing in the
 * wrong place, and a reader who has started scrolling has said where they
 * want to be.
 */
const restoreTo = (point: ReturnPoint): void => {
  if (restoring) return;
  restoring = true;

  let frame = 0;
  let frames = 0;
  let settled = 0;

  const stop = () => {
    restoring = false;
    if (frame) cancelAnimationFrame(frame);
    for (const type of ['wheel', 'touchstart', 'keydown'] as const) {
      window.removeEventListener(type, stop);
    }
  };

  const align = () => {
    const el = document.getElementById(`work-${point.slug}`);

    if (el) {
      const y = Math.max(0, window.scrollY + el.getBoundingClientRect().top - point.top);
      if (Math.abs(y - window.scrollY) < 1) settled += 1;
      else {
        settled = 0;
        const lenis = window.__lenis;
        /* Lenis owns the position. `window.scrollTo` on its own is reverted
           on Lenis's next frame, which reads as the page refusing to stay
           put; when Lenis has not been constructed yet — reduced motion, or
           simply early — the native call is correct. */
        if (lenis) lenis.scrollTo(y, { immediate: true });
        else window.scrollTo(0, y);
      }
    }

    if (settled >= SETTLED_FRAMES || frames++ > MAX_FRAMES) stop();
    else frame = requestAnimationFrame(align);
  };

  for (const type of ['wheel', 'touchstart', 'keydown'] as const) {
    window.addEventListener(type, stop, { passive: true, once: true });
  }
  frame = requestAnimationFrame(align);
};

/**
 * Mounted on the home page itself, not inside the Work section — see the
 * header. There is nothing to do on an ordinary visit: without a recorded
 * point this reads one absent sessionStorage key and returns.
 */
export const useRestoreWorkScroll = (): void => {
  useEffect(() => {
    const point = takeReturn();
    if (!point) return;

    /* `/#work` is NOT treated as an anchor request, and that is deliberate:
       the header's scroll-spy writes the current section into the address bar
       as the reader scrolls, so by the time anyone clicks a project the URL
       already says `/#work` and the history entry they come back to carries
       it. Reading that as "the reader asked for the top of the section" is
       what stopped this running on the one journey it exists for. The case
       study's own links call `forgetReturn()` when they genuinely do mean the
       top of the section. Any other hash is a real request for somewhere
       else, and wins. */
    const hash = window.location.hash;
    if (hash && hash !== '#work') return;

    restoreTo(point);
  }, []);
};
