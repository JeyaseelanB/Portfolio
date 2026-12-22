'use client';

import { motion } from 'framer-motion';
import RevealText from '../../Components/RevealText/RevealText';
import { EASE_POWER3_OUT, headerReveal, useCountUp } from '../../lib/scrollMotion';
import './About.scss';

const stats = [
  { value: 2, suffix: '+', label: 'Years Experience' },
  { value: 10, suffix: '+', label: 'Projects Built' },
  { value: 15, suffix: '+', label: 'Technologies' },
];

const sectionVariants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.1 } },
};

const itemUp = {
  hidden: { opacity: 0, y: 30 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: EASE_POWER3_OUT } },
};

type StatCounterProps = { value: number; suffix: string; label: string };

const StatCounter = ({ value, suffix, label }: StatCounterProps) => {
  const [ref, display, progress] = useCountUp(value, { suffix });
  return (
    <div className="about__stat" ref={ref as unknown as React.Ref<HTMLDivElement>}>
      <span className="about__stat-value">{display}</span>
      <span className="about__stat-label">{label}</span>
      <span className="about__stat-bar">
        <span className="about__stat-bar-fill" style={{ transform: `scaleX(${progress})` }} />
      </span>
    </div>
  );
};

/**
 * About reads as an editorial spread rather than a two-column split: one lead
 * paragraph at a larger size carrying the headline fact, the two supporting
 * paragraphs side by side under it, and the stat row spanning the full
 * measure beneath. The tech-logo grid that used to fill the right half is
 * gone — the same stack is already named in the copy, and the skills section
 * covers it properly — so nothing competes with the text for attention here.
 */
const About = () => {
  return (
    <section id="about" className="about section">
      <div className="container">
        <motion.div className="about__header section-divider" {...headerReveal}>
          <span className="section-label">About</span>
          <RevealText as="h2" className="section-title" text="About Me" />
        </motion.div>

        <motion.div
          className="about__body"
          variants={sectionVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
        >
          <motion.p className="about__lead" variants={itemUp}>
            I&apos;m a Frontend Developer with over
            <strong> 2 years of hands-on experience</strong> building responsive and user-friendly
            web applications. I work primarily with <strong>React.js</strong> and{' '}
            <strong>Next.js</strong>, backed by strong fundamentals in JavaScript, TypeScript, HTML,
            CSS, SCSS, and Tailwind CSS.
          </motion.p>

          <div className="about__columns">
            <motion.p variants={itemUp}>
              In my current role, I focus on API integration, authentication flows, reusable
              component development, state management, routing, performance optimization, and
              responsive UI development — turning complex requirements into clean, maintainable
              interfaces.
            </motion.p>
            <motion.p variants={itemUp}>
              I use <strong>Git</strong> for version control and collaborate closely with backend
              developers and QA teams in an <strong>Agile</strong> environment. I&apos;m always
              exploring new tools and patterns to sharpen my craft and ship better user experiences.
            </motion.p>
          </div>

          <motion.div className="about__stats" variants={itemUp}>
            {stats.map((stat) => (
              <StatCounter key={stat.label} {...stat} />
            ))}
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
};

export default About;
