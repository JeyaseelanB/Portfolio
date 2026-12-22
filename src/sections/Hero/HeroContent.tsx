/* Author: Jeyaseelan B */
'use client';

import { motion } from 'framer-motion';
import ActionButton from './ActionButton';
import GooFilter from './GooFilter';
import HeroSocials from './HeroSocials';
import { EASE_POWER3_OUT } from '../../lib/scrollMotion';

const NAME = 'Jeyaseelan B';

const stagger = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.1, delayChildren: 0.15 } },
};

const item = {
  hidden: { opacity: 0, y: 26 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.7, ease: EASE_POWER3_OUT } },
};

/** Left-to-right wipe, for the short rules of type that read as one stroke. */
const wipe = {
  hidden: { opacity: 0, clipPath: 'inset(0 100% 0 0)' },
  visible: {
    opacity: 1,
    clipPath: 'inset(0 0% 0 0)',
    transition: { duration: 0.9, ease: EASE_POWER3_OUT },
  },
};

/* The name is orchestration only — no opacity of its own, or every letter
   would fade twice. Variants reach the letters through the plain mask span
   in between: propagation rides React context, not the DOM tree. */
const nameGroup = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.035, delayChildren: 0.05 } },
};

/* transformPerspective, rather than a `perspective` on the row above: that
   would put one vanishing point at the centre of the whole copy column, and
   the letters out at the left edge would tip towards it on a visible slant.
   This gives each letter its own, centred on itself. */
const nameChar = {
  hidden: { opacity: 0, y: '115%', rotateX: -78, transformPerspective: 800 },
  visible: {
    opacity: 1,
    y: '0%',
    rotateX: 0,
    transformPerspective: 800,
    transition: { duration: 0.85, ease: EASE_POWER3_OUT },
  },
};

type HeroContentProps = {
  onExplore: () => void;
  onContact: () => void;
};

/** Left-column copy: eyebrow, oversized name, title line, tagline and the two CTAs. */
const HeroContent = ({ onExplore, onContact }: HeroContentProps) => (
  <motion.div className="hero__copy" variants={stagger} initial="hidden" animate="visible">
    <motion.span className="hero__eyebrow" variants={wipe}>
      <span>Frontend Developer</span>
      <span>Software Engineer</span>
    </motion.span>

    {/* letters are split for the reveal, so the real string lives on the
        heading itself — a screen reader gets "Jeyaseelan B", not a dozen
        single-character nodes read out one at a time. Each word keeps its own
        inline-block box: letters are inline-blocks too, and without the word
        wrapper a narrow viewport would happily break the line mid-name. */}
    <motion.h1 className="hero__name" variants={nameGroup} aria-label={NAME}>
      <span className="hero__name-mask" aria-hidden="true">
        {NAME.split(' ').map((word) => (
          <span className="hero__name-word" key={word}>
            {word.split('').map((char, index) => (
              <motion.span
                className="hero__name-char"
                key={`${word}-${char}-${index}`}
                variants={nameChar}
              >
                {char}
              </motion.span>
            ))}
          </span>
        ))}
      </span>
    </motion.h1>

    {/* each role is its own nowrap box, so a narrow column breaks the line
        between the two titles instead of through one of them — the phone
        layout was reading "React.js Developer / Next.js" above a stranded
        "Developer" */}
    <motion.p className="hero__role" variants={wipe}>
      <span className="hero__role-part">React.js Developer</span>
      <span className="hero__role-slash" aria-hidden="true">
        /
      </span>
      <span className="hero__role-part">Next.js Developer</span>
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

    <HeroSocials />
  </motion.div>
);

export default HeroContent;
