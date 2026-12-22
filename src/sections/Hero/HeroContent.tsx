/* Author: Jeyaseelan B */
'use client';

import { motion } from 'framer-motion';
import ActionButton from './ActionButton';
import GooFilter from './GooFilter';
import { EASE_POWER3_OUT } from '../../lib/scrollMotion';

const stagger = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.1, delayChildren: 0.15 } },
};

const item = {
  hidden: { opacity: 0, y: 26 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.7, ease: EASE_POWER3_OUT } },
};

type HeroContentProps = {
  onExplore: () => void;
  onContact: () => void;
};

/** Left-column copy: eyebrow, oversized name, title line, tagline and the two CTAs. */
const HeroContent = ({ onExplore, onContact }: HeroContentProps) => (
  <motion.div className="hero__copy" variants={stagger} initial="hidden" animate="visible">
    <motion.span className="hero__eyebrow" variants={item}>
      <span>Frontend Developer</span>
      <span>Software Engineer</span>
    </motion.span>

    <motion.h1 className="hero__name" variants={item}>
      Jeyaseelan B
    </motion.h1>

    <motion.p className="hero__role" variants={item}>
      React.js Developer{' '}
      <span className="hero__role-slash" aria-hidden="true">
        /
      </span>{' '}
      Next.js Developer
    </motion.p>

    <motion.p className="hero__tagline" variants={item}>
      Building scalable, responsive and high-performance web applications with modern frontend
      technologies.
    </motion.p>

    <motion.div className="hero__actions" variants={item}>
      <GooFilter />
      <ActionButton href="#projects" variant="primary" onClick={onExplore}>
        Explore My Work
      </ActionButton>
      <ActionButton href="#contact" variant="outline" onClick={onContact}>
        Get In Touch
      </ActionButton>
    </motion.div>
  </motion.div>
);

export default HeroContent;
