/* Author: Jeyaseelan B */
'use client';

import type { IconType } from 'react-icons';
import { LuNetwork } from 'react-icons/lu';
import {
  SiGit,
  SiJavascript,
  SiNextdotjs,
  SiReact,
  SiRedux,
  SiTailwindcss,
  SiTypescript,
} from 'react-icons/si';
import './HeroMarquee.scss';

/**
 * The technology band at the foot of the hero.
 *
 * ── why the list lives here and not in portfolio.ts ─────────────────────
 * Every other shared fact on this site is centralised in src/data/portfolio,
 * and this one deliberately is not — because it is the only list that carries
 * icon components with it. Importing `react-icons/si` into the data module
 * would pull that pack into the footer, the header and every case-study route,
 * all of which import the same file for the name and the nav. Keeping it in
 * the hero's own chunk keeps the icons in the hero's own chunk.
 *
 * The names themselves are not new facts: all eight appear in SKILL_GROUPS,
 * and all eight appear in the technology lists on the two roles in EXPERIENCE.
 *
 * ── how the loop is seamless ────────────────────────────────────────────
 * The track holds the list TWICE and travels exactly -50% of its own width,
 * so the moment the first copy has left, the second is sitting precisely
 * where the first began and the animation restarts with nothing to see. The
 * duplicate is `aria-hidden`: a screen reader should hear eight technologies,
 * not sixteen.
 *
 * It is one CSS animation on one element — a transform, so the compositor
 * owns it and the main thread never wakes for it. A JS-driven marquee here
 * would be a rAF loop running for the whole life of the page, competing with
 * the entrance timeline and the pointer effects for the same frames.
 */

type Tech = { label: string; Icon: IconType };

/** The brief's eight, in the brief's order. */
const TECHNOLOGIES: Tech[] = [
  { label: 'React.js', Icon: SiReact },
  { label: 'Next.js', Icon: SiNextdotjs },
  { label: 'TypeScript', Icon: SiTypescript },
  { label: 'JavaScript', Icon: SiJavascript },
  { label: 'Redux Toolkit', Icon: SiRedux },
  { label: 'Tailwind CSS', Icon: SiTailwindcss },
  /* Simple Icons has no mark for an architectural style, so this one takes a
     Lucide glyph. It is the only non-logo in the row and it reads as one,
     which is correct — REST is not a product. */
  { label: 'REST APIs', Icon: LuNetwork },
  { label: 'Git', Icon: SiGit },
];

const TechItem = ({ label, Icon }: Tech) => (
  <li className="hero-marquee__item">
    <Icon className="hero-marquee__icon" aria-hidden="true" />
    <span>{label}</span>
    <span className="hero-marquee__sep" aria-hidden="true" />
  </li>
);

const HeroMarquee = () => (
  <div className="hero-marquee" data-hero="marquee">
    <div className="hero-marquee__track">
      <ul className="hero-marquee__list">
        {TECHNOLOGIES.map((tech) => (
          <TechItem key={tech.label} {...tech} />
        ))}
      </ul>
      {/* The second lap. Hidden from assistive tech — same eight names. */}
      <ul className="hero-marquee__list" aria-hidden="true">
        {TECHNOLOGIES.map((tech) => (
          <TechItem key={`${tech.label}-loop`} {...tech} />
        ))}
      </ul>
    </div>
  </div>
);

export default HeroMarquee;
