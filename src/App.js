import React, { Suspense, lazy } from 'react';
import './styles/main.scss';
import Header from './Components/Header/Header';
import Hero from './Pages/Hero/Hero';
import ScrollProgress from './Components/ScrollProgress/ScrollProgress';
import ScrollToTop from './Components/ScrollToTop/ScrollToTop';

const About = lazy(() => import('./Pages/About/About'));
const Skills = lazy(() => import('./Pages/Skills/Skills'));
const Experience = lazy(() => import('./Pages/Experience/Experience'));
const Projects = lazy(() => import('./Pages/Projects/Projects'));
const Contact = lazy(() => import('./Pages/Contact/Contact'));
const Footer = lazy(() => import('./Components/Footer/Footer'));

function App() {
  return (
    <div className="app">
      <div className="app__aurora" aria-hidden="true">
        <span className="app__aurora-blob app__aurora-blob--a" />
        <span className="app__aurora-blob app__aurora-blob--b" />
        <span className="app__aurora-blob app__aurora-blob--c" />
      </div>
      <div className="app__noise" aria-hidden="true" />
      <ScrollProgress />
      <Header />
      <main>
        <Hero />
        <Suspense fallback={null}>
          <About />
          <Skills />
          <Experience />
          <Projects />
          <Contact />
        </Suspense>
      </main>
      <Suspense fallback={null}>
        <Footer />
      </Suspense>
      <ScrollToTop />
    </div>
  );
}

export default App;
