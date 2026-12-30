/* Author: Jeyaseelan B */
'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import gsap from 'gsap';
import SkillIcon from './SkillIcon';
import { useActiveWhenVisible, useMediaQuery } from '../../lib/skillsMotion';
import { PERSON, type SkillCategory } from '../../data/portfolio';

/**
 * The frontend card: six technologies orbiting a disc carrying the initials.
 *
 * ── why the logos are DOM nodes and the orbit is maths ────────────────────
 * The obvious build is one rotating container with the logos pinned around
 * its edge. It is also wrong: rotating the container rotates its children,
 * so every label ends up upside down at the bottom of the circle, and the
 * usual fix — counter-rotating each child — doubles the transform work and
 * still leaves the labels swinging. Here each node's angle is a number, its
 * position is written as a plain translate, and nothing ever rotates. The
 * labels are upright because they were never turned.
 *
 * ── one clock ─────────────────────────────────────────────────────────────
 * The whole thing advances inside a single `gsap.ticker` callback — the same
 * loop Lenis, the pointer store and every tween on the page already share.
 * There is no requestAnimationFrame here, no tween per node, and no React
 * state on the per-frame path: the positions are written straight to the
 * node's `translate` and `scale` properties, so sixty frames a second cost
 * zero renders. Those two rather than `transform` on purpose — see the note
 * at the write itself.
 *
 * The callback is added when the card is on screen and the tab is in front,
 * and removed the moment either stops being true, so this is inert for the
 * entire rest of the page.
 *
 * ── what a visitor gets with none of that ────────────────────────────────
 * On a narrow screen, under reduced motion, and with JavaScript off entirely,
 * the nodes simply sit where their starting angles put them and the list
 * underneath names all six in order. Nothing is hidden behind the animation.
 */

type OrbitProps = { category: SkillCategory };

/** Seconds for one full turn of the outer ring. Slow on purpose. */
const OUTER_PERIOD = 46;

/** The inner ring runs the other way and a little faster, which is what
    keeps any two nodes from staying neighbours for long. */
const INNER_SPEED = -1.38;

/** Inner ellipse, as a fraction of the outer one. */
const INNER_RATIO = 0.56;

/** How much a hovered logo grows. */
const ACTIVE_SCALE = 1.22;

/** Per-frame approach rate for the scale lerp — roughly a 5-frame settle. */
const SCALE_EASE = 0.18;

const TAU = Math.PI * 2;

type OrbitNode = {
  id: string;
  name: string;
  description: string;
  brandColor?: string;
  /** 0 = outer ellipse, 1 = inner. */
  ring: number;
  /** Starting angle in radians. */
  angle: number;
};

/** Live per-node state, held outside React because it changes every frame. */
type NodeRuntime = {
  /** The data id, carried here so the frame loop never has to index back
      into the React array — a node whose ref has not landed yet is skipped,
      and parallel-array indices would silently shift if one ever were. */
  id: string;
  el: HTMLElement;
  line: SVGLineElement | null;
  ring: number;
  phase: number;
  scale: number;
};

const TechnologyOrbit = ({ category }: OrbitProps) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const nodeRefs = useRef<Map<string, HTMLElement>>(new Map());

  const [hovered, setHovered] = useState<string | null>(null);
  /* Tapping pins a technology open. Hover cannot exist on a touch screen, so
     without this the descriptions would be desktop-only content. */
  const [pinned, setPinned] = useState<string | null>(null);
  const activeId = hovered ?? pinned;

  /* The ticker reads this; it must not re-subscribe when the hover changes. */
  const activeRef = useRef<string | null>(null);
  activeRef.current = activeId;

  const live = useActiveWhenVisible(cardRef);
  /* Below this the ellipses are too small to separate six logos, so the
     orbit is drawn parked rather than squeezed. */
  const roomToOrbit = useMediaQuery('(min-width: 560px)');
  const animate = live && roomToOrbit;

  const nodes = useMemo<OrbitNode[]>(
    () =>
      category.skills.map((skill, i) => ({
        id: skill.id,
        name: skill.name,
        description: skill.description,
        brandColor: skill.brandColor,
        /* Alternating rings with a 60 degree step: consecutive technologies
           never share an ellipse, and the two rings are offset from each
           other, so the six are evenly spread at every moment of the cycle
           rather than only at the start. */
        ring: i % 2,
        angle: (i * TAU) / category.skills.length,
      })),
    [category.skills]
  );

  const registerNode = useCallback((id: string, el: HTMLElement | null) => {
    if (el) nodeRefs.current.set(id, el);
    else nodeRefs.current.delete(id);
  }, []);

  useEffect(() => {
    const stage = stageRef.current;
    const svg = svgRef.current;
    if (!stage || !svg) return undefined;

    const runtime: NodeRuntime[] = nodes
      .map((node) => {
        const el = nodeRefs.current.get(node.id);
        if (!el) return null;
        return {
          id: node.id,
          el,
          line: svg.querySelector<SVGLineElement>(`[data-line="${node.id}"]`),
          ring: node.ring,
          phase: node.angle,
          scale: 1,
        };
      })
      .filter((entry): entry is NodeRuntime => entry !== null);

    if (runtime.length === 0) return undefined;

    /* The stage box, cached. `getBoundingClientRect` inside the frame
       callback would force a layout flush sixty times a second for a number
       that only changes when the window does. */
    let cx = 0;
    let cy = 0;
    let outerRx = 0;
    let outerRy = 0;
    let dirty = true;

    const spinner = svg.querySelector<SVGGElement>('[data-orbit-spin]');
    const dash = svg.querySelector<SVGCircleElement>('[data-orbit-dash]');
    const ellipses = Array.from(svg.querySelectorAll<SVGEllipseElement>('[data-orbit-ring]'));

    const measure = (): void => {
      const width = stage.clientWidth;
      const height = stage.clientHeight;
      if (width === 0 || height === 0) return;

      cx = width / 2;
      cy = height / 2;

      /* The pad is read off a real node rather than hardcoded: the node is
         sized with a clamp, so at 560px it is 44px across and at 1440px it
         is 60px, and a fixed number would let it overhang at one end of
         that range and float in from the edge at the other. */
      const sample = runtime[0].el;
      const pad = Math.max(sample.offsetWidth, sample.offsetHeight) / 2 + 10;

      outerRx = Math.max(0, width / 2 - pad);
      outerRy = Math.max(0, height / 2 - pad);

      svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
      for (const ellipse of ellipses) {
        const scale = ellipse.dataset.orbitRing === '1' ? INNER_RATIO : 1;
        ellipse.setAttribute('cx', String(cx));
        ellipse.setAttribute('cy', String(cy));
        ellipse.setAttribute('rx', String(outerRx * scale));
        ellipse.setAttribute('ry', String(outerRy * scale));
      }
      /* The spinning element is a CIRCLE, not one of the ellipses the
         nodes ride. Rotating an ellipse would swing it away from the six
         logos pinned to it; a dashed circle just reads as the dashes
         travelling, which is the effect that was wanted anyway. */
      if (dash) {
        dash.setAttribute('cx', String(cx));
        dash.setAttribute('cy', String(cy));
        dash.setAttribute('r', String(Math.min(outerRx, outerRy) * 0.82));
      }
      if (spinner) spinner.style.transformOrigin = `${cx}px ${cy}px`;

      dirty = false;
    };

    const draw = (): void => {
      if (dirty) measure();
      if (outerRx === 0 && outerRy === 0) return;

      const active = activeRef.current;

      for (const node of runtime) {
        const scale = node.ring === 1 ? INNER_RATIO : 1;
        const rx = outerRx * scale;
        const ry = outerRy * scale;

        const x = cx + Math.cos(node.phase) * rx;
        const y = cy + Math.sin(node.phase) * ry;

        const target = active === node.id ? ACTIVE_SCALE : 1;
        node.scale += (target - node.scale) * SCALE_EASE;

        const left = x - node.el.offsetWidth / 2;
        const top = y - node.el.offsetHeight / 2;
        /* ── why `translate`/`scale` and not `transform` ──────────────────
           Two owners on one CSS property is the bug this avoids, and it
           already happened once: the section's entrance timeline animates
           `y` and `scale`, GSAP composes both into `transform`, and the
           timeline finished LAST — on `transform: matrix(1,0,0,1,0,0)` —
           wiping whatever position this loop had written.

           Above 560px the next tick restored it a frame later and nothing
           was visible. Below it the orbit is parked, so there was no next
           tick: all six logos sat permanently stacked in the stage's
           top-left corner. Measured at 320px and 480px — six nodes, one
           position.

           Both ends are fixed now. The nodes carry `data-sk-fade`, so the
           entrance only ever animates their opacity; and the position is
           written to `translate` and `scale`, which are their own
           properties, independent of `transform` and composed after it. The
           second half is the one that matters long-term — it means a tween
           added to these nodes later cannot silently take the position
           away. */
        node.el.style.translate = `${left}px ${top}px`;
        node.el.style.scale = String(node.scale);

        if (node.line) {
          node.line.setAttribute('x1', String(cx));
          node.line.setAttribute('y1', String(cy));
          node.line.setAttribute('x2', String(x));
          node.line.setAttribute('y2', String(y));
        }
      }
    };

    const tick = (_time: number, delta: number): void => {
      const active = activeRef.current;
      const seconds = Math.min(delta, 50) / 1000;

      for (const node of runtime) {
        /* A hovered technology stops where it is while the rest keep going.
           That is the whole reason each node carries its own phase instead
           of everything reading one shared clock. */
        if (active === node.id) continue;
        const speed = node.ring === 1 ? INNER_SPEED : 1;
        node.phase += (TAU / OUTER_PERIOD) * speed * seconds;
      }

      draw();
    };

    const invalidate = (): void => {
      dirty = true;
      /* When the orbit is parked — a phone, or reduced motion — there is no
         ticker running to notice the flag, so the redraw has to be driven
         from here.

         This is not a nicety: it is the only thing that places the six logos
         at all below 560px. The stylesheet gives the stage its height through
         `aspect-ratio`, and this effect can run before that stylesheet has
         applied to a lazily-loaded chunk — leaving a zero-height box, a
         measurement that correctly refuses to use it, and, without this line,
         nothing afterwards to ask again. The six logos then sit on top of one
         another in the stage's top-left corner for the life of the page. */
      if (!animate) draw();
    };

    const observer = new ResizeObserver(invalidate);
    observer.observe(stage);
    window.addEventListener('resize', invalidate);

    /* Drawn once up front whether or not it is going to move: this is the
       parked layout a reduced-motion visitor and a narrow phone both get,
       and it is also what stops the six logos piling up in the top-left
       corner for the one frame before the first tick. */
    measure();
    draw();

    if (animate) gsap.ticker.add(tick);

    return () => {
      if (animate) gsap.ticker.remove(tick);
      observer.disconnect();
      window.removeEventListener('resize', invalidate);
    };
  }, [nodes, animate]);

  const activeSkill = nodes.find((node) => node.id === activeId) ?? null;

  return (
    <article
      className="sk-card sk-card--orbit"
      data-sk="card"
      data-tone="dark"
      ref={cardRef}
      aria-labelledby={`sk-title-${category.id}`}
    >
      <div className="sk-card__head">
        <span className="sk-card__index">01</span>
        <h3 className="sk-card__title" id={`sk-title-${category.id}`}>
          {category.title}
        </h3>
        <p className="sk-card__note">{category.description}</p>
      </div>

      <div
        className="sk-orbit__stage"
        ref={stageRef}
        data-live={animate ? '' : undefined}
        data-cursor="panel"
      >
        {/* The connectors and the rings. One SVG for the whole stage rather
            than one per node — six `<line>` elements taking two attribute
            writes a frame is nothing, six extra SVG roots would not be. */}
        <svg className="sk-orbit__wires" ref={svgRef} aria-hidden="true" focusable="false">
          <ellipse
            data-orbit-ring="0"
            className="sk-orbit__ring"
            vectorEffect="non-scaling-stroke"
          />
          <ellipse
            data-orbit-ring="1"
            className="sk-orbit__ring sk-orbit__ring--inner"
            vectorEffect="non-scaling-stroke"
          />
          <g data-orbit-spin className="sk-orbit__spin">
            <circle data-orbit-dash className="sk-orbit__dash" vectorEffect="non-scaling-stroke" />
          </g>
          {nodes.map((node) => (
            <line
              key={node.id}
              data-line={node.id}
              className="sk-orbit__wire"
              data-active={activeId === node.id ? '' : undefined}
              vectorEffect="non-scaling-stroke"
            />
          ))}
        </svg>

        <div className="sk-orbit__core" aria-hidden="true">
          <span className="sk-orbit__core-ring" />
          <span className="sk-orbit__core-mark">{PERSON.initials}</span>
        </div>

        {nodes.map((node) => (
          <button
            key={node.id}
            type="button"
            ref={(el) => registerNode(node.id, el)}
            className="sk-orbit__node"
            /* `data-sk-fade`, NOT `data-sk-stagger`: the entrance may fade
               this element in, but it must never animate its position —
               the frame loop above owns that. See the note beside the
               `translate`/`scale` write. */
            data-sk-fade
            data-cursor="tech"
            data-active={activeId === node.id ? '' : undefined}
            /* `--accent` rather than a private token: the page's shared
               cursor reads whatever `--accent` resolves to under the
               pointer, so declaring it here is what turns the cursor the
               technology's own colour without this component knowing the
               cursor exists. */
            style={
              node.brandColor
                ? ({ '--accent': node.brandColor } as CSSProperties)
                : undefined
            }
            onPointerEnter={() => setHovered(node.id)}
            onPointerLeave={() => setHovered(null)}
            onFocus={() => setHovered(node.id)}
            onBlur={() => setHovered(null)}
            onClick={() => setPinned((current) => (current === node.id ? null : node.id))}
            aria-pressed={pinned === node.id}
            aria-describedby={`sk-orbit-readout-${category.id}`}
          >
            <SkillIcon id={node.id} className="sk-orbit__node-icon" />
            <span className="sk-orbit__node-name">{node.name}</span>
          </button>
        ))}
      </div>

      {/* The readout holds its height whether or not anything is hovered, so
          nothing below it moves as the pointer crosses the stage. */}
      <p
        className="sk-orbit__readout"
        id={`sk-orbit-readout-${category.id}`}
        data-filled={activeSkill ? '' : undefined}
      >
        {activeSkill ? (
          <>
            <strong>{activeSkill.name}</strong>
            <span>{activeSkill.description}</span>
          </>
        ) : (
          <span>Hover a logo to read what it does.</span>
        )}
      </p>

      {/* The animation is decoration. This is the content — present in the
          markup, in reading order, with no script required. */}
      <ul className="sk-orbit__list">
        {nodes.map((node) => (
          <li key={node.id} className="sk-orbit__list-item">
            <SkillIcon id={node.id} className="sk-orbit__list-icon" />
            {node.name}
          </li>
        ))}
      </ul>
    </article>
  );
};

export default TechnologyOrbit;
