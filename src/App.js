import React, { Suspense, lazy } from 'react';
import { motion } from 'framer-motion';
import './styles/main.scss';
import Header from './Components/Header/Header';
import Hero from './Pages/Hero/Hero';
import ScrollProgress from './Components/ScrollProgress/ScrollProgress';
import ScrollToTop from './Components/ScrollToTop/ScrollToTop';
import SmoothScroll from './Components/SmoothScroll/SmoothScroll';
import ProgressiveBlur from './Components/ProgressiveBlur/ProgressiveBlur';
import StackSection from './Components/StackSection/StackSection';
import SectionFallback from './Components/SectionFallback/SectionFallback';

const About = lazy(() => import('./Pages/About/About'));
const Skills = lazy(() => import('./Pages/Skills/Skills'));
const Experience = lazy(() => import('./Pages/Experience/Experience'));
const Projects = lazy(() => import('./Pages/Projects/Projects'));
const Contact = lazy(() => import('./Pages/Contact/Contact'));
const Footer = lazy(() => import('./Components/Footer/Footer'));

/**
 * Each section gets its own Suspense boundary with a height placeholder, so a
 * slow chunk never collapses the page under the reader's scroll position.
 */
const LazySection = ({ children }) => (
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
      <div className="app__noise" aria-hidden="true" />
      <ScrollProgress />
      <ProgressiveBlur />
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
