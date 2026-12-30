'use client';

import { useEffect, useState } from 'react';
import { Reveal } from '../Reveal/Reveal';
import { useSectionNav } from '../../lib/sectionNav';
import { BUILD_YEAR, PERSON } from '../../data/portfolio';
import './Footer.scss';

/**
 * The copyright year: the build's year first, the real one after mount.
 *
 * This was `new Date().getFullYear()` inline. The footer renders on the
 * case-study routes, which are server-rendered — so that call ran once at
 * build time and again at hydration, and across a new year the two answers
 * differ and React tears the subtree down and re-renders it client-side.
 *
 * Same shape as `useLiveMonth` in src/lib/experienceMotion.ts, for the same
 * reason: agree with the server on the first render, then tell the truth.
 * Identical values on a page opened the same year — the overwhelming case —
 * so nothing visibly changes.
 */
const useLiveYear = (): number => {
  const [year, setYear] = useState(BUILD_YEAR);

  useEffect(() => {
    const now = new Date().getFullYear();
    setYear((current) => (current === now ? current : now));
  }, []);

  return year;
};

/* The footer no longer repeats the section list or the socials. Both already
   have a permanent home — the nav lives in the header, which is fixed and in
   reach from anywhere on the page, and the social row sits in the hero. A
   second copy of each down here was link furniture rather than content, so
   what is left is the mark, the one-line headline, the legal row and the
   wordmark. */

const Footer = () => {
  /* The footer renders on the case studies as well as on the home page, so
     the brand link goes through the same route-aware resolver the header
     uses — otherwise it would preventDefault and then scroll to a section
     that is not in the document. */
  const { hrefFor, onNavClick } = useSectionNav();
  const year = useLiveYear();

  return (
    /* The page's second dark set-piece. `data-tone="dark"` re-resolves the
       whole token set inside this subtree — --ink becomes white, --rule
       becomes white at 12% — so nothing below has to write a dark variant
       of anything by hand. */
    <footer className="footer" data-tone="dark">
      <div className="container footer__top">
        <Reveal className="footer__brand-block">
          <p className="micro-label footer__col-head">Studio</p>
          <a
            href={hrefFor('home')}
            className="footer__brand"
            onClick={(e) => onNavClick('home', e)}
          >
            <span className="footer__monogram" aria-hidden="true">
              {PERSON.initials}
            </span>
            <span aria-hidden="true">{PERSON.name}</span>
          </a>
          {/* The professional headline, which until now lived in the data
              module with nothing reading it. This is the one slot on the site
              that wants a single summarising line, so it belongs here rather
              than being paraphrased a second time. */}
          <p className="footer__tagline">{PERSON.headline}</p>
        </Reveal>
      </div>

      <Reveal kind="line-x" className="footer__divider" />

      <div className="container footer__bottom">
        <p className="micro-label footer__copy">
          &copy; {year} {PERSON.name}. All rights reserved.
        </p>
        <p className="micro-label footer__credit">
          Designed &amp; Developed by <span className="footer__name">{PERSON.name}</span>
        </p>
      </div>

      {/* The mega wordmark: decoration, not content. The real mark is the
          link at the top of the footer, so this one is hidden from assistive
          tech and inert to the pointer — see Footer.scss for why it is set
          in caps and why it sits last in the flow. */}
      <Reveal kind="block" className="footer__wordmark" aria-hidden="true">
        <span className="footer__wordmark-text">{PERSON.name}</span>
      </Reveal>
    </footer>
  );
};

export default Footer;
