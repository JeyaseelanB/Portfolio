/* Author: Jeyaseelan B */
'use client';

import Image from 'next/image';
import { SiNextdotjs, SiReact, SiTypescript } from 'react-icons/si';
import portraitImg from '../../Images/portrait-cutout.webp';
import PortraitParallax from '../../Components/animations/PortraitParallax';
import { HERO } from '../../data/portfolio';
import './HeroPortrait.scss';

/**
 * The portrait: a free-standing cutout standing in front of an orbital stage.
 *
 * ── the crop, and why it was re-measured ────────────────────────────────
 * The source is a 1254x1254 transparent cutout of a man at a MacBook. The
 * window this stage takes out of it was inherited from the rectangular hero
 * that came before, where a narrow column of photograph was all the layout
 * had room for — and inside a circle that window was doing real damage: his
 * arms reach x 96.4% of the source by the foot of the crop and the window
 * stopped at 83.98%, so both sleeves ended on a straight vertical line, and
 * the head came out at 70% of the disc's diameter and sat on top of the
 * rotating band. The window in HeroPortrait.scss was re-measured against the
 * asset's own alpha channel, row by row; that file carries the numbers.
 *
 * The photograph itself is untouched: same asset, no filter on the face, no
 * regeneration. It carries a real alpha channel, so it is simply a person
 * standing in the composition.
 *
 * ── the layer stack, bottom to top ──────────────────────────────────────
 *   __glow     the accent light thrown behind the figure     data-hero="pglow"
 *   __disc     the dark circle the figure stands in front of data-hero="pdisc"
 *   __rings    two hairline circles and the tick marks       data-hero="pring"
 *   __orbit    the rotating DESIGN · DEVELOP · INNOVATE band data-hero="pring"
 *   __cut      the photograph, faded out at its sides and foot
 *     __shift  pointer parallax, tilt and hover zoom
 *       img    the crop, and only the crop
 *   __chips    three floating technology marks               data-hero="pchip"
 *
 * The cutout is above the disc and the rings but has no edge of its own —
 * the mask on __cut dissolves it on every side before it reaches them. So
 * the shoulders pass over the disc's rim low down, where the shirt has
 * almost no opacity left, and nothing is ever sliced against a box. That,
 * plus the asset's real transparency, is why this reads as a person in
 * front of a circle rather than a photograph pasted into one.
 *
 * ── one transform per element ───────────────────────────────────────────
 * Three separate things want to move this picture and each gets its own box,
 * because sharing one means the last writer per frame wins:
 *
 *   .hero-portrait   scroll-linked travel of the whole stage, written by
 *                    useHeroScrollTransition
 *   __shift          the pointer parallax, the tilt and the hover zoom — all
 *                    different GSAP properties, so they compose rather than
 *                    collide
 *   img              the crop, which is a static transform and never animates
 */

/** The ring text's path id. A literal rather than `useId()`: there is exactly
    one hero on the page, and React's generated ids contain colons, which are
    legal in an id but a nuisance everywhere one is referenced. */
const ORBIT_PATH_ID = 'hero-orbit-path';

/**
 * The circle the band is set on, as a path rather than a `<circle>` — only a
 * path can be a `textPath` target. Centre (50, 52) with r 44, drawn as two
 * half-arcs because a full circle cannot be expressed as a single arc.
 *
 * The centre matches the disc's in HeroPortrait.scss. The two are written
 * down twice and have to agree; the alternative is arithmetic in the
 * stylesheet that nothing can check either.
 */
const ORBIT_PATH = 'M 50,52 m -44,0 a 44,44 0 1,1 88,0 a 44,44 0 1,1 -88,0';

/** 2 * pi * 44, the path's own length. `textLength` is set to exactly this
    with `lengthAdjust="spacing"`, which is what makes the band close on
    itself seamlessly instead of leaving a gap or overlapping its own start. */
const ORBIT_LENGTH = 276.46;

/** Three laps of the phrase. Any number works — the fit is handled by
    `textLength` above — but three is what puts the words at a readable size
    for a stage this big. */
const ORBIT_TEXT = HERO.orbitText.repeat(3);

/**
 * The floating technology marks.
 *
 * Positions are percentages of the stage — the mark's top-left corner, and a
 * mark is ~9% of the stage square, so its centre is x+4.5, y+4.5.
 *
 * All three centres sit on the outer ring, r 47.4 about (50, 52). Solving
 * that circle for each y: 30 -> 1.5, 15 -> 80, 74 -> 6. They used to be at
 * 1 / 85 / 4, which put each one a different distance off the ring and made
 * the set read as scattered rather than pinned to it.
 *
 * None of them can reach the face: the widest the photograph gets above
 * y 40% of the stage is x 36-67%, and the float animation is only +/-10px.
 */
const CHIPS = [
  { Icon: SiReact, label: 'React', x: 1.5, y: 30, delay: 0 },
  { Icon: SiTypescript, label: 'TypeScript', x: 80, y: 15, delay: -2.6 },
  { Icon: SiNextdotjs, label: 'Next.js', x: 6, y: 74, delay: -5.2 },
];

const HeroPortrait = ({ interactive }: { interactive: boolean }) => (
  <PortraitParallax
    className="hero-portrait"
    /* 10px and 2.5deg — the middle of the brief's 8-12 and 2-3 bands. There
       is more headroom than the old rectangle had, because nothing is
       registered to this picture's edge any more. */
    shift={10}
    tilt={2.5}
    zoom={1.04}
    /* Held off until the entrance has finished and cleared its inline styles.
       A transform written here mid-flight would compose with the timeline's
       own and land the picture somewhere nobody chose. */
    disabled={!interactive}
    /* Drives the shared cursor's portrait state. On the root so the whole
       stage — rings included — is one hover target. */
    data-cursor="portrait"
  >
    <span className="hero-portrait__glow" data-hero="pglow" aria-hidden="true" />
    <span className="hero-portrait__disc" data-hero="pdisc" aria-hidden="true" />

    {/* The static hairline rings and their quarter ticks. Separate from the
        rotating band so the two can carry different entrance beats and so
        the ticks stay put while the words travel. */}
    <svg
      className="hero-portrait__rings"
      data-hero="pring"
      viewBox="0 0 100 100"
      aria-hidden="true"
      focusable="false"
    >
      <g fill="none" stroke="currentColor" vectorEffect="non-scaling-stroke">
        <circle cx="50" cy="52" r="47.4" strokeWidth="1" opacity="0.45" />
        <circle cx="50" cy="52" r="40.4" strokeWidth="1" strokeDasharray="1.6 3.2" opacity="0.5" />
      </g>
      {/* Four ticks on the outer ring at the quarters — the detail that makes
          the rings read as an instrument face rather than as two circles. */}
      <g fill="currentColor" opacity="0.8">
        <rect x="49.3" y="2.6" width="1.4" height="4" />
        <rect x="49.3" y="97.4" width="1.4" height="4" />
        <rect x="2.6" y="51.3" width="4" height="1.4" />
        <rect x="93.4" y="51.3" width="4" height="1.4" />
      </g>
    </svg>

    {/* The rotating band. Under the cutout in document order, so the head
        occludes it — see the layer note above. */}
    <svg
      className="hero-portrait__orbit"
      data-hero="pring"
      viewBox="0 0 100 100"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <path id={ORBIT_PATH_ID} d={ORBIT_PATH} fill="none" />
      </defs>
      <text className="hero-portrait__orbit-text">
        <textPath
          href={`#${ORBIT_PATH_ID}`}
          startOffset="0"
          textLength={ORBIT_LENGTH}
          lengthAdjust="spacing"
        >
          {ORBIT_TEXT}
        </textPath>
      </text>
    </svg>

    <div className="hero-portrait__cut" data-hero="pcut">
      <div className="hero-portrait__shift" data-parallax-layer data-parallax-zoom>
        <Image
          src={portraitImg}
          /* Empty, deliberately. The <h1> above already names him, and the
             eyebrow says "Hello, I'm Jeyaseelan B" — a filled alt here would
             have a screen reader announce the same person a third time for a
             picture that carries no information the copy has not given. */
          alt=""
          className="hero-portrait__img"
          /* `priority` is the only one of the usual three that still does
             anything: next.config.js sets images.unoptimized, so next/image
             emits a plain <img> with no srcset — which makes `sizes` inert
             and `quality` ignored. This is the LCP element, so the preload
             and fetchpriority="high" that `priority` emits stay. */
          priority
          draggable={false}
        />
      </div>
    </div>

    <ul className="hero-portrait__chips" aria-hidden="true">
      {CHIPS.map(({ Icon, label, x, y, delay }) => (
        <li
          key={label}
          className="hero-portrait__chip"
          data-hero="pchip"
          style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${delay}s` }}
        >
          <Icon />
        </li>
      ))}
    </ul>
  </PortraitParallax>
);

export default HeroPortrait;
