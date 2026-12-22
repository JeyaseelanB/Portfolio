/* Author: Jeyaseelan B */
'use client';

import { useLayoutEffect, useRef, useState } from 'react';
import { useIsDesktop } from '../../lib/scrollMotion';
import {
  getPanelGeometry,
  insetPoly,
  polyToRoundedPathD,
  scalePoly,
  type Poly,
} from './shardGeometry';

/**
 * The hero's angular metallic steel structure: six irregular polygon panels
 * drawn over the portrait and smoke, each one a partially transparent glass
 * plate inside a beveled gunmetal border.
 *
 * Every panel is drawn as five stacked passes along the same rounded outline,
 * which is what produces the machined-steel read instead of a flat outline:
 *
 *   1. glass fill          — tinted, low-alpha, so portrait/smoke show through
 *   2. bevel               — a wide dark-chrome stroke forming the border body
 *   3. inner shadow        — a dark stroke set further in, for depth
 *   4. illuminated edge    — a thin silver/blue/red highlight on the lip
 *   5. travelling sheen    — a short bright dash sliding along the border
 *
 * The outline itself is the panel polygon inset by `GAP`, so neighbouring
 * panels leave a narrow dark seam between them (each gives up `GAP`, so the
 * seam reads as 2 x `GAP`) rather than sharing one hard line.
 *
 * Strokes use `vector-effect="non-scaling-stroke"`, and the viewBox is sized to
 * the container's real aspect, because the SVG stretches with
 * `preserveAspectRatio="none"` — without both, the fillets would go elliptical
 * and the horizontal borders would render thicker than the vertical ones.
 *
 * Reused once per piece inside HeroShardPiece for the scroll-triggered
 * shatter, so `idSuffix` keeps each instance's gradient ids unique (duplicate
 * SVG ids are invalid HTML and make `url(#id)` resolve unpredictably).
 */

/**
 * All three are in viewBox units, and the outline below therefore scales a
 * panel into viewBox space *before* insetting and rounding it. Doing it the
 * other way round would apply them in the authored percentage space, where an
 * x unit is `aspect` times wider than a y unit — the seams would come out 2.2x
 * wider than they are tall and the fillets would be visibly elliptical.
 */
/** Half the visible seam width between two neighbouring panels. */
const GAP = 0.3;
/** How far inside the border lip the inner shadow sits. */
const INNER = 0.9;
/** Corner fillet radius. */
const RADIUS = 1.8;

/** Which edge-highlight gradient each panel's lip picks up. */
const EDGE = ['edgeBlue', 'edgeSilver', 'edgeRed', 'edgeSilver', 'edgeRed', 'edgeBlue'];
/** Which glass tint each panel is filled with. */
const GLASS = ['glassTeal', 'glassSteel', 'glassRight', 'glassLower', 'glassCore', 'glassLowerRight'];

const SteelPanelOverlay = ({ idSuffix = '' }: { idSuffix?: string }) => {
  const isDesktop = useIsDesktop(901);
  const svgRef = useRef<SVGSVGElement>(null);

  /* The viewBox has to match the box the SVG is stretched over, because
     `preserveAspectRatio="none"` means any mismatch shears the drawing:
     elliptical fillets, and horizontal seams at a different apparent width
     from the vertical ones.

     This used to be the constant 2.2 (the plate's old fixed aspect) and 0.85
     (the mobile portrait band). The plate now takes whatever shape the
     device leaves it, so the real box is measured instead — the SVG fills
     its own container, so observing itself gives exactly the number the
     viewBox needs on both layouts. The constants stay as the first-paint
     value until the observer reports, which useLayoutEffect does before the
     browser paints. */
  const [aspect, setAspect] = useState(isDesktop ? 2.2 : 0.85);

  useLayoutEffect(() => {
    const el = svgRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;

    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (width <= 0 || height <= 0) return;
      // rounded, so sub-pixel resize noise doesn't re-render six overlays
      // and rebuild thirty paths for a change nobody can see
      const next = Math.round((width / height) * 100) / 100;
      setAspect((current) => (current === next ? current : next));
    });

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const { panels } = getPanelGeometry(isDesktop);

  const id = (name: string) => `${name}${idSuffix}`;
  const ref = (name: string) => `url(#${id(name)})`;

  const outline = (poly: Poly, inset: number) =>
    polyToRoundedPathD(insetPoly(scalePoly(poly, aspect), inset), RADIUS);

  const plates = panels.map((poly, i) => ({
    key: i,
    face: outline(poly, GAP),
    inner: outline(poly, GAP + INNER),
    glass: GLASS[i],
    edge: EDGE[i],
  }));

  return (
    <svg
      ref={svgRef}
      className="steel-panels"
      viewBox={`0 0 ${100 * aspect} 100`}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        {/* glass fills — kept at low alpha throughout so the portrait and the
            crimson backlight stay visible straight through the structure */}
        <linearGradient id={id('glassTeal')} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="rgba(131, 147, 157, 0.2)" />
          <stop offset="48%" stopColor="rgba(7, 51, 46, 0.26)" />
          <stop offset="100%" stopColor="rgba(8, 9, 11, 0.24)" />
        </linearGradient>
        <linearGradient id={id('glassSteel')} x1="10%" y1="0%" x2="70%" y2="100%">
          <stop offset="0%" stopColor="rgba(131, 147, 157, 0.22)" />
          <stop offset="55%" stopColor="rgba(20, 25, 29, 0.2)" />
          <stop offset="100%" stopColor="rgba(8, 9, 11, 0.18)" />
        </linearGradient>
        <linearGradient id={id('glassRight')} x1="100%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="rgba(131, 147, 157, 0.14)" />
          <stop offset="60%" stopColor="rgba(149, 0, 20, 0.1)" />
          <stop offset="100%" stopColor="rgba(8, 9, 11, 0.1)" />
        </linearGradient>
        <linearGradient id={id('glassLower')} x1="0%" y1="0%" x2="60%" y2="100%">
          <stop offset="0%" stopColor="rgba(131, 147, 157, 0.16)" />
          <stop offset="100%" stopColor="rgba(8, 9, 11, 0.3)" />
        </linearGradient>
        <linearGradient id={id('glassCore')} x1="20%" y1="0%" x2="80%" y2="100%">
          <stop offset="0%" stopColor="rgba(131, 147, 157, 0.12)" />
          <stop offset="60%" stopColor="rgba(149, 0, 20, 0.08)" />
          <stop offset="100%" stopColor="rgba(8, 9, 11, 0.12)" />
        </linearGradient>
        <linearGradient id={id('glassLowerRight')} x1="100%" y1="20%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="rgba(131, 147, 157, 0.14)" />
          <stop offset="70%" stopColor="rgba(149, 0, 20, 0.12)" />
          <stop offset="100%" stopColor="rgba(8, 9, 11, 0.22)" />
        </linearGradient>

        {/* the border body: dark chrome rolling into gunmetal */}
        <linearGradient id={id('bevel')} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#252b30" />
          <stop offset="45%" stopColor="#14191d" />
          <stop offset="100%" stopColor="#0a0d10" />
        </linearGradient>

        {/* lip highlights — silver, with a cool blue cast on the upper-left
            panels and a crimson one on the panels facing the backlight */}
        <linearGradient id={id('edgeSilver')} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="rgba(255, 255, 255, 0.85)" />
          <stop offset="50%" stopColor="rgba(131, 147, 157, 0.38)" />
          <stop offset="100%" stopColor="rgba(255, 255, 255, 0.6)" />
        </linearGradient>
        <linearGradient id={id('edgeBlue')} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="rgba(196, 220, 240, 0.78)" />
          <stop offset="55%" stopColor="rgba(78, 110, 140, 0.32)" />
          <stop offset="100%" stopColor="rgba(131, 147, 157, 0.58)" />
        </linearGradient>
        <linearGradient id={id('edgeRed')} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="rgba(255, 36, 59, 0.8)" />
          <stop offset="55%" stopColor="rgba(131, 147, 157, 0.34)" />
          <stop offset="100%" stopColor="rgba(149, 0, 20, 0.7)" />
        </linearGradient>

        {/* the travelling reflection: a soft white core fading at both ends, so
            the dash reads as a glint sliding along the steel rather than a
            segment switching on and off */}
        <linearGradient id={id('sheen')} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="rgba(255, 255, 255, 0)" />
          <stop offset="50%" stopColor="rgba(255, 255, 255, 0.95)" />
          <stop offset="100%" stopColor="rgba(255, 255, 255, 0)" />
        </linearGradient>
      </defs>

      {plates.map((plate) => (
        <g className="steel-panels__plate" key={plate.key}>
          <path d={plate.face} fill={ref(plate.glass)} />
          <path
            className="steel-panels__bevel"
            d={plate.face}
            fill="none"
            stroke={ref('bevel')}
            vectorEffect="non-scaling-stroke"
          />
          <path
            className="steel-panels__inner"
            d={plate.inner}
            fill="none"
            vectorEffect="non-scaling-stroke"
          />
          <path
            className="steel-panels__edge"
            d={plate.face}
            fill="none"
            stroke={ref(plate.edge)}
            vectorEffect="non-scaling-stroke"
          />
          <path
            className="steel-panels__sheen"
            d={plate.face}
            fill="none"
            stroke={ref('sheen')}
            pathLength={100}
            vectorEffect="non-scaling-stroke"
            style={{ animationDelay: `${plate.key * 1.3}s` }}
          />
        </g>
      ))}
    </svg>
  );
};

export default SteelPanelOverlay;
