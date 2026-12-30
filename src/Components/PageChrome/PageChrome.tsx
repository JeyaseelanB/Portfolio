/* Author: Jeyaseelan B */
'use client';

import { useEffect, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import Header from '../Header/Header';
import Footer from '../Footer/Footer';
import ScrollProgress from '../ScrollProgress/ScrollProgress';
import ScrollToTop from '../ScrollToTop/ScrollToTop';
import SmoothScroll from '../SmoothScroll/SmoothScroll';
import CustomCursor from '../animations/CustomCursor';
import { initReveal } from '../../lib/reveal';

/**
 * Everything that wraps a route: the Lenis scroll lifecycle, the reveal
 * observer, the header, the footer and the two scroll affordances.
 *
 * The reveal observer is the part that actually bites: `initReveal()` is what
 * sets the `data-rv` flag on <html>, and every `[data-reveal]` element on the
 * page is hidden by the stylesheet until the observer it arms reaches them. A
 * route that renders reveal markup without calling it shows a blank page with
 * correct markup underneath, which looks like a CSS bug and is not one.
 *
 * The hero deliberately uses none of that — its entrance is one GSAP timeline
 * (see src/sections/Hero/useOpeningAnimation.ts). A `[data-reveal]` element
 * above the fold is revealed by the observer on its very first callback, which
 * would have the stylesheet and the timeline animating the same nodes against
 * each other.
 */
const PageChrome = ({ children }: { children: ReactNode }) => {
  /* Has to run from an effect rather than at module scope: the attribute it
     sets on <html> is what hides every `[data-reveal]` element until the
     observer reaches it, so it must not exist until the observer that clears
     it does. */
  useEffect(() => initReveal(), []);

  /* The home page opens with a GSAP timeline that owns the whole first
     screen — a centred name that separates, a portrait that wipes in, then
     the chrome. Fading the entire app in over the top of that put a second,
     slower clock on the same pixels: the timeline would start its 0.7s
     reveal while this fade was still only halfway up, so the name arrived
     grey and finished arriving after it had already stopped moving. The
     case-study routes have no such timeline and keep the fade as their
     page transition.

     The fade was a framer-motion `motion.div` — a whole animation library
     mounted on every route for one opacity tween with no state, no gesture and
     nothing to interrupt it. It is a CSS keyframe now: `app--enter` is simply
     absent on the home route, which is exactly what framer's `initial={false}`
     meant. Same 0.6s, same ease-out curve (framer's `easeOut` and CSS
     `ease-out` are both cubic-bezier(0, 0, 0.58, 1)). */
  const pathname = usePathname();
  const ownsItsOwnEntrance = pathname === '/';

  return (
    <div className={`app${ownsItsOwnEntrance ? '' : ' app--enter'}`}>
      {/* Eight repeated controls sit ahead of the content on every route; this
          is the bypass. Off-screen until focused — see `.skip-link` in
          main.scss. */}
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <SmoothScroll />
      {/* The page's one pointer. It renders nothing on a touch device or
          under reduced motion, and it is mounted here rather than inside a
          section because a cursor that only exists over part of the page is
          worse than none — the Work section's project previews declare
          `data-cursor="project"` and this is what answers them. */}
      <CustomCursor />
      <ScrollProgress />
      <Header />
      <main id="main" tabIndex={-1} className="app__main">
        {children}
      </main>
      <Footer />
      <ScrollToTop />
    </div>
  );
};

export default PageChrome;
