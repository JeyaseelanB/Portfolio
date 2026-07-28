import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { FaGithub, FaLinkedin, FaWhatsapp, FaArrowDown, FaArrowRight } from 'react-icons/fa';
import profileImg from '../../Images/Media__3_-removebg-preview.png';
import './Hero.scss';

const roles = [
  'Frontend Developer',
  'React.js Developer',
  'Next.js Developer',
  'UI Engineer',
];

const codeSymbols = [
  { text: '<div />', x: '8%', y: '15%', delay: 0 },
  { text: 'const', x: '78%', y: '12%', delay: 0.5 },
  { text: '{ }', x: '88%', y: '35%', delay: 1 },
  { text: '=>', x: '5%', y: '62%', delay: 1.5 },
  { text: 'async', x: '82%', y: '72%', delay: 0.8 },
  { text: 'useState()', x: '10%', y: '82%', delay: 1.2 },
  { text: '<React />', x: '72%', y: '88%', delay: 0.3 },
  { text: '[ ]', x: '22%', y: '10%', delay: 0.7 },
  { text: '.map()', x: '60%', y: '5%', delay: 1.4 },
  { text: 'import', x: '3%', y: '40%', delay: 0.2 },
  { text: 'export', x: '85%', y: '55%', delay: 1.7 },
  { text: '&&', x: '45%', y: '92%', delay: 0.9 },
];

const Hero = () => {
  const [roleIndex, setRoleIndex] = useState(0);
  const [displayed, setDisplayed] = useState('');
  const [typing, setTyping] = useState(true);

  useEffect(() => {
    const current = roles[roleIndex];

    if (typing) {
      if (displayed.length < current.length) {
        const t = setTimeout(() => {
          setDisplayed(current.slice(0, displayed.length + 1));
        }, 70);
        return () => clearTimeout(t);
      } else {
        const t = setTimeout(() => setTyping(false), 1800);
        return () => clearTimeout(t);
      }
    } else {
      if (displayed.length > 0) {
        const t = setTimeout(() => {
          setDisplayed(displayed.slice(0, -1));
        }, 40);
        return () => clearTimeout(t);
      } else {
        setRoleIndex((i) => (i + 1) % roles.length);
        setTyping(true);
      }
    }
  }, [displayed, typing, roleIndex]);

  const containerVariants = {
    hidden: {},
    visible: { transition: { staggerChildren: 0.12 } },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 28 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.4, 0, 0.2, 1] } },
  };

  return (
    <section id="home" className="hero">
      <div className="hero__bg-grid" aria-hidden="true" />

      <div className="hero__symbols" aria-hidden="true">
        {codeSymbols.map((sym, i) => (
          <span
            key={i}
            className="hero__symbol"
            style={{
              left: sym.x,
              top: sym.y,
              animationDelay: `${sym.delay}s`,
            }}
          >
            {sym.text}
          </span>
        ))}
      </div>

      <div className="hero__container">
        <div className="hero__grid">
          <motion.div
            className="hero__content"
            variants={containerVariants}
            initial="hidden"
            animate="visible"
          >
            <motion.span className="hero__greeting" variants={itemVariants}>
              Hello World, I'm
            </motion.span>

            <motion.h1 className="hero__name" variants={itemVariants}>
              Jeyaseelan B
            </motion.h1>

            <motion.h2 className="hero__role" variants={itemVariants}>
              <span className="hero__role-text">{displayed}</span>
              <span className="hero__cursor" aria-hidden="true" />
            </motion.h2>

            <motion.p className="hero__bio" variants={itemVariants}>
              Frontend Developer with over 2 years of experience building responsive,
              user-friendly web applications with React.js and Next.js. I focus on clean
              code, reusable components, and pixel-perfect UI backed by TypeScript,
              SCSS, and Tailwind CSS.
            </motion.p>

            <motion.div className="hero__cta" variants={itemVariants}>
              <a href="#projects" className="btn btn--primary">
                View Projects
              </a>
              <a href="#contact" className="btn btn--outline">
                Contact Me
              </a>
            </motion.div>

            <motion.div className="hero__socials" variants={itemVariants}>
              <a
                href="https://github.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="hero__social-link"
                aria-label="GitHub"
              >
                <FaGithub />
              </a>
              <a
                href="https://www.linkedin.com/in/jeyaseelan-b-jm112002"
                target="_blank"
                rel="noopener noreferrer"
                className="hero__social-link"
                aria-label="LinkedIn"
              >
                <FaLinkedin />
              </a>
              <a
                href="https://wa.me/916382100596"
                target="_blank"
                rel="noopener noreferrer"
                className="hero__social-link"
                aria-label="WhatsApp"
              >
                <FaWhatsapp />
              </a>
            </motion.div>
          </motion.div>

          <motion.div
            className="hero__portrait"
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.9, ease: [0.4, 0, 0.2, 1], delay: 0.2 }}
          >
            <div className="hero__portrait-ring" aria-hidden="true" />
            <div className="hero__portrait-circle" aria-hidden="true" />
            <div className="hero__portrait-glow" aria-hidden="true" />
            <span className="hero__portrait-orb hero__portrait-orb--1" aria-hidden="true" />
            <span className="hero__portrait-orb hero__portrait-orb--2" aria-hidden="true" />
            <span className="hero__portrait-orb hero__portrait-orb--3" aria-hidden="true" />
            <img
              src={profileImg}
              alt="Jeyaseelan B"
              className="hero__portrait-img"
              decoding="async"
              fetchpriority="high"
            />

            <a href="#contact" className="hero__hire" aria-label="Hire me now">
              <span className="hero__hire-text">HIRE ME NOW</span>
              <FaArrowRight className="hero__hire-icon" aria-hidden="true" />
            </a>

            <div className="hero__available">
              <span className="hero__available-dot" aria-hidden="true" />
              Available for work
            </div>
          </motion.div>
        </div>
      </div>

      <motion.a
        href="#about"
        className="hero__scroll-cta"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.8 }}
        aria-label="Scroll to about"
        onClick={(e) => {
          e.preventDefault();
          const el = document.getElementById('about');
          if (!el) return;
          const HEADER_OFFSET = 80;
          const top = el.offsetTop - HEADER_OFFSET;
          window.history.replaceState(null, '', '#about');
          window.scrollTo({ top, behavior: 'smooth' });
        }}
      >
        <FaArrowDown />
      </motion.a>
    </section>
  );
};

export default Hero;
