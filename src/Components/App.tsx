'use client';

import { Suspense, lazy, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import Header from './Header/Header';
import Hero from '../sections/Hero/Hero';
import ScrollProgress from './ScrollProgress/ScrollProgress';
import ScrollToTop from './ScrollToTop/ScrollToTop';
import SmoothScroll from './SmoothScroll/SmoothScroll';
import ProgressiveBlur from './ProgressiveBlur/ProgressiveBlur';
import CursorTrail from './CursorTrail/CursorTrail';
import SparkleField from './SparkleField/SparkleField';
import StackSection from './StackSection/StackSection';
import SectionFallback from './SectionFallback/SectionFallback';

const About = lazy(() => import('../sections/About/About'));
const Skills = lazy(() => import('../sections/Skills/Skills'));
const Experience = lazy(() => import('../sections/Experience/Experience'));
const Projects = lazy(() => import('../sections/Projects/Projects'));
const Contact = lazy(() => import('../sections/Contact/Contact'));
const Footer = lazy(() => import('./Footer/Footer'));

/**
 * Each section gets its own Suspense boundary with a height placeholder, so a
 * slow chunk never collapses the page under the reader's scroll position.
 */
const LazySection = ({ children }: { children: ReactNode }) => (
  <StackSection>
    <Suspense fallback={<SectionFallback />}>{children}</Suspense>
  </StackSection>
);

function App() {
  return (
    <motion.div
      className="app"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.6, ease: 'easeOut' }}
    >
      <SmoothScroll />
      <div className="app__aurora" aria-hidden="true">
        <span className="app__aurora-blob app__aurora-blob--1" />
        <span className="app__aurora-blob app__aurora-blob--2" />
        <span className="app__aurora-blob app__aurora-blob--3" />
      </div>
      <SparkleField />
      <div className="app__noise" aria-hidden="true" />
      <ScrollProgress />
      <ProgressiveBlur />
      <CursorTrail />
      <Header />
      <main className="app__main">
        <Hero />
        <LazySection>
          <About />
        </LazySection>
        <LazySection>
          <Skills />
        </LazySection>
        <LazySection>
          <Experience />
        </LazySection>
        <LazySection>
          <Projects />
        </LazySection>
        <LazySection>
          <Contact />
        </LazySection>
      </main>
      <Suspense fallback={null}>
        <Footer />
      </Suspense>
      <ScrollToTop />
    </motion.div>
  );
}

export default App;
