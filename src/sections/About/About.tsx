/* Author: Jeyaseelan B */
'use client';

import type { MouseEvent } from 'react';
import Eyebrow from '../../Components/Eyebrow/Eyebrow';
import { Reveal } from '../../Components/Reveal/Reveal';
import RevealText from '../../Components/RevealText/RevealText';
import { ElbowArrow } from '../../Components/Icon/Arrows';
import { useCountUp } from '../../lib/scrollMotion';
import { useSectionNav } from '../../lib/sectionNav';
import { PERSON, RESUME_FILENAME, RESUME_PATH } from '../../data/portfolio';
import './About.scss';

const stats = [
  /* 2 years 10 months, floored — the row counts whole units, and rounding up
     to 3 would claim time that has not been worked yet. The exact figure is in
     PERSON.experience and is printed in full under the row. */
  { value: 2, suffix: '+', label: 'Years Experience' },
  { value: 10, suffix: '+', label: 'Projects Built' },
  { value: 15, suffix: '+', label: 'Technologies' },
];

type StatCounterProps = { value: number; suffix: string; label: string };

const StatCounter = ({ value, suffix, label }: StatCounterProps) => {
  /* Both element types are named rather than asserted. This used to read
     `useCountUp(value, { suffix })` and then cast the span ref it handed back
     into a div ref — `as unknown as Ref<HTMLDivElement>` — which is a double
     assertion standing in for the type parameters the hook now takes. */
  const { ref, barRef, display } = useCountUp<HTMLDivElement, HTMLSpanElement>(value, { suffix });

  return (
    <Reveal className="about__stat" ref={ref}>
      <span className="about__stat-value">{display}</span>
      <span className="about__stat-label">{label}</span>
      <span className="about__stat-bar">
        {/* The fill's transform is written by the hook, off the animation
            frame, rather than arriving as a prop on a per-frame re-render. */}
        <span className="about__stat-bar-fill" ref={barRef} />
      </span>
    </Reveal>
  );
};

/**
 * About reads as an editorial spread rather than a two-column split: one lead
 * paragraph at a larger size carrying the headline fact, the two supporting
 * paragraphs side by side under it, and the stat row spanning the full
 * measure beneath. The tech-logo grid that used to fill the right half is
 * gone — the same stack is already named in the copy, and the skills section
 * covers it properly — so nothing competes with the text for attention here.
 *
 * Nothing in here is a motion component any more. Every reveal is a
 * `data-reveal` attribute read by the stylesheet, and the order they land in
 * is decided by where they sit on screen rather than by a delay written into
 * each one — so the two columns fill left to right on a wide viewport and
 * top to bottom once they stack, with no second set of numbers to maintain.
 */
const About = () => {
  const { hrefFor, onNavClick } = useSectionNav();

  return (
    <section id="about" className="about section">
      <div className="container">
        <div className="about__header section-divider">
          <Eyebrow>About</Eyebrow>
          <RevealText as="h2" className="section-title" text="About *me*" />
          <Reveal kind="line-x" className="section-divider__rule" aria-hidden="true" />
        </div>

        <div className="about__body">
          <Reveal as="p" className="about__lead">
            I am <strong>{PERSON.name}</strong>, a {PERSON.title} with{' '}
            <strong>{PERSON.experience}</strong> of experience building responsive, scalable and
            user-friendly web applications.
          </Reveal>

          <div className="about__columns">
            <Reveal as="p">
              I specialize in <strong>React.js</strong>, <strong>Next.js</strong>,{' '}
              <strong>TypeScript</strong>, frontend architecture, REST API integration and reusable
              component development.
            </Reveal>
            <Reveal as="p">
              I enjoy transforming complex business requirements into intuitive digital
              experiences — currently across procurement and ERP modules at OASYS Cybernetics,
              where the work runs from component architecture through to performance.
            </Reveal>
          </div>

          <div className="about__stats">
            {stats.map((stat) => (
              <StatCounter key={stat.label} {...stat} />
            ))}
          </div>

          {/* The resume is a plain `download` anchor here rather than the
              fetch-to-blob dance the header does. The header's version exists
              because that chip is the one control a visitor might hit before
              reading anything, so it is worth forcing past a browser's built-in
              PDF viewer; down here the reader has already chosen, and a link
              that just works with JavaScript off is worth more than the
              guarantee. */}
          <Reveal kind="wipe" className="about__actions">
            <a
              href={RESUME_PATH}
              download={RESUME_FILENAME}
              className="btn btn--primary"
              title="Download resume (PDF)"
            >
              Download Resume
              <ElbowArrow size={18} stroke={1.2} className="btn__arrow" />
            </a>
            <a
              href={hrefFor('contact')}
              className="btn btn--outline"
              onClick={(e: MouseEvent<HTMLAnchorElement>) => onNavClick('contact', e)}
            >
              Contact Me
              <ElbowArrow size={18} stroke={1.2} className="btn__arrow" />
            </a>
          </Reveal>
        </div>
      </div>
    </section>
  );
};

export default About;
