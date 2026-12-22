'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Image, { type StaticImageData } from 'next/image';
import {
  motion,
  useMotionValue,
  useMotionValueEvent,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from 'framer-motion';
import { FiExternalLink, FiCode, FiArrowRight } from 'react-icons/fi';
import photoFrames from '../../Images/Screenshot 2026-09-24 115550.png';
import Petshop from '../../Images/Screenshot 2025-07-15 125037.png';
import Hospital from '../../Images/Screenshot 2025-07-15 125150.png';
import HOA from '../../Images/Screenshot 2025-07-15 130049.png';
import kustamee from '../../Images/kustamee.png';
import xtraConstruction from '../../Images/Screenshot 2026-10-16 100109.png';
import RevealText from '../../Components/RevealText/RevealText';
import { headerReveal, usePrefersReducedMotion } from '../../lib/scrollMotion';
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

const ProjectCardBody = ({
  project,
  parallax,
}: {
  project: Project;
  /** horizontal drift for the screenshot, counter to the rail's travel */
  parallax?: MotionValue<number>;
}) => (
  <>
    <div className="project-card__image-wrap">
      <span className="project-card__num-float">{project.num}</span>
      {/* the screenshot slides a little against the card it sits in, so the
          rail reads as having depth rather than as flat tiles moving in
          lockstep. It is over-scaled by the same margin the drift can reach,
          or the shift would expose the frame's edge. */}
      <motion.div className="project-card__image-shift" style={parallax ? { x: parallax } : undefined}>
        <Image
          src={project.image}
          alt={project.title}
          className="project-card__image"
          fill
          sizes="(max-width: 600px) 86vw, (max-width: 900px) 62vw, 520px"
          decoding="async"
        />
      </motion.div>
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

type Geometry = { stageW: number; centers: number[] };

const EMPTY_GEOMETRY: Geometry = { stageW: 0, centers: [] };

/**
 * One card on the rail. `center` is its midpoint in rail coordinates, so
 * `center + x` is where it currently sits on screen. That position drives a
 * single signed `offset` running -1 (hard left of the stage) through 0
 * (dead centre) to +1 (hard right), and everything the card does hangs off
 * it:
 *
 *   focus   — |offset| folded back to 0–1 for scale, opacity and `--focus`
 *   rotateY — the card turns to face the middle of the stage as it passes,
 *             so arriving and departing cards read as swinging past the
 *             viewer rather than sliding flat
 *   y       — off-centre cards sit slightly lower, so the focused one lifts
 *   image   — the screenshot drifts against its own frame (see parallax)
 *
 * The centred card is the only fully lit, upright, full-colour one, which
 * gives the eye somewhere to land while the rail is moving.
 */
const RailCard = ({
  project,
  center,
  stageW,
  x,
}: {
  project: Project;
  center: number;
  stageW: number;
  x: MotionValue<number>;
}) => {
  const offset = useTransform(x, (xv) => {
    if (!stageW) return 0;
    // clamped, so a card parked well off-stage stops deepening its tilt
    return Math.max(-1, Math.min(1, (center + xv - stageW / 2) / (stageW * 0.5)));
  });
  const focus = useTransform(offset, (value) => 1 - Math.abs(value));

  const scale = useTransform(focus, [0, 1], [0.88, 1]);
  const opacity = useTransform(focus, [0, 1], [0.35, 1]);
  /* positive rotateY pushes a card's right edge away from the viewer, so
     multiplying by the signed offset turns each card's *outer* edge back and
     keeps its inner edge toward the middle of the stage */
  const rotateY = useTransform(offset, [-1, 0, 1], [-15, 0, 15]);
  const y = useTransform(focus, [0, 1], [22, 0]);
  const parallax = useTransform(offset, [-1, 0, 1], [26, 0, -26]);

  /* `--focus` drives paint-bound properties — the image's grayscale and the
     border's colour-mix — not composited ones. Handing it the raw value
     repainted six cards, each with a full-size screenshot under a
     `grayscale()` pass, on every single frame the rail moved. Quantised to
     ten steps it repaints when the value actually crosses a step, which is
     ~10 times across a card's whole traverse instead of ~60 times a second,
     and no eye can separate the two. */
  const focusStepped = useTransform(focus, (value) => Math.round(value * 10) / 10);

  return (
    <motion.article
      className="project-card project-card--rail"
      style={{ scale, opacity, rotateY, y, ['--focus' as string]: focusStepped }}
    >
      <ProjectCardBody project={project} parallax={parallax} />
    </motion.article>
  );
};

/**
 * Pinned horizontal rail: the stage sticks for the height of `__track` while
 * the rail slides right-to-left, so vertical scrolling reads as the cards
 * travelling across the screen.
 *
 * The travel distance is measured rather than hard-coded, so one set of
 * markup covers phone through desktop card widths — narrower cards simply
 * shorten the track instead of over-scrolling past the last card.
 */
const Projects = () => {
  const reduced = usePrefersReducedMotion();

  const trackRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  /** px of horizontal overflow; a ref so the scroll handler never restarts */
  const travel = useRef(0);

  const [trackHeight, setTrackHeight] = useState(0);
  const [geometry, setGeometry] = useState<Geometry>(EMPTY_GEOMETRY);
  const [active, setActive] = useState(0);

  const { scrollYProgress } = useScroll({ target: trackRef, offset: ['start start', 'end end'] });

  const x = useMotionValue(0);
  /* The rail used to be wired straight to the scrollbar: 1px of wheel, 1px of
     travel, and it stopped dead the instant the wheel did. A spring between
     the two is what turns that into a slide — the rail trails the scroll by a
     few frames, carries a little momentum past the point you stopped, and
     settles. Damping is high enough that it glides rather than bounces, and
     `restDelta` keeps it from idling on sub-pixel motion. Everything else
     (the focus maths, the tilt, the image drift) reads this value, so the
     whole stage shares one clock. */
  const railX = useSpring(x, { stiffness: 140, damping: 30, mass: 0.55, restDelta: 0.5 });
  const progressScale = useTransform(scrollYProgress, [0, 1], [0.05, 1]);
  const hintOpacity = useTransform(scrollYProgress, [0, 0.12], [1, 0]);

  const syncX = useCallback(
    (progress: number) => {
      x.set(-progress * travel.current);
      setActive(Math.min(projects.length - 1, Math.round(progress * (projects.length - 1))));
    },
    [x]
  );

  useMotionValueEvent(scrollYProgress, 'change', syncX);

  useEffect(() => {
    if (reduced) return undefined;
    const stage = stageRef.current;
    const rail = railRef.current;
    if (!stage || !rail) return undefined;

    const measure = () => {
      const overflow = Math.max(0, rail.scrollWidth - stage.clientWidth);
      travel.current = overflow;
      // 1px of scroll ≈ 1px of travel, plus one stage height so the last card
      // settles on screen before the section releases the pin
      setTrackHeight(Math.round(overflow + stage.clientHeight));

      const centers = Array.from(rail.children).map((child) => {
        const el = child as HTMLElement;
        return el.offsetLeft + el.offsetWidth / 2;
      });
      setGeometry((prev) =>
        prev.stageW === stage.clientWidth && prev.centers.join() === centers.join()
          ? prev
          : { stageW: stage.clientWidth, centers }
      );

      syncX(scrollYProgress.get());
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(stage);
    observer.observe(rail);
    return () => observer.disconnect();
  }, [reduced, scrollYProgress, syncX]);

  const header = (
    <div className="container">
      <motion.div className="projects__header section-divider" {...headerReveal}>
        <span className="section-label">Projects</span>
        <RevealText as="h2" className="section-title" text="What I've worked on" />
      </motion.div>
    </div>
  );

  // reduced motion: the same rail, but swiped by hand with scroll-snap rather
  // than driven off the page scroll
  if (reduced) {
    return (
      <section id="projects" className="projects section">
        {header}
        <div className="projects__swipe">
          {projects.map((project) => (
            <article key={project.num} className="project-card project-card--rail">
              <ProjectCardBody project={project} />
            </article>
          ))}
        </div>
      </section>
    );
  }

  return (
    <section id="projects" className="projects section projects--rail">
      {header}

      <div className="projects__track" ref={trackRef} style={{ height: trackHeight || undefined }}>
        <div className="projects__stage" ref={stageRef}>
          <motion.div className="projects__rail" ref={railRef} style={{ x: railX }}>
            {projects.map((project, i) => (
              <RailCard
                key={project.num}
                project={project}
                center={geometry.centers[i] ?? 0}
                stageW={geometry.stageW}
                x={railX}
              />
            ))}
          </motion.div>

          <div className="projects__readout">
            <span className="projects__count">
              <strong>{projects[active].num}</strong>
              <i>/ {String(projects.length).padStart(2, '0')}</i>
            </span>
            <div className="projects__progress" aria-hidden="true">
              <motion.span className="projects__progress-fill" style={{ scaleX: progressScale }} />
            </div>
            <motion.span className="projects__scroll-hint" style={{ opacity: hintOpacity }}>
              Scroll <FiArrowRight />
            </motion.span>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Projects;
