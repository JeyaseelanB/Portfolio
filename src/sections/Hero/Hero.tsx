/* Author: Jeyaseelan B */
'use client';

import { Fragment, useRef, type ReactNode } from 'react';
import Link from 'next/link';
import { LuArrowDownToLine, LuArrowUpRight } from 'react-icons/lu';
import HeroBackdrop from './HeroBackdrop';
import HeroPortrait from './HeroPortrait';
import HeroMarquee from './HeroMarquee';
import { useHeroEntrance } from './useHeroEntrance';
import { useHeroScrollTransition } from './useHeroScrollTransition';
import MagneticButton from '../../Components/animations/MagneticButton';
import CursorSpotlight from '../../Components/animations/CursorSpotlight';
import { useSectionNav } from '../../lib/sectionNav';
import { downloadResume } from '../../lib/resume';
import { scrollToSection } from '../../lib/scroll';
import {
  AVAILABILITY_LABEL,
  HERO,
  HERO_HEADLINE,
  HERO_HEADLINE_TEXT,
  HERO_STATS,
  OPEN_TO_OPPORTUNITIES,
  RESUME_FILENAME,
  RESUME_PATH,
  SOCIAL_LINKS,
} from '../../data/portfolio';
import './Hero.scss';

/** Where the scroll cue goes, and where "Explore My Work" goes. */
const NEXT_SECTION = 'about';
const WORK_SECTION = 'work';

/**
 * The three technologies lifted out of the description.
 *
 * A list rather than three `<strong>` tags typed into the JSX, because the
 * sentence itself lives in src/data/portfolio and having half of it there and
 * half of it here is how the two end up saying different things. Longest
 * first: "React.js" is not a prefix of anything here, but the rule costs
 * nothing and makes the split order-independent.
 */
const EMPHASIS = ['TypeScript', 'React.js', 'Next.js'];

/**
 * Splits `text` on `terms` and wraps each hit in `<strong>`.
 *
 * The regular expression is built from the terms rather than written out, and
 * every term is escaped before it goes in — ".js" would otherwise match any
 * character followed by "js", which happens to be harmless for these three
 * and would not be for the next one somebody adds.
 */
const emphasize = (text: string, terms: string[]): ReactNode[] => {
  const escaped = terms.map((term) => term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const pattern = new RegExp(`(${escaped.join('|')})`, 'g');
  return text.split(pattern).map((part, index) =>
    terms.includes(part) ? (
      <strong key={`${part}-${index}`}>{part}</strong>
    ) : (
      <Fragment key={`t-${index}`}>{part}</Fragment>
    )
  );
};

/**
 * The hero.
 *
 * A dark, asymmetric editorial spread: the copy column on the left under a
 * three-line typographic headline, the portrait on the right standing in an
 * orbital stage, and a band of hard facts across the foot. The whole first
 * screen assembles itself once on load and then hands over to the page below
 * on a scrubbed scroll.
 *
 * ── the files, and what each of them owns ───────────────────────────────
 *   Hero.tsx                   this file: the markup, and nothing else
 *   Hero.scss                  the palette, the grid and every control in it
 *   HeroBackdrop.tsx/.scss     grid, arcs, outlined word, particles, lighting
 *   HeroPortrait.tsx/.scss     the cutout, the disc, the rings, the band
 *   HeroMarquee.tsx/.scss      the technology band
 *   useHeroEntrance.ts         the opening timeline
 *   entrance.scss              its from-state — imported by the hook, not here
 *   useHeroScrollTransition.ts the exit
 *
 * ── four things in here are load-bearing ────────────────────────────────
 *
 *  1. `data-hero-phase` is never rendered by React. The entrance hook writes
 *     it straight to the DOM, because a re-render mid-flight that reset it
 *     would throw the running timeline back to its from-state.
 *
 *  2. `data-hero` is a space-separated TOKEN LIST, matched with `~=` by both
 *     the hook and entrance.scss. `data-hero="rise cta"` means "arrives from
 *     below" and "on the CTA beat" — one attribute, so the from-state and the
 *     timing cannot disagree about which element is which.
 *
 *  3. Nothing here uses `data-reveal`. That system's observer fires on its
 *     first callback for anything above the fold, which would have the
 *     stylesheet revealing the hero while the timeline was still animating
 *     it.
 *
 *  4. `data-tone="dark"` is what makes the navigation invert. Header.tsx
 *     hit-tests the page under the bar and adopts the attribute it finds; no
 *     part of this file talks to the header directly.
 *
 * The interactive layer — the portrait's drift, the magnetic buttons, the
 * scroll-linked exit — is held off behind `interactive` until the entrance
 * has finished and cleared its inline styles. Two systems writing transforms
 * to one element is how a hero lands somewhere nobody chose.
 */
const Hero = () => {
  const heroRef = useRef<HTMLElement>(null);
  const { hrefFor, onNavClick } = useSectionNav();

  const phase = useHeroEntrance({ scope: heroRef });
  const interactive = phase === 'done';

  useHeroScrollTransition({ scope: heroRef, enabled: interactive });

  return (
    <section id="home" ref={heroRef} className="hero" data-tone="dark">
      <HeroBackdrop />

      {/* The ambient wash that follows the cursor. It has to be a child of the
          element it lights, and it is the first positioned child on purpose:
          everything after it paints over it in document order, so the light
          falls on the ground and never on the type or the face. It reads
          `--spot-rgb` from the hero's palette, which is what makes it lime
          here and yellow on the rest of the site. */}
      <CursorSpotlight size={820} intensity={0.1} />

      <div className="hero__inner container">
        <div className="hero__grid">
          <div className="hero__content">
            <div className="hero__eyebrow-row">
              <p className="hero__eyebrow">
                {/* The rule is its own element rather than a ::before, because
                    the entrance scales it in and a pseudo-element cannot be a
                    GSAP target. */}
                <span className="hero__eyebrow-rule" data-hero="erule" aria-hidden="true" />
                <span data-hero="rise eyebrow">{HERO.eyebrow}</span>
              </p>

              {/* Rendered only when the data supports the claim — see
                  OPEN_TO_OPPORTUNITIES in src/data/portfolio, which derives it
                  from whether a role is currently running. */}
              {OPEN_TO_OPPORTUNITIES ? (
                <p className="hero__status" data-hero="rise status">
                  <span className="hero__status-dot" aria-hidden="true" />
                  {AVAILABILITY_LABEL}
                </p>
              ) : null}
            </div>

            {/* One accessible name for the whole heading. The visible lines
                are split into masked blocks for the reveal, and one word is
                drawn as an outline — neither changes what is announced, but
                stating the sentence once removes any doubt about where the
                line breaks land in the reading. */}
            <h1 className="hero__headline" aria-label={HERO_HEADLINE_TEXT}>
              {HERO_HEADLINE.map((line) => (
                <span
                  // The line's own words are its identity; the index is only a
                  // tiebreak for a repeated line, which this headline has not
                  // got and might one day.
                  key={line.map((word) => word.text).join(' ')}
                  className="hero__hl-line"
                  aria-hidden="true"
                >
                  <span className="hero__hl-inner" data-hero="hline">
                    {line.map((word, wordIndex) => (
                      <span
                        key={word.text}
                        className={
                          word.accent
                            ? `hero__hl-word hero__hl-word--${word.accent}`
                            : 'hero__hl-word'
                        }
                      >
                        {/* The space belongs to the word that follows it, so
                            the last word of a line never carries a trailing
                            space into the mask's right edge. */}
                        {wordIndex > 0 ? ' ' : null}
                        {word.text}
                      </span>
                    ))}
                  </span>
                </span>
              ))}
            </h1>

            <p className="hero__designation" data-hero="rise designation">
              {/* Split on the slash so the separator can take the accent
                  without the two roles becoming two strings in the data. */}
              {HERO.designation.split(' / ').map((role, index) => (
                <Fragment key={role}>
                  {index > 0 ? <em aria-hidden="true">/</em> : null}
                  <span>{role}</span>
                </Fragment>
              ))}
            </p>

            <p className="hero__description" data-hero="rise description">
              {emphasize(HERO.description, EMPHASIS)}
            </p>

            <div className="hero__actions">
              <MagneticButton
                className="hero__cta-wrap"
                strength={12}
                textStrength={5}
                radius={72}
                disabled={!interactive}
              >
                <Link
                  href={hrefFor(WORK_SECTION)}
                  className="hero__cta hero__cta--primary"
                  data-hero="rise cta"
                  onClick={(event) => onNavClick(WORK_SECTION, event)}
                  data-cursor="button"
                >
                  <span className="hero__cta-label" data-magnetic-text>
                    Explore My Work
                    <LuArrowUpRight aria-hidden="true" />
                  </span>
                </Link>
              </MagneticButton>

              <MagneticButton
                className="hero__cta-wrap"
                strength={12}
                textStrength={5}
                radius={72}
                disabled={!interactive}
              >
                <a
                  href={RESUME_PATH}
                  download={RESUME_FILENAME}
                  className="hero__cta hero__cta--ghost"
                  data-hero="rise cta"
                  /* The download itself is shared with the header and with the
                     Experience section's closing block — see src/lib/resume.ts
                     for why it cannot just be the link. */
                  onClick={downloadResume}
                  title="Download resume (PDF)"
                  data-cursor="button"
                >
                  <span className="hero__cta-label" data-magnetic-text>
                    Download Resume
                    <LuArrowDownToLine aria-hidden="true" />
                  </span>
                </a>
              </MagneticButton>

              {/* `role="list"` because `list-style: none` makes WebKit drop
                  the list semantics entirely — VoiceOver would otherwise
                  announce three loose links with no group boundary. */}
              <ul className="hero__socials" role="list">
                {SOCIAL_LINKS.map(({ Icon, href, label }) => (
                  <li key={label} data-hero="rise social">
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hero__social"
                      /* The icons carry no text, so the label IS the
                         accessible name — and the same string is shown as a
                         tooltip on hover, so sighted visitors get it too. */
                      aria-label={label}
                      data-cursor="button"
                    >
                      <Icon aria-hidden="true" />
                      <span className="hero__social-tip" aria-hidden="true">
                        {label}
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <HeroPortrait interactive={interactive} />
        </div>

        <div className="hero__foot">
          <ul className="hero__stats" role="list">
            {HERO_STATS.map(({ value, label }) => (
              <li key={label} className="hero__stat" data-hero="rise stat">
                <span className="hero__stat-value">{value}</span>
                <span className="hero__stat-label">{label}</span>
              </li>
            ))}
          </ul>

          <HeroMarquee />
        </div>
      </div>

      {/* A real <button>, not a decorative mark: it says "scroll" and it
          scrolls — click it, or reach it with the keyboard and press Enter,
          and the page travels to the next section. */}
      <button
        type="button"
        className="hero__scroll"
        data-hero="rise cue"
        onClick={() => scrollToSection(NEXT_SECTION)}
      >
        <span className="hero__scroll-label">Scroll</span>
        <span className="hero__scroll-rail" aria-hidden="true">
          {/* Scaled by the hero's own scroll progress — the cue reports how
              far through the first screen the visitor is while it fades. */}
          <span className="hero__scroll-fill" />
          <span className="hero__scroll-dot" />
        </span>
      </button>

      {/* The dark-to-paper fade that hands over to About. Last, so it paints
          over the foot band rather than under it. */}
      <span className="hero__seam" aria-hidden="true" />
    </section>
  );
};

export default Hero;
