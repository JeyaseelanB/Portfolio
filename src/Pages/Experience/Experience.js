import React from 'react';
import { motion } from 'framer-motion';
import ExperienceCard from '../../Components/ExperienceCard/ExperienceCard';
import RevealText from '../../Components/RevealText/RevealText';
import './Experience.scss';

const experiences = [
  {
    num: 1,
    company: 'OASYS Cybernetics Pvt. Ltd.',
    role: 'Software Engineer',
    duration: 'Nov 2025 – Present',
    location: 'Chennai, India',
    points: [
      'Developed responsive web applications using React.js, Next.js, TypeScript, and SCSS.',
      'Built reusable UI components with React Hooks for scalable module architecture.',
      'Integrated REST APIs with Axios and handled dynamic data rendering.',
      'Implemented JWT authentication and RBAC for secure access control.',
      'Optimized UI performance by reducing unnecessary re-renders.',
    ],
  },
  {
    num: 2,
    company: 'SVJ Technologies',
    role: 'React JS Developer',
    duration: 'Mar 2024 – Oct 2025',
    location: 'Tenkasi, India',
    points: [
      'Developed responsive web applications using React.js, Next.js, JavaScript, and TypeScript.',
      'Used Redux Toolkit for state management.',
      'Integrated REST APIs using Axios and Fetch API.',
      'Implemented JWT authentication and RBAC.',
      'Built dashboards with search and filtering.',
    ],
  },
];

const Experience = () => {
  return (
    <section id="experience" className="experience section" data-theme-section="dark">
      <div className="container">
        <motion.div
          className="experience__header section-divider"
          initial={{ opacity: 0, x: -20 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
        >
          <span className="section-label">Experience</span>
          <RevealText as="h2" className="section-title" text="Where I've Worked" />
        </motion.div>

        <div className="experience__grid">
          {experiences.map((exp, i) => (
            <motion.div
              key={exp.num}
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: i * 0.1, ease: [0.4, 0, 0.2, 1] }}
            >
              <ExperienceCard {...exp} />
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Experience;
