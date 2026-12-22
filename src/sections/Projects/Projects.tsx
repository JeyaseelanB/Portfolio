'use client';

import { useRef } from 'react';
import Image, { type StaticImageData } from 'next/image';
import {
  motion,
  useScroll,
  useTransform,
  useMotionTemplate,
  type MotionValue,
} from 'framer-motion';
import { FiExternalLink, FiCode } from 'react-icons/fi';
import photoFrames from '../../Images/Screenshot 2026-09-24 115550.png';
import Petshop from '../../Images/Screenshot 2025-07-15 125037.png';
import Hospital from '../../Images/Screenshot 2025-07-15 125150.png';
import HOA from '../../Images/Screenshot 2025-07-15 130049.png';
import kustamee from '../../Images/kustamee.png';
import xtraConstruction from '../../Images/Screenshot 2026-10-16 100109.png';
import RevealText from '../../Components/RevealText/RevealText';
import {
  EASE_POWER3_OUT,
  headerReveal,
  revealViewport,
  useIsDesktop,
  usePrefersReducedMotion,
} from '../../lib/scrollMotion';
import './Projects.scss';

type Project = {
  num: string;
  title: string;
  description: string;
  tech: string[];
  image: StaticImageData;
  link: string;
};

const projects: Project[] = [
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
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, delay: i * 0.1, ease: EASE_POWER3_OUT },
  }),
};

const ProjectCardBody = ({ project }: { project: Project }) => (
  <>
    <div className="project-card__image-wrap">
      <span className="project-card__num-float">{project.num}</span>
      <Image
        src={project.image}
        alt={project.title}
        className="project-card__image"
        fill
        sizes="(max-width: 900px) 100vw, 600px"
        decoding="async"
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
  </>
);

const CARD_SPACING = 520;

/**
 * One card in the 3D coverflow: its depth/rotation/scale are all derived
 * from `rawIndex` (the shared scroll-driven "current position"), so every
 * card recomputes smoothly off the same motion value as the page scrolls.
 * Neighbours fall away in opacity/blur quickly so only the centered card is
 * ever legible — otherwise overlapping titles/body copy read as garbled text.
 */
const ProjectCard3D = ({
  project,
  index,
  rawIndex,
}: {
  project: Project;
  index: number;
  rawIndex: MotionValue<number>;
}) => {
  const offset = useTransform(rawIndex, (p) => index - p);
  const x = useTransform(offset, (o) => o * CARD_SPACING);
  const z = useTransform(offset, (o) => -Math.min(Math.abs(o), 3) * 220);
  const rotateY = useTransform(offset, (o) => Math.max(-58, Math.min(58, o * -34)));
  const scale = useTransform(offset, (o) => Math.max(0.46, 1 - Math.abs(o) * 0.24));
  const opacity = useTransform(offset, (o) => Math.max(0, 1 - Math.abs(o) * 0.75));
  const blur = useTransform(offset, (o) => Math.min(Math.abs(o) * 6, 10));
  const filter = useMotionTemplate`blur(${blur}px)`;
  const zIndex = useTransform(offset, (o) => Math.round(100 - Math.abs(o) * 10));

  return (
    <div className="projects__card-slot">
      <motion.div
        className="project-card project-card--3d"
        style={{ x, z, rotateY, scale, opacity, filter, zIndex }}
      >
        <ProjectCardBody project={project} />
      </motion.div>
    </div>
  );
};

const Projects = () => {
  const reduced = usePrefersReducedMotion();
  const isDesktop = useIsDesktop();
  const showCarousel = !reduced && isDesktop;

  const trackRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: trackRef, offset: ['start start', 'end end'] });
  const rawIndex = useTransform(scrollYProgress, [0, 1], [0, projects.length - 1]);
  const hintOpacity = useTransform(scrollYProgress, [0, 0.08], [1, 0]);

  return (
    <section id="projects" className="projects section">
      <div className="container">
        <motion.div className="projects__header section-divider" {...headerReveal}>
          <span className="section-label">Portfolio</span>
          <RevealText as="h2" className="section-title" text="What I've worked on" />
        </motion.div>
      </div>

      {/* always mounted (zero-height when unused) so `trackRef` is never an
          unattached ref — framer-motion's useScroll throws otherwise */}
      <div
        className="projects__track"
        ref={trackRef}
        style={{ height: showCarousel ? `${projects.length * 65}vh` : 0 }}
      >
        {showCarousel && (
          <div className="projects__stage">
            {projects.map((project, i) => (
              <ProjectCard3D key={project.num} project={project} index={i} rawIndex={rawIndex} />
            ))}
            <motion.span className="projects__scroll-hint" style={{ opacity: hintOpacity }}>
              Scroll to explore
            </motion.span>
          </div>
        )}
      </div>

      {!showCarousel && (
        <div className="container">
          <div className="projects__grid">
            {projects.map((project, i) => (
              <motion.div
                key={project.num}
                className="project-card"
                custom={i}
                variants={cardVariants}
                initial="hidden"
                whileInView="visible"
                viewport={revealViewport}
                whileHover={{ y: -6 }}
              >
                <ProjectCardBody project={project} />
              </motion.div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};

export default Projects;
