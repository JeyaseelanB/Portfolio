/* Author: Jeyaseelan B */
'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import gsap from 'gsap';
import SkillIcon from './SkillIcon';
import { useActiveWhenVisible } from '../../lib/skillsMotion';
import type { SkillCategory } from '../../data/portfolio';

/**
 * The styling card: one interface re-laying itself out at three widths.
 *
 * A responsive layout is the hardest thing on a portfolio to show in a still
 * image, because the whole point of it is what happens between two widths.
 * So this is the layout itself: a browser frame whose width steps down from
 * desktop to tablet to phone while the six blocks inside rearrange from a
 * three-column spread to a two-column grid to a single stack.
 *
 * ── why these animate as layout and not as transforms ────────────────────
 * Everything else in this section moves on `transform` only. These six
 * rectangles animate `left/top/width/height` instead, and deliberately: a
 * block that is scaled rather than resized gets its corner radius and its
 * border weight scaled with it, which is exactly the distortion that gives a
 * fake-looking mockup away. The cost is contained — six 20px rectangles
 * inside a `contain: layout paint` box, moving for 0.85s once every four
 * seconds, and only while the card is actually on screen.
 */

type PlaygroundProps = { category: SkillCategory };

type Box = { l: number; t: number; w: number; h: number };

type Stage = {
  id: 'desktop' | 'tablet' | 'mobile';
  label: string;
  /** The frame's own width, as a percentage of the stage. */
  screen: number;
  /** One box per block, in the order BLOCK_IDS gives them. */
  blocks: Box[];
};

/** Six rectangles standing in for a page: a bar, a hero, a sidebar, three
    cards. Enough structure to show a reflow, few enough to stay legible at
    260px across. */
const BLOCK_IDS = ['nav', 'hero', 'aside', 'card-a', 'card-b', 'card-c'] as const;

const STAGES: Stage[] = [
  {
    id: 'desktop',
    label: 'Desktop',
    screen: 100,
    blocks: [
      { l: 0, t: 0, w: 100, h: 9 },
      { l: 0, t: 14, w: 62, h: 40 },
      { l: 66, t: 14, w: 34, h: 40 },
      { l: 0, t: 59, w: 31, h: 30 },
      { l: 34.5, t: 59, w: 31, h: 30 },
      { l: 69, t: 59, w: 31, h: 30 },
    ],
  },
  {
    id: 'tablet',
    label: 'Tablet',
    screen: 64,
    blocks: [
      { l: 0, t: 0, w: 100, h: 9 },
      { l: 0, t: 14, w: 100, h: 32 },
      { l: 0, t: 51, w: 48, h: 18 },
      { l: 52, t: 51, w: 48, h: 18 },
      { l: 0, t: 74, w: 48, h: 15 },
      { l: 52, t: 74, w: 48, h: 15 },
    ],
  },
  {
    id: 'mobile',
    label: 'Mobile',
    screen: 36,
    blocks: [
      { l: 0, t: 0, w: 100, h: 8 },
      { l: 0, t: 12, w: 100, h: 26 },
      { l: 0, t: 42, w: 100, h: 13 },
      { l: 0, t: 58, w: 100, h: 13 },
      { l: 0, t: 74, w: 100, h: 13 },
      { l: 0, t: 90, w: 100, h: 9 },
    ],
  },
];

/** How long each width is held before it steps to the next. */
const HOLD = 1.7;

const boxStyle = (box: Box): CSSProperties => ({
  left: `${box.l}%`,
  top: `${box.t}%`,
  width: `${box.w}%`,
  height: `${box.h}%`,
});

/** The three device glyphs, drawn rather than imported — each is four lines
    and none of the icon packs already in the bundle has a matched set. */
const DEVICE_PATHS: Record<Stage['id'], string> = {
  desktop: 'M2 4h20v12H2zM9 20h6M12 16v4',
  tablet: 'M5 2h14v20H5zM11 18.5h2',
  mobile: 'M8 2h8v20H8zM11 18.5h2',
};

const ResponsivePlayground = ({ category }: PlaygroundProps) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const screenRef = useRef<HTMLDivElement>(null);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);

  const live = useActiveWhenVisible(cardRef);

  /* Built once, on mount. A `to` tween writes nothing until it runs, so a
     timeline that is created paused — which is every timeline here until the
     card is actually on screen — leaves the markup's own desktop layout
     exactly as the stylesheet painted it. */
  useEffect(() => {
    const stage = stageRef.current;
    const screen = screenRef.current;
    if (!stage || !screen) return undefined;

    const blocks = BLOCK_IDS.map((id) =>
      stage.querySelector<HTMLElement>(`[data-block="${id}"]`)
    ).filter((el): el is HTMLElement => el !== null);

    if (blocks.length !== BLOCK_IDS.length) return undefined;

    const tl = gsap.timeline({
      paused: true,
      repeat: -1,
      defaults: { duration: 0.85, ease: 'power2.inOut' },
    });

    for (const step of STAGES) {
      /* The label row reads off this attribute, so the glyph lights up as
         the frame starts moving rather than when it arrives. */
      tl.call(() => {
        stage.dataset.stage = step.id;
      });
      tl.to(screen, { width: `${step.screen}%` }, '<');
      step.blocks.forEach((box, i) => {
        tl.to(
          blocks[i],
          { left: `${box.l}%`, top: `${box.t}%`, width: `${box.w}%`, height: `${box.h}%` },
          '<'
        );
      });
      /* An empty tween is the cheapest hold there is: no target, no
         property, nothing written for its whole duration. */
      tl.to({}, { duration: HOLD });
    }

    timelineRef.current = tl;

    return () => {
      tl.kill();
      timelineRef.current = null;
      gsap.set([screen, ...blocks], { clearProps: 'all' });
    };
  }, []);

  /* Playing and pausing is a separate effect from building, so a visitor
     scrolling past four times does not rebuild the timeline four times —
     and so the cycle resumes where it stopped rather than snapping back to
     desktop every time the card re-enters the viewport. */
  useEffect(() => {
    const tl = timelineRef.current;
    if (!tl) return;
    if (live) tl.play();
    else tl.pause();
  }, [live]);

  return (
    <article
      className="sk-card sk-card--responsive"
      data-sk="card"
      ref={cardRef}
      aria-labelledby={`sk-title-${category.id}`}
    >
      <div className="sk-card__head">
        <span className="sk-card__index">02</span>
        <h3 className="sk-card__title" id={`sk-title-${category.id}`}>
          {category.title}
        </h3>
        <p className="sk-card__note">{category.description}</p>
      </div>

      <div
        className="sk-play"
        ref={stageRef}
        data-stage="desktop"
        data-cursor="panel"
        role="img"
        aria-label="A page layout rearranging itself from a three-column desktop spread to a two-column tablet grid to a single mobile stack."
      >
        <div className="sk-play__devices" aria-hidden="true">
          {STAGES.map((step) => (
            <span key={step.id} className="sk-play__device" data-device={step.id}>
              <svg viewBox="0 0 24 24" fill="none" focusable="false">
                <path
                  d={DEVICE_PATHS[step.id]}
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <span className="sk-play__device-label">{step.label}</span>
            </span>
          ))}
        </div>

        <div className="sk-play__frame" aria-hidden="true">
          {/* 6px of travel: the frame sits directly over the blocks it
              contains, so anything more reads as the mockup coming loose. */}
          <div className="sk-play__screen" ref={screenRef} data-sk-drift="6">
            <span className="sk-play__chrome">
              <i />
              <i />
              <i />
            </span>
            <div className="sk-play__canvas">
              {BLOCK_IDS.map((id, i) => (
                <span
                  key={id}
                  className="sk-play__block"
                  data-block={id}
                  style={boxStyle(STAGES[0].blocks[i])}
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      <ul className="sk-chips">
        {category.skills.map((skill) => (
          <li
            key={skill.id}
            className="sk-chip"
            data-sk-stagger
            data-cursor="tech"
            style={
              skill.brandColor ? ({ '--accent': skill.brandColor } as CSSProperties) : undefined
            }
          >
            <SkillIcon id={skill.id} className="sk-chip__icon" />
            <span className="sk-chip__name">{skill.name}</span>
            <span className="sk-chip__desc">{skill.description}</span>
          </li>
        ))}
      </ul>
    </article>
  );
};

export default ResponsivePlayground;
