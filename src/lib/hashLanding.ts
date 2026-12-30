/* Author: Jeyaseelan B */
'use client';

import { useEffect } from 'react';
import { getSectionTop, scrollToY } from './scroll';
import { isRestoringWorkScroll } from './workReturn';

/**
 * Lands the reader on the section their URL names.
 *
 * ── why the browser cannot do this itself ────────────────────────────────
 * Opening `/#skills` is a native anchor jump, and the browser performs it the
 * moment it parses the document. At that moment `#skills` does not exist:
 * every section on this page below the hero is a lazy chunk behind a Suspense
 * boundary, and what is in the document is a height placeholder with no id on
 * it. The jump finds nothing, does nothing, and nothing re-runs it when the
 * chunk arrives — so the reader lands on the hero. Measured before this
 * existed: `scrollY` was 0 at 390px, 768px and 1440px for `/#skills`, with
 * the section 1683-2069px further down the page.
 *
 * `scroll-margin-top` in main.scss is the other half of the same job and is
 * not a substitute for this one: it decides WHERE a jump lands relative to
 * the floating header, which only matters once a jump happens at all.
 *
 * ── the three things it has to wait for ──────────────────────────────────
 *  1. the element existing — the chunk has to mount.
 *  2. the opening's scroll lock releasing. The hero holds the page still
 *     while it measures (see src/lib/scrollLock.ts); scrolling under that
 *     lock is either reverted or fights it.
 *  3. the document settling. The sections ABOVE the target are lazy too, so
 *     the target keeps moving down as they arrive — one jump is not enough,
 *     and a jump that is not re-checked lands the reader short by however
 *     tall the About section turned out to be.
 *
 * So it polls for a short window and re-lands whenever the measurement
 * changes, which also covers a webfont settling and an image loading above.
 *
 * ── and the one thing that ends it ───────────────────────────────────────
 * The reader. Every tick checks that the page is still where this hook put it
 * (or at the top, before the first landing); the moment it is not, somebody
 * else is driving and the landing is over. Being dragged back by a script is
 * worse than landing in the wrong place — the same rule the Work restore in
 * src/lib/workReturn.ts plays by, for the same reason.
 */

/** How long the target is allowed to keep moving before this gives up. */
const SETTLE_MS = 3000;

/** Between checks. Fast enough to feel like one jump, cheap enough to poll. */
const POLL_MS = 100;

/** Slack for sub-pixel scroll positions and a browser's own rounding. */
const TOLERANCE = 4;

/**
 * Hashes that are not sections and must be left alone: `#main` is the skip
 * link's target and moving the page would undo what it is for, and
 * `#opening` is the hero's replay escape hatch (see openingPlayed.ts).
 */
const NOT_A_SECTION = new Set(['', 'main', 'opening']);

export const useHashLanding = (): void => {
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.replace('#', ''));
    if (NOT_A_SECTION.has(id)) return undefined;

    /* A return from a case study arrives at `/#work` with a recorded pixel
       position, and that is a better answer than the top of the section. */
    if (isRestoringWorkScroll()) return undefined;

    let timer = 0;
    let landed = -1;
    const deadline = Date.now() + SETTLE_MS;

    const tick = (): void => {
      const locked = document.documentElement.hasAttribute('data-scroll-locked');
      const top = locked ? null : getSectionTop(id);

      if (top !== null) {
        /* Before the first landing the page must still be at the top; after
           it, it must still be where this hook left it. Either way, a
           position this hook did not put there belongs to the reader. */
        const ours =
          landed === -1
            ? window.scrollY <= TOLERANCE
            : Math.abs(window.scrollY - landed) <= TOLERANCE;
        if (!ours) return;

        if (Math.abs(top - landed) > 1) {
          scrollToY(top, { immediate: true });
          landed = top;
        }
      }

      if (Date.now() < deadline) timer = window.setTimeout(tick, POLL_MS);
    };

    /* Deferred by a tick rather than run inline: on a client-side navigation
       the lazy chunk may already be mounted, and jumping before the browser
       has applied its own (correct) restore would fight it for one frame. */
    timer = window.setTimeout(tick, 0);

    return () => window.clearTimeout(timer);
  }, []);
};
