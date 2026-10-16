import React from 'react';
import { motion } from 'framer-motion';
import { FiExternalLink, FiCode } from 'react-icons/fi';
import photoFrames from '../../Images/Screenshot 2026-09-24 115550.png';
import Petshop from '../../Images/Screenshot 2025-07-15 125037.png';
import Hospital from '../../Images/Screenshot 2025-07-15 125150.png';
import HOA from '../../Images/Screenshot 2025-07-15 130049.png';
import kustamee from '../../Images/kustamee.png';
import xtraConstruction from '../../Images/Screenshot 2026-10-16 100109.png';
import RevealText from '../../Components/RevealText/RevealText';
import './Projects.scss';

const projects = [
  {
    num: '01',
    title: 'PhotoFrames Studio',
    description:
      'Custom photo framing storefront where customers build gallery walls from 2 to 12 photos in a single frame. Includes a hero slider, collage frame builder, category navigation for frames, gifts and offers, plus login and promo-code flows.',
    tech: ['Next.js', 'E-Commerce', 'Custom Framing', 'Responsive Design'],
    image: photoFrames,
    link: 'https://studio-zeta-six-35.vercel.app/',
  },
  {
    num: '02',
    title: 'Pet Shop',
    description:
      'Modern e-commerce platform for pet lovers built with Next.js, featuring intuitive checkout flow, multiple payment options, and dynamic product pages.',
    tech: ['Next.js', 'E-Commerce', 'Dynamic Routing', 'Responsive'],
    image: Petshop,
    link: 'https://petapp-six.vercel.app/',
  },
  {
    num: '03',
    title: 'T-Shirt Customizer (Kustamee)',
    description:
      'Custom t-shirt design platform built with Next.js. Offers product customization, mobile-first design, and fast page transitions for a seamless user experience.',
    tech: ['Next.js', 'Product Customization', 'Mobile-First', 'UI/UX'],
    image: kustamee,
    link: 'https://tshirts-teal.vercel.app/',
  },
  {
    num: '04',
    title: 'Hospital Booking',
    description:
      'Comprehensive hospital web application with appointment booking, secure payment gateway, doctor scheduling, and patient history tracking.',
    tech: ['Next.js', 'Booking System', 'Payments', 'Scheduling'],
    image: Hospital,
    link: 'https://nextproject-gules-nine.vercel.app/',
  },
  {
    num: '05',
    title: 'HOA Management',
    description:
      'Full-featured Homeowners Association management system with amenity booking, service requests, vendor management, and reporting dashboard with API integration.',
    tech: ['React JS', 'API Integration', 'Dashboard', 'REST API'],
    image: HOA,
    link: 'https://poetic-fudge-2973e6.netlify.app/',
  },
  {
    num: '06',
    title: 'XTRA Construction',
    description:
      'Multi-page website for a building and maintenance company, built as a React single-page app with Vite. Covers services, FAQ, blog and contact routes behind a sticky mega-menu header, with a free-consultation enquiry flow and a bold yellow-on-navy brand system.',
    tech: ['React JS', 'Vite', 'Multi-Page Routing', 'Responsive Design'],
    image: xtraConstruction,
    link: 'https://xtraconstruction.netlify.app/',
  },
];

const cardVariants = {
  hidden: { opacity: 0, y: 40 },
  visible: (i) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, delay: i * 0.1, ease: [0.4, 0, 0.2, 1] },
  }),
};

const Projects = () => {
  return (
    <section id="projects" className="projects section">
      <div className="container">
        <motion.div
          className="projects__header section-divider"
          initial={{ opacity: 0, x: -20 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
        >
          <span className="section-label">Portfolio</span>
          <RevealText as="h2" className="section-title" text="What I've worked on" />
        </motion.div>

        <div className="projects__grid">
          {projects.map((project, i) => (
            <motion.div
              key={project.num}
              className="project-card"
              custom={i}
              variants={cardVariants}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              whileHover={{ y: -6 }}
            >
              <div className="project-card__image-wrap">
                <span className="project-card__num-float">{project.num}</span>
                <img
                  src={project.image}
                  alt={project.title}
                  className="project-card__image"
                  loading="lazy"
                  decoding="async"
                  width="600"
                  height="400"
                />
              </div>

              <div className="project-card__body">
                <div className="project-card__top">
                  <span className="project-card__eyebrow">{project.tech[0]}</span>
                  <div className="project-card__icons">
                    <FiCode className="project-card__icon" />
                    <a
                      href={project.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="project-card__icon project-card__icon--link"
                      aria-label={`Visit ${project.title}`}
                    >
                      <FiExternalLink />
                    </a>
                  </div>
                </div>

                <h3 className="project-card__title">{project.title}</h3>
                <p className="project-card__description">{project.description}</p>

                <div className="project-card__tech">
                  {project.tech.map((t) => (
                    <span key={t} className="project-card__badge">
                      {t}
                    </span>
                  ))}
                </div>

                <a
                  href={project.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="project-card__link"
                >
                  View Project <FiExternalLink />
                </a>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Projects;
