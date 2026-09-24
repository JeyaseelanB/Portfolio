import React from 'react';
import { motion } from 'framer-motion';
import {
  SiJavascript,
  SiTypescript,
  SiHtml5,
  SiCss3,
  SiReact,
  SiNextdotjs,
  SiTailwindcss,
  SiBootstrap,
  SiStyledcomponents,
  SiSass,
  SiGit,
  SiGithub,
  SiVercel,
  SiFigma,
  SiWebpack,
  SiVite,
  SiMui,
} from 'react-icons/si';
import { FaCode, FaTools, FaPaintBrush, FaLayerGroup } from 'react-icons/fa';
import RevealText from '../../Components/RevealText/RevealText';
import './Skills.scss';

const skillCategories = [
  {
    id: 'frontend',
    label: 'Frontend',
    Icon: FaCode,
    skills: [
      { name: 'JavaScript ES6+', Icon: SiJavascript, color: '#F7DF1E' },
      { name: 'TypeScript', Icon: SiTypescript, color: '#3178C6' },
      { name: 'HTML5', Icon: SiHtml5, color: '#E34F26' },
      { name: 'CSS3', Icon: SiCss3, color: '#1572B6' },
      { name: 'SCSS / Sass', Icon: SiSass, color: '#CC6699' },
      { name: 'Responsive Design', Icon: FaCode, color: '#64ffda' },
    ],
  },
  {
    id: 'frameworks',
    label: 'Frameworks & Libraries',
    Icon: FaLayerGroup,
    skills: [
      { name: 'React.js', Icon: SiReact, color: '#61DAFB' },
      { name: 'Next.js', Icon: SiNextdotjs, color: '#ffffff' },
      { name: 'Tailwind CSS', Icon: SiTailwindcss, color: '#38BDF8' },
      { name: 'Bootstrap', Icon: SiBootstrap, color: '#7952B3' },
      { name: 'Styled Components', Icon: SiStyledcomponents, color: '#DB7093' },
      { name: 'Material UI', Icon: SiMui, color: '#0081CB' },
    ],
  },
  {
    id: 'tools',
    label: 'Tools & Workflow',
    Icon: FaTools,
    skills: [
      { name: 'Git', Icon: SiGit, color: '#F05032' },
      { name: 'GitHub', Icon: SiGithub, color: '#ffffff' },
      { name: 'VS Code', Icon: FaCode, color: '#007ACC' },
      { name: 'Vercel', Icon: SiVercel, color: '#ffffff' },
      { name: 'Webpack', Icon: SiWebpack, color: '#8DD6F9' },
      { name: 'Vite', Icon: SiVite, color: '#646CFF' },
    ],
  },
  {
    id: 'design',
    label: 'Design',
    Icon: FaPaintBrush,
    skills: [
      { name: 'Figma', Icon: SiFigma, color: '#F24E1E' },
      { name: 'API Integration', Icon: FaCode, color: '#64ffda' },
      { name: 'REST API', Icon: FaCode, color: '#a78bfa' },
      { name: 'UI/UX Principles', Icon: FaPaintBrush, color: '#ff6b6b' },
    ],
  },
];

const containerVariants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.06 } },
};

const pillVariants = {
  hidden: { opacity: 0, scale: 0.85, y: 15 },
  visible: { opacity: 1, scale: 1, y: 0, transition: { duration: 0.4, ease: [0.4, 0, 0.2, 1] } },
};

const Skills = () => {
  return (
    <section id="skills" className="skills section">
      <div className="container">
        <motion.div
          className="skills__header section-divider"
          initial={{ opacity: 0, x: -20 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
        >
          <span className="section-label">Skills</span>
          <RevealText as="h2" className="section-title" text="Skills & Tools" />
        </motion.div>

        <div className="skills__grid">
          {skillCategories.map((category, catIdx) => (
            <motion.div
              key={category.id}
              className="skills__category"
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.55, delay: catIdx * 0.1 }}
            >
              <div className="skills__category-header">
                <category.Icon className="skills__category-icon" />
                <h3 className="skills__category-title">{category.label}</h3>
              </div>

              <motion.div
                className="skills__pills"
                variants={containerVariants}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
              >
                {category.skills.map(({ name, Icon: SkillIcon, color }) => (
                  <motion.span
                    key={name}
                    className="skills__pill"
                    variants={pillVariants}
                    whileHover={{ scale: 1.06, y: -2 }}
                  >
                    <SkillIcon style={{ color }} className="skills__pill-icon" />
                    {name}
                  </motion.span>
                ))}
              </motion.div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Skills;
