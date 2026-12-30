/* Author: Jeyaseelan B */
'use client';

import { useEffect, type RefObject } from 'react';
import { useRouter } from 'next/navigation';
import { gsap } from 'gsap';
import { Flip } from 'gsap/Flip';
import { rememberReturn } from '../../lib/workReturn';

gsap.registerPlugin(Flip);

/**
 * The hand-off from a showcase to its case study.
 *
 * A true shared element across a route change is not available here — this is
 * a static export, and the case study is a different document tree that does
 * not exist until the router gets there. What is available, and what this
 * does, is the half the eye actually reads: the picture you clicked lifts out
 * of the page and expands into the position the case study's hero artwork
 * occupies, a veil closes over it in the project's own colour, and the route
 * changes behind that veil. The new page fades up from the same colour (see
 * PageChrome), so the two halves meet.
 *
 * The clone is a real Flip: measured in place, re-styled to its destination,
 * and animated from the recorded state. Doing it by hand with two rects is
 * the same arithmetic done worse.
 *
 * It is a progressive enhancement over a plain link, not a replacement for
 * one. Under reduced motion, on a modified click (new tab, new window), on a
 * middle click, or if the source image cannot be found, nothing is prevented
 * and the browser navigates exactly as it would have.
 */

/** Everything appended to <body>, so teardown can take it with it. */
const makeOverlay = (veilColor: string) => {
  const veil = document.createElement('div');
  Object.assign(veil.style, {
    position: 'fixed',
    inset: '0',
    background: veilColor,
    opacity: '0',
    zIndex: '95',
    pointerEvents: 'none',
  } satisfies Partial<CSSStyleDeclaration>);
  return veil;
};

export const useProjectTransition = (rootRef: RefObject<HTMLElement | null>): void => {
  const router = useRouter();

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;

    /* Note that reduced motion is NOT checked here any more. The listener is
       always attached, because recording where the reader was is not an
       animation — a visitor who has asked for less motion still deserves to
       come back to the project they left. Only the Flip below is gated. */
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

    /** Nodes living outside React's tree; the cleanup below owns them. */
    const orphans = new Set<HTMLElement>();
    const timers = new Set<number>();

    const clear = () => {
      for (const node of orphans) node.remove();
      orphans.clear();
      for (const id of timers) window.clearTimeout(id);
      timers.clear();
    };

    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

      const link = (event.target as Element | null)?.closest<HTMLAnchorElement>('a[data-flip]');
      const href = link?.getAttribute('href');
      if (!link || !href) return;

      const showcase = link.closest<HTMLElement>('.wk');
      const source = showcase?.querySelector<HTMLElement>('[data-wk="desktop"] img');
      if (!showcase) return;

      /* Recorded before anything else, and whatever happens next — this is the
         only moment at which where-the-reader-was is still knowable. */
      const slug = showcase.id.replace(/^work-/, '');
      if (slug) {
        rememberReturn({ slug, top: showcase.getBoundingClientRect().top, at: Date.now() });
      }

      if (!source || reduced.matches) return;

      const rect = source.getBoundingClientRect();
      // Off-screen or not laid out: nothing to fly, so let the link be a link.
      if (rect.width < 2 || rect.height < 2) return;

      event.preventDefault();

      const clone = source.cloneNode(true) as HTMLElement;
      clone.removeAttribute('data-wk');
      Object.assign(clone.style, {
        position: 'fixed',
        top: `${rect.top}px`,
        left: `${rect.left}px`,
        width: `${rect.width}px`,
        height: `${rect.height}px`,
        margin: '0',
        objectFit: 'cover',
        objectPosition: 'top center',
        borderRadius: '10px',
        zIndex: '94',
        pointerEvents: 'none',
        willChange: 'transform',
      } satisfies Partial<CSSStyleDeclaration>);

      /* Read from <html>, not from the showcase: a dark showcase resolves
         `--paper` to its own slab, and veiling to near-black before a light
         case study fades up is a flash rather than a transition. The page
         behind the router is always the light paper. */
      const veil = makeOverlay(
        getComputedStyle(document.documentElement).getPropertyValue('--paper').trim() || '#fafafa'
      );

      document.body.append(clone, veil);
      orphans.add(clone).add(veil);

      const state = Flip.getState(clone);

      /* `clientWidth`, not `100vw`: vw includes the scrollbar, and a clone one
         scrollbar too wide pushes a horizontal scrollbar for the half-second
         it is on screen. */
      const vw = document.documentElement.clientWidth;
      Object.assign(clone.style, {
        top: '0',
        left: '0',
        width: `${vw}px`,
        height: `${Math.round(window.innerHeight * 0.56)}px`,
        borderRadius: '0',
      } satisfies Partial<CSSStyleDeclaration>);

      Flip.from(state, { duration: 0.62, ease: 'power3.inOut', absolute: true });

      gsap.to(veil, {
        opacity: 1,
        duration: 0.3,
        delay: 0.34,
        onComplete: () => {
          router.push(href);
          /* The veil is the same colour the incoming page fades up from, so
             it can go as soon as the route has changed — holding it longer
             only delays the page behind it. */
          timers.add(window.setTimeout(clear, 160));
        },
      });
    };

    root.addEventListener('click', onClick);

    return () => {
      root.removeEventListener('click', onClick);
      clear();
    };
  }, [rootRef, router]);
};

/**
 * Puts the reader back where they were when they left for a case study.
 *
 * The browser already restores a scroll position on a back navigation, and on
 * this page that position is wrong: the sections are lazy chunks and the
 * screenshots load as they are reached, so at the instant the browser
 * restores, the document is shorter than the one the reader left and the
 * restore is clamped — in testing, about 1900px above the project they had
 * been looking at.
 *
 * So the correction is made against the showcase element rather than against a
 * number, and it is reapplied for a short window while the page above it is
 * still settling. It stops the moment the reader touches the page: being
 * yanked back by a script is worse than landing in the wrong place, and a
 * reader who has started scrolling has told you where they want to be.
 */
