/* Author: Jeyaseelan B */
'use client';

import { Suspense, lazy, type ReactNode } from 'react';
import Hero from '../sections/Hero/Hero';
import PageChrome from './PageChrome/PageChrome';
import StackSection from './StackSection/StackSection';
import SectionFallback from './SectionFallback/SectionFallback';
import { useRestoreWorkScroll } from '../lib/workReturn';
import { useHashLanding } from '../lib/hashLanding';
import ScrollReveal from './animations/ScrollReveal';

const About = lazy(() => import('../sections/About/About'));
const Skills = lazy(() => import('../sections/Skills/Skills'));
const Work = lazy(() => import('../sections/Work/Work'));
const Experience = lazy(() => import('../sections/Experience/Experience'));
const Contact = lazy(() => import('../sections/Contact/Contact'));

/**
 * Each section gets its own Suspense boundary with a height placeholder, so a
 * slow chunk never collapses the page under the reader's scroll position.
 */
const LazySection = ({ children }: { children: ReactNode }) => (
  <StackSection>
    <Suspense fallback={<SectionFallback />}>{children}</Suspense>
  </StackSection>
);

/**
 * The home page.
 *
 * Section order follows NAV_LINKS in src/data/portfolio, and the two are kept
 * in step deliberately: the header's scroll-spy walks that list, and the
 * footer renders it as the site map. Skills sits directly after About because
 * the two answer the same question — who this is and what he works with — so
 * reading them together is one thought rather than two separated by the whole
 * Work section.
 *
 * The chrome (Lenis, the reveal observer, header, footer, the two scroll
 * affordances) is in PageChrome, which the case-study route renders too.
 */
function App() {
  /* Returning from a case study lands the reader ~1900px above the project
     they left, because the Work section is a lazy chunk whose placeholder is
     a fraction of its real height — so the router's restore is clamped to a
     document that has not finished existing yet. This corrects it against the
     showcase element. It has to be here rather than inside the Work section:
     that section is the very chunk that arrives too late. See
     src/lib/workReturn.ts. */
  useRestoreWorkScroll();

  /* And the other way round: arriving on `/#skills` from outside. A native
     anchor jump happens while the sections are still lazy placeholders with
     no ids on them, so the browser finds nothing to jump to and the reader
     lands on the hero. This lands them where they asked.

     Ordered AFTER the restore above on purpose — effects run in hook order,
     so by the time this one runs the restore has already claimed the scroll
     if it is going to, and this defers to it. */
  useHashLanding();

  return (
    <PageChrome>
      <Hero />
      {/* The other half of the hero's exit. The hero's own layers part on a
          scrubbed ScrollTrigger (useHeroScrollTransition) and this is what
          they part to reveal — a masked wipe on the same scroller, so the
          handover reads as one continuous movement rather than as one section
          ending and another starting.

          Inside the Suspense boundary, not around it: outside, the reveal
          would animate the height placeholder and then have nothing left to
          do when the real chunk arrived. */}
      <LazySection>
        <ScrollReveal>
          <About />
        </ScrollReveal>
      </LazySection>
      <LazySection>
        <Skills />
      </LazySection>
      <LazySection>
        <Work />
      </LazySection>
      <LazySection>
        <Experience />
      </LazySection>
      <LazySection>
        <Contact />
      </LazySection>
    </PageChrome>
  );
}

export default App;
