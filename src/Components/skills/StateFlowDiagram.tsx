/* Author: Jeyaseelan B */
'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import gsap from 'gsap';
import SkillIcon from './SkillIcon';
import { useActiveWhenVisible } from '../../lib/skillsMotion';
import type { SkillCategory } from '../../data/portfolio';

/**
 * The state card: what actually happens between a click and a repaint.
 *
 * ── the one thing this diagram must not say ──────────────────────────────
 * Almost every "state management" graphic draws Redux and the Context API as
 * two stages of one pipeline, which is simply not true — they are two
 * answers to the same question, and an application picks one. So the flow
 * forks: a user action splits into either branch, the fork is marked OR, and
 * the two rejoin at the components. Hovering a branch runs a packet down
 * that branch alone.
 *
 * ── why it is SVG all the way down ───────────────────────────────────────
 * The first build put HTML nodes on top of an SVG of connectors, which looks
 * right until the card is 300px wide instead of 430 and the two coordinate
 * systems drift apart by a few pixels — connectors that no longer touch the
 * boxes they connect. One viewBox means the whole drawing scales as a single
 * object and the lines land on the nodes at every width.
 *
 * The packets move by `getPointAtLength`, which is the path's own geometry —
 * no plugin, and no second copy of the curve to keep in step with the first.
 */

type StateFlowProps = { category: SkillCategory };

/** The drawing's own coordinate space. Everything below is in these units. */
const VIEW_W = 340;
const VIEW_H = 266;

type FlowNode = {
  id: string;
  label: string;
  caption: string;
  explain: string;
  x: number;
  y: number;
  w: number;
  h: number;
  /** Connectors lit while this node is active. */
  highlights: string[];
  /** Connectors a packet runs down when this node is hovered. */
  pulses: string[];
  brandColor?: string;
};

const NODE_H = 42;

const NODES: FlowNode[] = [
  {
    id: 'action',
    label: 'User action',
    caption: 'click · submit · route',
    explain: 'Something the reader does. The only thing that ever starts a state change.',
    x: 95,
    y: 4,
    w: 150,
    h: NODE_H,
    highlights: ['in-redux', 'in-context'],
    pulses: ['in-redux', 'in-context'],
  },
  {
    id: 'redux',
    label: 'Redux / Toolkit',
    caption: 'one shared store',
    explain:
      'A single predictable store, updated through slices and reducers. Used where several distant parts of an application read the same state.',
    x: 4,
    y: 110,
    w: 152,
    h: NODE_H,
    highlights: ['in-redux', 'out-redux'],
    pulses: ['out-redux'],
    brandColor: '#764ABC',
  },
  {
    id: 'context',
    label: 'Context API',
    caption: 'provider + hook',
    explain:
      "React's own answer, and the alternative to the store beside it — not a stage after it. Right where a full store would be more than the application needs.",
    x: 184,
    y: 110,
    w: 152,
    h: NODE_H,
    highlights: ['in-context', 'out-context'],
    pulses: ['out-context'],
    brandColor: '#61DAFB',
  },
  {
    id: 'ui',
    label: 'UI components',
    caption: 'render from state',
    explain:
      'Components re-render from the new state. One source of truth either way — which is the whole point of picking one of the two above.',
    x: 95,
    y: 216,
    w: 150,
    h: NODE_H,
    highlights: ['out-redux', 'out-context'],
    pulses: ['out-redux', 'out-context'],
  },
];

/**
 * The four connectors, with 8-unit rounded elbows.
 *
 * None of this drawing uses `vector-effect: non-scaling-stroke`, and that is
 * a correctness constraint rather than a style choice. The entrance draws
 * each connector by setting `stroke-dasharray` to the path's
 * `getTotalLength()` — a length in USER units. A non-scaling stroke resolves
 * its dash pattern in SCREEN pixels instead, so in a cell where the viewBox
 * is scaled up by 1.4 the dash covered only the first 70% of the path and
 * every connector stopped short of the arrowhead it was pointing at. Letting
 * the stroke scale with the rest of the drawing puts both measurements in
 * the same space, which is also what keeps the line weights consistent with
 * the node outlines at every width.
 *
 * `in-*` runs from the action node down to a branch; `out-*` from a branch
 * down to the components. The packets read these same strings, so the line
 * a packet travels is by construction the line that is drawn.
 */
const CONNECTORS: { id: string; d: string }[] = [
  { id: 'in-redux', d: 'M170 46 L170 70 Q170 78 162 78 L88 78 Q80 78 80 86 L80 110' },
  { id: 'in-context', d: 'M170 46 L170 70 Q170 78 178 78 L252 78 Q260 78 260 86 L260 110' },
  { id: 'out-redux', d: 'M80 152 L80 176 Q80 184 88 184 L162 184 Q170 184 170 192 L170 216' },
  { id: 'out-context', d: 'M260 152 L260 176 Q260 184 252 184 L178 184 Q170 184 170 192 L170 216' },
];

/** Where a connector lands, so the arrowhead sits on the node edge. */
const ARROWS: { x: number; y: number }[] = [
  { x: 80, y: 110 },
  { x: 260, y: 110 },
  { x: 170, y: 216 },
];

/** Seconds a packet takes to cover one connector. */
const PACKET_LEG = 1.05;

const StateFlowDiagram = ({ category }: StateFlowProps) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const ambientRef = useRef<gsap.core.Timeline | null>(null);
  /** Which branch the ambient packet is currently using. Read inside the
      timeline, so it must not be React state. */
  const branchRef = useRef<'redux' | 'context'>('redux');
  const preferredRef = useRef<'redux' | 'context' | null>(null);

  const [hovered, setHovered] = useState<string | null>(null);
  const [pinned, setPinned] = useState<string | null>(null);
  const activeId = hovered ?? pinned;
  const activeNode = NODES.find((node) => node.id === activeId) ?? null;

  const live = useActiveWhenVisible(cardRef);

  /** Moves one packet to a fraction along one connector. */
  const place = (svg: SVGSVGElement, pathId: string, t: number, packetId: string): void => {
    const path = svg.querySelector<SVGPathElement>(`[data-path="${pathId}"]`);
    const packet = svg.querySelector<SVGCircleElement>(`[data-packet="${packetId}"]`);
    if (!path || !packet) return;
    const point = path.getPointAtLength(path.getTotalLength() * t);
    packet.setAttribute('cx', String(point.x));
    packet.setAttribute('cy', String(point.y));
  };

  /* ── the ambient loop ─────────────────────────────────────────────────
     One packet, running the whole route, alternating branches each pass so
     the drawing keeps making its point: either path carries the same trip. */
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return undefined;

    const packet = svg.querySelector<SVGCircleElement>('[data-packet="ambient"]');
    if (!packet) return undefined;

    const proxy = { t: 0 };

    const tl = gsap.timeline({ paused: true, repeat: -1, repeatDelay: 0.9 });

    tl.call(() => {
      /* A hovered branch takes over at the top of a cycle rather than
         mid-flight — switching paths halfway through teleports the packet
         across the card, which reads as a glitch and not as a response. */
      branchRef.current = preferredRef.current ?? (branchRef.current === 'redux' ? 'context' : 'redux');
      svg.dataset.branch = branchRef.current;
    });
    tl.set(packet, { opacity: 1 });
    tl.fromTo(
      proxy,
      { t: 0 },
      {
        t: 1,
        duration: PACKET_LEG,
        ease: 'power1.inOut',
        onUpdate: () => place(svg, `in-${branchRef.current}`, proxy.t, 'ambient'),
      }
    );
    tl.fromTo(
      proxy,
      { t: 0 },
      {
        t: 1,
        duration: PACKET_LEG,
        ease: 'power1.inOut',
        onUpdate: () => place(svg, `out-${branchRef.current}`, proxy.t, 'ambient'),
      }
    );
    tl.set(packet, { opacity: 0 });

    ambientRef.current = tl;

    return () => {
      tl.kill();
      ambientRef.current = null;
    };
  }, []);

  useEffect(() => {
    const tl = ambientRef.current;
    if (!tl) return;
    if (live) tl.play();
    else tl.pause();
  }, [live]);

  /* ── the hover pulse ──────────────────────────────────────────────────
     A one-shot packet down whichever connectors the hovered node owns. It
     uses its own circle, so it never fights the ambient one for a position. */
  const pulse = (pathIds: string[]): void => {
    const svg = svgRef.current;
    if (!svg || !live) return;

    const packet = svg.querySelector<SVGCircleElement>('[data-packet="pulse"]');
    if (!packet) return;

    const pathId = pathIds[0];
    const proxy = { t: 0 };
    gsap.killTweensOf(packet);
    gsap.to(packet, { opacity: 1, duration: 0.15 });
    gsap.to(proxy, {
      t: 1,
      duration: 0.8,
      ease: 'power2.out',
      onUpdate: () => place(svg, pathId, proxy.t, 'pulse'),
      onComplete: () => gsap.to(packet, { opacity: 0, duration: 0.2 }),
    });
  };

  const engage = (node: FlowNode): void => {
    setHovered(node.id);
    if (node.id === 'redux' || node.id === 'context') preferredRef.current = node.id;
    pulse(node.pulses);
  };

  const release = (): void => {
    setHovered(null);
    preferredRef.current = null;
  };

  const connectorActive = (id: string): boolean =>
    activeNode ? activeNode.highlights.includes(id) : false;

  return (
    <article
      className="sk-card sk-card--flow"
      data-sk="card"
      ref={cardRef}
      aria-labelledby={`sk-title-${category.id}`}
    >
      <div className="sk-card__head">
        <span className="sk-card__index">03</span>
        <h3 className="sk-card__title" id={`sk-title-${category.id}`}>
          {category.title}
        </h3>
        <p className="sk-card__note">{category.description}</p>
      </div>

      <div className="sk-flow" data-cursor="panel">
        <svg
          className="sk-flow__svg"
          ref={svgRef}
          viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
          data-branch="redux"
          role="img"
          aria-label="A user action forks into either Redux with Redux Toolkit or the React Context API — one or the other — and both lead to the UI components."
        >
          {CONNECTORS.map((connector) => (
            <path
              key={connector.id}
              data-path={connector.id}
              data-sk-draw
              data-active={connectorActive(connector.id) ? '' : undefined}
              className="sk-flow__wire"
              d={connector.d}
              fill="none"
            />
          ))}

          {ARROWS.map((arrow) => (
            <polygon
              key={`${arrow.x}-${arrow.y}`}
              className="sk-flow__arrow"
              points={`${arrow.x - 4},${arrow.y - 7} ${arrow.x + 4},${arrow.y - 7} ${arrow.x},${arrow.y}`}
            />
          ))}

          {/* The fork marker. It sits ON the connector pair deliberately —
              breaking the line is what turns two parallel paths into a
              choice between them. */}
          <g className="sk-flow__or" aria-hidden="true">
            <rect x="152" y="68" width="36" height="20" rx="6" />
            <text x="170" y="82" textAnchor="middle">
              OR
            </text>
          </g>

          {NODES.map((node) => (
            <g
              key={node.id}
              className="sk-flow__node"
              data-node={node.id}
              data-active={activeId === node.id ? '' : undefined}
              tabIndex={0}
              role="button"
              aria-pressed={pinned === node.id}
              aria-describedby={`sk-flow-readout-${category.id}`}
              data-cursor="tech"
              style={
                node.brandColor ? ({ '--accent': node.brandColor } as CSSProperties) : undefined
              }
              onPointerEnter={() => engage(node)}
              onPointerLeave={release}
              onFocus={() => engage(node)}
              onBlur={release}
              onClick={() => setPinned((current) => (current === node.id ? null : node.id))}
              onKeyDown={(event) => {
                if (event.key !== 'Enter' && event.key !== ' ') return;
                event.preventDefault();
                setPinned((current) => (current === node.id ? null : node.id));
              }}
            >
              {/* The hit area, and nothing else — it is transparent and it is
                  never seen. The drawn box below is 42 units tall, which at
                  the width this card is given on a phone renders at about
                  30px: comfortably under the 44px a fingertip needs, for a
                  control that is the only way to the explanation in the
                  readout.

                  Ten units of padding above and below takes it to 62, which
                  is 44px at that same scale. It cannot collide with anything:
                  the vertical gap between consecutive nodes is 64 units, so
                  two expanded areas still leave 44 between them, and the
                  horizontal gap between the two branch nodes is 28 against 12
                  of padding.

                  `fill: transparent` rather than `fill: none` — `none` is not
                  hit-tested at all, which would make this rect decorative in
                  the one way that matters. */}
              <rect
                className="sk-flow__hit"
                x={node.x - 6}
                y={node.y - 10}
                width={node.w + 12}
                height={node.h + 20}
                rx="12"
              />
              <rect
                className="sk-flow__box"
                x={node.x}
                y={node.y}
                width={node.w}
                height={node.h}
                rx="9"
              />
              <text className="sk-flow__label" x={node.x + node.w / 2} y={node.y + 19} textAnchor="middle">
                {node.label}
              </text>
              <text
                className="sk-flow__caption"
                x={node.x + node.w / 2}
                y={node.y + 32}
                textAnchor="middle"
              >
                {node.caption}
              </text>
            </g>
          ))}

          {/* Two packets: one for the ambient trip, one for the hover pulse.
              Sharing a single circle would make a hover yank the ambient
              packet off its own path mid-flight. */}
          <circle data-packet="ambient" className="sk-flow__packet" r="4" cx="170" cy="46" opacity="0" />
          <circle data-packet="pulse" className="sk-flow__packet sk-flow__packet--pulse" r="4.5" cx="170" cy="46" opacity="0" />
        </svg>

        <p
          className="sk-flow__readout"
          id={`sk-flow-readout-${category.id}`}
          data-filled={activeNode ? '' : undefined}
        >
          {activeNode ? (
            <>
              <strong>{activeNode.label}</strong>
              <span>{activeNode.explain}</span>
            </>
          ) : (
            <span>
              Redux and the Context API are alternatives, not stages — an application picks one.
            </span>
          )}
        </p>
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

export default StateFlowDiagram;
