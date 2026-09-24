import React from 'react';
import { motion } from 'framer-motion';
import { scrollToSection } from '../../lib/scroll';
import { FaGithub, FaLinkedin, FaWhatsapp, FaArrowRight } from 'react-icons/fa';
import {
  SiReact,
  SiNextdotjs,
  SiTypescript,
  SiJavascript,
  SiTailwindcss,
  SiHtml5,
  SiCss3,
  SiSass,
  SiGit,
  SiGithub,
  SiVercel,
  SiFigma,
  SiBootstrap,
  SiStyledcomponents,
  SiWebpack,
  SiVite,
} from 'react-icons/si';
import RevealText from '../../Components/RevealText/RevealText';
import './About.scss';

const techIcons = [
  { Icon: SiJavascript, color: '#F7DF1E', label: 'JavaScript' },
  { Icon: SiTypescript, color: '#3178C6', label: 'TypeScript' },
  { Icon: SiReact, color: '#61DAFB', label: 'React' },
  { Icon: SiNextdotjs, color: '#fff', label: 'Next.js' },
  { Icon: SiHtml5, color: '#E34F26', label: 'HTML5' },
  { Icon: SiCss3, color: '#1572B6', label: 'CSS3' },
  { Icon: SiTailwindcss, color: '#38BDF8', label: 'Tailwind' },
  { Icon: SiSass, color: '#CC6699', label: 'SCSS' },
  { Icon: SiBootstrap, color: '#7952B3', label: 'Bootstrap' },
  { Icon: SiStyledcomponents, color: '#DB7093', label: 'Styled Comp.' },
  { Icon: SiGit, color: '#F05032', label: 'Git' },
  { Icon: SiGithub, color: '#fff', label: 'GitHub' },
  { Icon: SiVercel, color: '#fff', label: 'Vercel' },
  { Icon: SiFigma, color: '#F24E1E', label: 'Figma' },
  { Icon: SiWebpack, color: '#8DD6F9', label: 'Webpack' },
  { Icon: SiVite, color: '#646CFF', label: 'Vite' },
];

const stats = [
  { value: '2+', label: 'Years Experience' },
  { value: '10+', label: 'Projects Built' },
  { value: '15+', label: 'Technologies' },
];

const sectionVariants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.1 } },
};

const itemUp = {
  hidden: { opacity: 0, y: 30 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.4, 0, 0.2, 1] } },
};

const About = () => {
  return (
    <section id="about" className="about section">
      <div className="container">
        <motion.div
          className="about__intro"
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        >
          <span className="about__intro-eyebrow">Jeyaseelan B</span>
          <RevealText
            as="h1"
            className="about__intro-h"
            text={'Frontend development\nwith\nReact & Next.js'}
          />
          <p className="about__intro-p">
            Modern, responsive web applications built with clean code, reusable
            components and pixel-perfect UI.
          </p>

          <div className="about__intro-actions">
            <a
              href="#projects"
              className="btn btn--primary"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('projects');
              }}
            >
              View Projects <FaArrowRight aria-hidden="true" />
            </a>
            <a
              href="#contact"
              className="btn btn--outline"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('contact');
              }}
            >
              Hire Me Now
            </a>

            <div className="about__socials">
              <a
                href="https://github.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="about__social-link"
                aria-label="GitHub"
              >
                <FaGithub />
              </a>
              <a
                href="https://www.linkedin.com/in/jeyaseelan-b-jm112002"
                target="_blank"
                rel="noopener noreferrer"
                className="about__social-link"
                aria-label="LinkedIn"
              >
                <FaLinkedin />
              </a>
              <a
                href="https://wa.me/916382100596"
                target="_blank"
                rel="noopener noreferrer"
                className="about__social-link"
                aria-label="WhatsApp"
              >
                <FaWhatsapp />
              </a>
            </div>
          </div>
        </motion.div>

        <motion.div
          className="about__header section-divider"
          initial={{ opacity: 0, x: -20 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
        >
          <span className="section-label">About</span>
          <RevealText as="h2" className="section-title" text="About Me" />
        </motion.div>

        <div className="about__body">
          <motion.div
            className="about__text"
            variants={sectionVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
          >
            <motion.p variants={itemUp}>
              I'm a Frontend Developer with over
              <strong> 2 years of hands-on experience</strong> building responsive and
              user-friendly web applications. I work primarily with <strong>React.js</strong>
              and <strong>Next.js</strong>, backed by strong fundamentals in JavaScript,
              TypeScript, HTML, CSS, SCSS, and Tailwind CSS.
            </motion.p>
            <motion.p variants={itemUp}>
              In my current role, I focus on API integration, authentication flows,
              reusable component development, state management, routing, performance
              optimization, and responsive UI development — turning complex requirements
              into clean, maintainable interfaces.
            </motion.p>
            <motion.p variants={itemUp}>
              I use <strong>Git</strong> for version control and collaborate closely with
              backend developers and QA teams in an <strong>Agile</strong> environment.
              I'm always exploring new tools and patterns to sharpen my craft and ship
              better user experiences.
            </motion.p>

            <motion.div className="about__stats" variants={itemUp}>
              {stats.map(({ value, label }) => (
                <div key={label} className="about__stat">
                  <span className="about__stat-value">{value}</span>
                  <span className="about__stat-label">{label}</span>
                </div>
              ))}
            </motion.div>
          </motion.div>

          <motion.div
            className="about__icons"
            initial={{ opacity: 0, x: 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7, delay: 0.2 }}
          >
            <div className="about__icon-grid">
              {techIcons.map(({ Icon, color, label }, i) => (
                <motion.div
                  key={label}
                  className="about__icon-item"
                  initial={{ opacity: 0, scale: 0.7 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.4, delay: i * 0.04 }}
                  whileHover={{ scale: 1.15, y: -4 }}
                  title={label}
                >
                  <Icon style={{ color }} />
                  <span>{label}</span>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default About;
