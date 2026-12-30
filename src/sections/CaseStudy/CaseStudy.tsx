/* Author: Jeyaseelan B */
'use client';

import { Fragment, useEffect, useRef, type RefObject } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Eyebrow from '../../Components/Eyebrow/Eyebrow';
import { ElbowArrow, DiagonalArrow } from '../../Components/Icon/Arrows';
import { Reveal } from '../../Components/Reveal/Reveal';
import RevealText from '../../Components/RevealText/RevealText';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import DeviceMockup, { hostOf } from '../../Components/work/DeviceMockup';
import { forgetReturn } from '../../lib/workReturn';
import { PROJECTS, type Project } from '../../data/projects';
import './CaseStudy.scss';

gsap.registerPlugin(ScrollTrigger);

/**
 * The hero artwork's scroll-linked drift.
 *
 * Scrubbed rather than tweened: the picture's position is a function of the
 * scroll position, not of time, so dragging the scrollbar back takes it back
 * with you. `scrub: true` (no number) pins it to the scroll exactly, which is
 * what the framer version this replaced did.
 *
 * Reduced motion is a different render, not a slower one — no trigger is
 * created at all, so there is nothing running and nothing to undo. The
 * stylesheet's resting state is the picture in its frame.
 */
const useCaseHeroParallax = (
  heroRef: RefObject<HTMLElement | null>,
  reduced: boolean
): void => {
  useEffect(() => {
    const hero = heroRef.current;
    if (!hero || reduced) return undefined;
    const art = hero.querySelector<HTMLElement>('[data-case-art]');
    if (!art) return undefined;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        art,
        { yPercent: 0, scale: 1 },
        {
          yPercent: 14,
          scale: 1.08,
          ease: 'none',
          scrollTrigger: {
            trigger: hero,
            start: 'top top',
            end: 'bottom top',
            scrub: true,
          },
        }
      );
    }, hero);

    return () => ctx.revert();
  }, [heroRef, reduced]);
};

/**
 * Draft copy is marked in the data as `[[a bracketed prompt]]`. Rather than
 * let that reach a reader as if it were finished prose, every string on this
 * page goes through here: a bracketed run is rendered as a visibly unfinished
 * note, and anything else is rendered as-is.
 *
 * The brackets are stripped from the visible text but the element keeps a
 * `data-draft` attribute, so an unfinished page is obvious both on screen and
 * to anything crawling the markup.
 */
const DRAFT = /\[\[([\s\S]+?)\]\]/g;

const Copy = ({ text, className = '' }: { text: string; className?: string }) => {
  const parts = text.split(DRAFT);
  // split() on a capturing group alternates plain, captured, plain, captured…
  const hasDraft = parts.length > 1;

  if (!hasDraft) return <span className={className}>{text}</span>;

  return (
    <span className={className}>
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <span className="case-draft" data-draft="" key={i}>
            {part}
          </span>
        ) : (
          <Fragment key={i}>{part}</Fragment>
        )
      )}
    </span>
  );
};

/** One titled band of the case study. Nothing renders if there is no body. */
const Block = ({
  label,
  title,
  children,
}: {
  label: string;
  title: string;
  children: React.ReactNode;
}) => (
  <section className="case__block">
    <div className="case__block-head">
      <Reveal as="p" kind="pop" className="micro-label case__block-label">
        {label}
      </Reveal>
      <RevealText as="h2" className="case__block-title" text={title} />
    </div>
    <div className="case__block-body">{children}</div>
  </section>
);

const CaseStudy = ({ project, next }: { project: Project; next: Project }) => {
  const { caseStudy: cs } = project;
  const total = PROJECTS.length;
  const heroRef = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();

  /* The hero artwork drifts up a little slower than the page scrolls past it.
     Measured against the hero band rather than the window, so the effect is
     over by the time the band leaves — a parallax keyed to the whole document
     keeps accumulating offset down a long case study and ends up pushing the
     picture well out of its frame.

     This was framer's `useScroll` + two `useTransform`s, which was the last
     reason the library was in the bundle — and it was the odd one out: every
     other scroll-linked effect on this site is a scrubbed ScrollTrigger on
     GSAP's ticker, which is also the ticker Lenis is driven from (see
     SmoothScroll.tsx). framer ran its own scroll listener alongside that, so
     this one picture was the only thing on the page reading a scroll position
     from a different clock than everything else.

     The mapping is unchanged. framer's `offset: ['start start', 'end start']`
     is "progress 0 when the band's top meets the viewport top, 1 when its
     bottom does", which is ScrollTrigger's `start: 'top top'` /
     `end: 'bottom top'` exactly; `y: '14%'` of the element's own height is
     `yPercent: 14`. */
  useCaseHeroParallax(heroRef, reduced);

  return (
    <article className="case">
      {/* ── hero ───────────────────────────────────────────────────────── */}
      <header className="case__hero" ref={heroRef}>
        <div className="container case__hero-inner">
          <Reveal as="div" kind="wipe" className="case__back-row">
            {/* Clearing the remembered position is what makes this mean the
                top of the section rather than "wherever I was". Back button,
                same URL, opposite intent — see src/lib/workReturn.ts. */}
            <Link href="/#work" className="case__back" onClick={forgetReturn}>
              <ElbowArrow size={16} stroke={1.2} turned />
              Back to Projects
            </Link>
          </Reveal>

          <p className="case__num micro-label">
            <span>{project.num}</span>
            <span aria-hidden="true">/</span>
            <span>{String(total).padStart(2, '0')}</span>
          </p>

          <RevealText as="h1" className="case__title" text={project.title} />

          <Reveal as="p" className="case__summary">
            {project.description}
          </Reveal>

          {/* Every one of these is deployed and reachable, so the live site
              is the first thing offered — the case study is the long version,
              not a substitute for the thing itself. */}
          <div className="case__hero-actions">
            <a
              href={project.liveUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn--primary"
            >
              Visit the live site
              <DiagonalArrow size={18} stroke={1.2} className="btn__arrow" />
            </a>
          </div>
        </div>

        <div className="case__hero-art">
          <div className="case__hero-art-shift" data-case-art>
            <Image
              src={project.desktopImage}
              alt={`${project.title} — interface`}
              className="case__hero-image"
              fill
              sizes="100vw"
              priority
            />
          </div>
        </div>

      </header>

      <div className="container case__body">
        {/* ── overview ─────────────────────────────────────────────────── */}
        <Block label="Overview" title="What it *is*">
          <Reveal as="p" className="case__lead">
            <Copy text={cs.overview} />
          </Reveal>
        </Block>

        {/* ── problem ──────────────────────────────────────────────────── */}
        <Block label="Problem" title="What it *solves*">
          <Reveal as="p" className="case__prose">
            <Copy text={cs.problem} />
          </Reveal>
        </Block>

        {/* ── responsibilities + stack, side by side ───────────────────── */}
        <Block label="My Role" title="What I *did*">
          <div className="case__split">
            <ul className="case__list">
              {cs.responsibilities.map((point) => (
                <Reveal as="li" key={point} className="case__list-item">
                  <ElbowArrow size={16} stroke={1.2} className="case__list-arrow" />
                  <Copy text={point} />
                </Reveal>
              ))}
            </ul>

            <aside className="case__stack">
              <Reveal as="p" className="micro-label case__stack-head">
                Technologies
              </Reveal>
              <ul className="case__stack-list">
                {project.tech.map((tech) => (
                  <Reveal as="li" kind="wipe" key={tech} className="case__stack-item">
                    {tech}
                  </Reveal>
                ))}
              </ul>
            </aside>
          </div>
        </Block>

        {/* ── features ─────────────────────────────────────────────────── */}
        <Block label="Features" title="What it *does*">
          <ul className="case__list case__list--cols">
            {cs.features.map((feature) => (
              <Reveal as="li" key={feature} className="case__list-item">
                <ElbowArrow size={16} stroke={1.2} className="case__list-arrow" />
                <Copy text={feature} />
              </Reveal>
            ))}
          </ul>
        </Block>

        {/* ── the interface, on the devices it was built for ───────────────
            Every capture here is of the live site at a real device viewport,
            so this band is evidence rather than decoration: the responsive
            claim in the blurb above is either visible in these three or it is
            not. A project with no phone or tablet capture simply shows the
            desktop one and the band still makes sense. */}
        <Block label="Interface" title="What it *looks like*">
          <div className="case__devices">
            <div className="case__device case__device--desktop">
              <DeviceMockup
                kind="desktop"
                shot={project.desktopImage}
                title={project.title}
                host={hostOf(project.liveUrl)}
                sizes="(max-width: 900px) 92vw, 760px"
              />
              <p className="case__device-label micro-label">Desktop</p>
            </div>

            {project.tabletImage ? (
              <div className="case__device case__device--tablet">
                <DeviceMockup
                  kind="tablet"
                  shot={project.tabletImage}
                  title={project.title}
                  sizes="(max-width: 900px) 46vw, 300px"
                />
                <p className="case__device-label micro-label">Tablet &middot; 834px</p>
              </div>
            ) : null}

            {project.mobileImage ? (
              <div className="case__device case__device--mobile">
                <DeviceMockup
                  kind="mobile"
                  shot={project.mobileImage}
                  title={project.title}
                  sizes="(max-width: 900px) 40vw, 220px"
                />
                <p className="case__device-label micro-label">Mobile &middot; 390px</p>
              </div>
            ) : null}
          </div>
        </Block>

        {/* ── approach ─────────────────────────────────────────────────── */}
        <Block label="Approach" title="How it was *built*">
          <Reveal as="p" className="case__prose">
            <Copy text={cs.approach} />
          </Reveal>
        </Block>

        {/* ── challenges ───────────────────────────────────────────────── */}
        <Block label="Challenges" title="What was *hard*">
          <ul className="case__challenges">
            {cs.challenges.map((item, i) => (
              <Reveal as="li" key={i} className="case__challenge">
                <p className="case__challenge-q">
                  <span className="micro-label">Challenge</span>
                  <Copy text={item.challenge} />
                </p>
                <p className="case__challenge-a">
                  <span className="micro-label">Solution</span>
                  <Copy text={item.solution} />
                </p>
              </Reveal>
            ))}
          </ul>
        </Block>
      </div>

      {/* ── next project ─────────────────────────────────────────────────
          A case study that dead-ends sends the reader to the back button.
          This is the one full-width dark band after the hero, so it reads as
          the end of the page rather than as another section of it. */}
      <nav className="case__next" aria-label="Project navigation">
        <div className="container case__next-inner">
          <Eyebrow bare>Next project</Eyebrow>
          <Link href={`/work/${next.slug}`} className="case__next-link">
            <RevealText as="span" className="case__next-title" text={next.title} />
            <ElbowArrow size={28} stroke={1.2} className="case__next-arrow" />
          </Link>
          <Link href="/#work" className="case__next-all" onClick={forgetReturn}>
            <ElbowArrow size={16} stroke={1.2} turned />
            All work
          </Link>
        </div>
      </nav>
    </article>
  );
};

export default CaseStudy;
