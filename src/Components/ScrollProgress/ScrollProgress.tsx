'use client';

import { useEffect, useRef } from 'react';
import './ScrollProgress.scss';

/**
 * The hairline reading-progress bar across the top of the page.
 *
 * ── why there is no state in here ────────────────────────────────────────
 * This used to hold the percentage in `useState` and set the bar's `width`
 * from it. Both halves of that were wrong on a page driven by Lenis:
 *
 *  1. Lenis emits a scroll position every animation frame, and the value is a
 *     continuously changing float — so `setProgress` committed a new React
 *     render on every single frame of every scroll. React cannot bail out of
 *     those the way it does for an unchanged value, because the value does
 *     change, by a fraction of a percent. A one-pixel decoration was costing a
 *     render of the component tree at 60fps for as long as the visitor was
 *     reading.
 *
 *  2. `width` is a layout property. Animating it asks the browser to lay the
 *     bar out again on each of those frames, where `transform: scaleX` is
 *     handed to the compositor and costs nothing on the main thread.
 *
 * So the element is rendered once and written to directly, off the ticker that
 * is already running. `scaleX` from a left origin draws exactly the same bar.
 *
 * The measurement is cached rather than read per frame for the same reason:
 * `scrollHeight` and `clientHeight` are both forced layout reads, and taking
 * them inside a scroll handler is the textbook layout-thrash. They only change
 * when the document does, which a ResizeObserver on <body> reports.
 */
const ScrollProgress = () => {
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const bar = barRef.current;
    if (!bar) return undefined;

    const root = document.documentElement;
    /* The scrollable distance. Re-read on resize and whenever the document's
       own height changes — which on this page it does repeatedly, as each
       lazy section swaps its placeholder for real content. */
    let scrollable = 1;
    const measure = () => {
      scrollable = Math.max(1, root.scrollHeight - root.clientHeight);
    };

    let painted = -1;
    const paint = () => {
      const ratio = Math.min(1, Math.max(0, root.scrollTop / scrollable));
      /* Rounded to the nearest thousandth before comparing: the bar is at most
         a few thousand pixels wide, so a change below that is not a change to
         anything anyone can see, and skipping it keeps the style write out of
         the frame entirely when the page is still. */
      const next = Math.round(ratio * 1000) / 1000;
      if (next === painted) return;
      painted = next;
      bar.style.transform = `scaleX(${next})`;
    };

    measure();
    paint();

    const onScroll = () => paint();
    const onResize = () => {
      measure();
      paint();
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);

    /* `document.body` rather than the scrolling element: a ResizeObserver on
       <html> does not fire for a change to the height of its own content, and
       the height of this document is decided entirely by that content. */
    const observer = new ResizeObserver(onResize);
    observer.observe(document.body);

    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      observer.disconnect();
    };
  }, []);

  return (
    <div className="scroll-progress" aria-hidden="true">
      <div className="scroll-progress__bar" ref={barRef} />
    </div>
  );
};

export default ScrollProgress;
