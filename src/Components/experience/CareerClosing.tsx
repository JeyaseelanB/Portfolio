/* Author: Jeyaseelan B */
'use client';

import type { MouseEvent } from 'react';
import { LuDownload } from 'react-icons/lu';
import MagneticButton from '../animations/MagneticButton';
import { ElbowArrow } from '../Icon/Arrows';
import { downloadResume } from '../../lib/resume';
import { scrollToSection } from '../../lib/scroll';
import { RESUME_FILENAME, RESUME_PATH } from '../../data/portfolio';

/**
 * The foot of the section: a closing statement, the resume download, and a
 * large arrow that hands the reader to Contact.
 *
 * The arrow is a real link to `#contact`, not a decorative glyph with a click
 * handler. The handler only upgrades the jump to a Lenis-driven scroll — with
 * JavaScript off, or if that import ever fails, the anchor still goes to the
 * right place, which is not true of a `<div onClick>`.
 *
 * The download reuses the page's existing resume behaviour, shared with the
 * header; see src/lib/resume.ts for why the `download` attribute alone is not
 * enough. The `href` and `download` stay on the link so the fallback path is
 * the browser's own.
 */
const CareerClosing = () => {
  const handleContactClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (!document.getElementById('contact')) return;
    event.preventDefault();
    scrollToSection('contact');
  };

  return (
    <div className="xp-closing" data-xp="closing">
      <div className="xp-closing__text">
        <h3 className="xp-closing__title">
          The journey <em className="accent-word">continues.</em>
        </h3>
        <p className="xp-closing__sub">
          Always learning, evolving and building better digital experiences.
        </p>

        <div className="xp-closing__actions">
          <MagneticButton strength={10} textStrength={4}>
            <a
              className="btn btn--primary xp-closing__resume"
              href={RESUME_PATH}
              download={RESUME_FILENAME}
              onClick={downloadResume}
              data-cursor="button"
            >
              <span data-magnetic-text>Download Resume</span>
              <LuDownload className="xp-closing__download-icon" aria-hidden="true" />
            </a>
          </MagneticButton>

          <MagneticButton strength={10} textStrength={4}>
            <a
              className="btn btn--outline"
              href="#contact"
              onClick={handleContactClick}
              data-cursor="button"
            >
              <span data-magnetic-text>Let us talk</span>
              <ElbowArrow className="btn__arrow" size={18} stroke={1.2} />
            </a>
          </MagneticButton>
        </div>
      </div>

      <a
        className="xp-closing__arrow"
        href="#contact"
        onClick={handleContactClick}
        aria-label="Continue to the contact section"
        data-cursor="button"
      >
        <svg viewBox="0 0 120 120" fill="none" aria-hidden="true" focusable="false">
          <path
            d="M22 22 100 100M44 100h56V44"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </a>
    </div>
  );
};

export default CareerClosing;
