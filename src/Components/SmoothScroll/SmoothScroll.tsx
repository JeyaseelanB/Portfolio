/* Author: Jeyaseelan B */
'use client';

import { useEffect } from 'react';
import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { isScrollLocked } from '../../lib/scrollLock';

gsap.registerPlugin(ScrollTrigger);

/**
 * Momentum scrolling for the whole page, on GSAP's clock.
 *
 * Two things changed here when the interactive layer arrived, and both are
 * about there being exactly ONE animation loop on the page.
 *
 * 1. **Lenis is driven by `gsap.ticker`, not by its own rAF.** It used to run
 *    a `requestAnimationFrame` loop of its own alongside GSAP's. Two loops is
 *    not merely wasteful: they interleave in an order nothing defines, so a
 *    tween reading a scroll-derived value could see this frame's scroll or
 *    last frame's depending on which loop the browser happened to call first.
 *    One ticker means one ordering, every frame. It is also the loop the
 *    shared pointer store (src/lib/pointer.ts) runs on, so the pointer, the
 *    scroll and every tween now advance together.
 *
 * 2. **ScrollTrigger is told when Lenis scrolls.** Lenis moves the page from
 *    inside its own rAF step rather than in response to a wheel event, so by
 *    the time the browser fires `scroll`, ScrollTrigger is reading a position
 *    that is already a frame old — which shows up as scroll-linked animation
 *    visibly trailing the content it is pinned to. `lenis.on('scroll',
 *    ScrollTrigger.update)` closes that gap.
 *
 * Note what is deliberately NOT here: `gsap.ticker.lagSmoothing(0)`. It is in
 * most Lenis + GSAP recipes, and it is wrong for this page. Lag smoothing is
 * what stops a timeline leaping forward by the whole duration of a stall —
 * a slow lazy chunk, a tab in the background — and the hero's opening, the
 * characters' float and the section reveals all look broken when they do.
 * Lenis is perfectly happy with a clamped delta; it just eases slightly
 * slower for one frame after a stall, which nobody can see.
 */
const SmoothScroll = () => {
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    /* No Lenis under reduced motion. ScrollTrigger keeps working — it falls
       back to the browser's own `scroll` event, which is exactly right when
       the scroll is the browser's own. */
    if (reduced) return undefined;

    const lenis = new Lenis({
      duration: 1.1,
      easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.6,
    });

    window.__lenis = lenis;

    /* Boot order matters here, and it runs the wrong way round. The hero's
       opening locks the page from a LAYOUT effect, and this is a passive
       effect — so by spec this runs second, and `lockScroll()` found
       `window.__lenis` undefined and had nothing to stop. The native guards
       it installs (wheel/touchmove/keys) are cancelled on the events Lenis
       handles itself, so the page stayed smooth-scrollable with the mouse
       wheel for the whole opening even though the lock was "held".

       Asking the lock whether it is held, right here, closes that window
       without either module having to know when the other mounts. */
    if (isScrollLocked()) lenis.stop();

    lenis.on('scroll', ScrollTrigger.update);

    /* GSAP hands the ticker a time in seconds; Lenis wants milliseconds. */
    const raf = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(raf);

    return () => {
      gsap.ticker.remove(raf);
      lenis.off('scroll', ScrollTrigger.update);
      lenis.destroy();
      delete window.__lenis;
    };
  }, []);

  return null;
};

export default SmoothScroll;
