/* Author: Jeyaseelan B */
'use client';

import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { subscribePointer } from '../../lib/pointer';
import { usePointerEffectsEnabled } from '../../hooks/useReducedMotion';
import './HeroBackdrop.scss';

/**
 * Everything behind the hero's content: the lighting, the technical grid, the
 * orbital arcs, the oversized outlined word, the crosshairs and the drifting
 * particles.
 *
 * ── one subscription, six layers ────────────────────────────────────────
 * Each layer declares how far it moves with `data-depth`, and ONE pointer
 * subscription drives all of them through pre-compiled `gsap.quickTo` setters.
 * The alternative — a `useMousePosition` per layer, or worse a `useState`
 * holding the cursor position — is a React commit per mouse move for a value
 * only a transform ever reads. See the long note in src/lib/pointer.ts; this
 * component is the reason that module exists in the shape it does.
 *
 * Depths are signed. The grid and the orbits move WITH the cursor and the
 * outlined word moves against it, which is what reads as parallax rather than
 * as a single plane sliding about.
 *
 * ── what is not here ────────────────────────────────────────────────────
 * The cursor's ambient spotlight. That is the shared CursorSpotlight, mounted
 * by Hero itself, because it has to be the first child of the element it
 * lights and this component is not that element.
 *
 * Nothing in here is interactive and nothing in here is content, so the whole
 * subtree is `aria-hidden` and `pointer-events: none`.
 */

/** Peak travel in px at the viewport edge, per layer. Signed: see above. */
const DEPTHS: Record<string, number> = {
  grid: 14,
  orbits: 26,
  word: -18,
  crosshairs: 20,
  particles: 34,
};

/**
 * The particles, as fixed percentages.
 *
 * Deliberately a written-down table rather than `Math.random()`. The page is
 * mounted with `ssr: false` so there is no hydration mismatch to fear, but a
 * random field has to be re-rolled to be judged and cannot be adjusted — and
 * two of these are placed specifically to avoid the headline's measure. The
 * `d` is the animation duration in seconds and `t` its negative delay, which
 * is what desynchronises the float without needing a keyframe set each.
 */
const PARTICLES = [
  { x: 8, y: 18, s: 2, d: 13, t: -2 },
  { x: 17, y: 72, s: 3, d: 17, t: -7 },
  { x: 27, y: 34, s: 2, d: 15, t: -11 },
  { x: 36, y: 88, s: 2, d: 19, t: -4 },
  { x: 44, y: 12, s: 3, d: 14, t: -9 },
  { x: 53, y: 62, s: 2, d: 18, t: -1 },
  { x: 61, y: 26, s: 2, d: 16, t: -13 },
  { x: 68, y: 80, s: 3, d: 21, t: -6 },
  { x: 76, y: 44, s: 2, d: 15, t: -3 },
  { x: 83, y: 16, s: 2, d: 20, t: -15 },
  { x: 89, y: 68, s: 3, d: 17, t: -8 },
  { x: 95, y: 36, s: 2, d: 14, t: -12 },
];

/** Grid intersections to mark, as percentages. Four, no more — these are a
    draughting annotation, and a page covered in them is a cutting mat. */
const CROSSHAIRS = [
  { x: 12, y: 30 },
  { x: 47, y: 84 },
  { x: 72, y: 20 },
  { x: 92, y: 58 },
];

const HeroBackdrop = () => {
  const rootRef = useRef<HTMLDivElement>(null);
  const pointerEffects = usePointerEffectsEnabled();

  useEffect(() => {
    const root = rootRef.current;
    if (!root || !pointerEffects) return undefined;

    const layers = Array.from(root.querySelectorAll<HTMLElement>('[data-depth]'));
    if (layers.length === 0) return undefined;

    /* A setter pair per layer, built once. `quickTo` compiles the property
       write ahead of time, so a frame costs two function calls per layer
       rather than two tween allocations. The durations are long and the ease
       is heavy: background that keeps up with the cursor reads as attached to
       it, and the whole point of these layers is that they are far away. */
    const setters = layers.map((layer) => {
      const depth = DEPTHS[layer.dataset.depth ?? ''] ?? 0;
      return {
        depth,
        x: gsap.quickTo(layer, 'x', { duration: 1.1, ease: 'power3.out' }),
        y: gsap.quickTo(layer, 'y', { duration: 1.1, ease: 'power3.out' }),
      };
    });

    /* Off-screen the subscription keeps firing but writes nothing: the hero
       is the first screen, so by the time a visitor is three sections down
       this would otherwise still be animating six layers nobody can see. */
    let visible = true;
    const unsubscribe = subscribePointer((p) => {
      if (!visible) return;
      for (const setter of setters) {
        setter.x(p.nx * setter.depth);
        setter.y(p.ny * setter.depth);
      }
    });

    const viewObserver = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
      },
      { rootMargin: '120px' }
    );
    viewObserver.observe(root);

    return () => {
      unsubscribe();
      viewObserver.disconnect();
      gsap.killTweensOf(layers);
      gsap.set(layers, { clearProps: 'x,y' });
    };
  }, [pointerEffects]);

  return (
    <div className="hero-backdrop" data-hero="backdrop" ref={rootRef} aria-hidden="true">
      {/* The lighting. Two slow radial washes on their own element so the
          gradient is rasterised once and the drift below is a compositor
          transform rather than a repaint of a full-screen gradient. */}
      <div className="hero-backdrop__lighting" />

      {/* The technical grid. Masked radially so it is densest behind the
          composition and gone by the edges — an edge-to-edge grid reads as
          graph paper and competes with the type for every line of the
          headline. */}
      <div className="hero-backdrop__grid" data-depth="grid" />

      {/* The orbital arcs, centred on the portrait stage rather than on the
          section: they are the rings the portrait sits inside, continued out
          past the edge of the screen. `vector-effect` keeps every stroke a
          true hairline through the viewBox scaling. */}
      <svg
        className="hero-backdrop__orbits"
        data-depth="orbits"
        viewBox="0 0 1000 1000"
        preserveAspectRatio="xMidYMid slice"
        focusable="false"
      >
        <g fill="none" stroke="currentColor" vectorEffect="non-scaling-stroke">
          <circle cx="760" cy="430" r="250" strokeWidth="1" opacity="0.5" />
          <circle cx="760" cy="430" r="390" strokeWidth="1" opacity="0.32" />
          <circle
            cx="760"
            cy="430"
            r="540"
            strokeWidth="1"
            strokeDasharray="3 11"
            opacity="0.4"
          />
          <circle cx="760" cy="430" r="690" strokeWidth="1" opacity="0.16" />
        </g>
      </svg>

      {/* The oversized outlined word. `DEVELOPER` rather than the name: the
          name is already the first thing the eyebrow says, and the previous
          hero's giant JEYASEELAN is exactly the layout this replaces. It
          bleeds off the left edge on purpose — a background word that fits
          inside the screen reads as a heading nobody styled. */}
      <div className="hero-backdrop__word" data-depth="word">
        <span>DEVELOPER</span>
      </div>

      {/* Draughting marks at four grid intersections. */}
      <div className="hero-backdrop__crosshairs" data-depth="crosshairs">
        {CROSSHAIRS.map((mark) => (
          <span
            key={`${mark.x}-${mark.y}`}
            className="hero-backdrop__crosshair"
            style={{ left: `${mark.x}%`, top: `${mark.y}%` }}
          />
        ))}
      </div>

      <div className="hero-backdrop__particles" data-depth="particles">
        {PARTICLES.map((particle) => (
          <span
            key={`${particle.x}-${particle.y}`}
            className="hero-backdrop__particle"
            style={{
              left: `${particle.x}%`,
              top: `${particle.y}%`,
              width: particle.s,
              height: particle.s,
              animationDuration: `${particle.d}s`,
              animationDelay: `${particle.t}s`,
            }}
          />
        ))}
      </div>
    </div>
  );
};

export default HeroBackdrop;
