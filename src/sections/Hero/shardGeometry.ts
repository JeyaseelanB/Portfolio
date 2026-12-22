/* Author: Jeyaseelan B */

/**
 * Geometry for the hero's angular metallic steel structure — a set of
 * irregular polygon panels that tile the hero container exactly:
 *
 *   1. a large upper-left panel whose diagonal edge runs down to the centre,
 *   2. a wide central panel wedged between the upper cuts,
 *   3. a tall right-side panel with a slanted inner edge,
 *   4-6. lower angular panels that intersect the upper ones along the shared
 *        centre vertices rather than meeting at a tidy grid line.
 *
 * Authored in 0-100 percentage space, so the same numbers drive both the SVG
 * overlay and the CSS clip-paths of the scroll-shatter. Helpers below inset a
 * panel (for the narrow inter-panel gap) and round its corners.
 *
 * Used by SteelPanelOverlay (the drawn metallic borders) and HeroShardPiece
 * (the scroll-triggered shatter), so the card always breaks apart exactly
 * along the seams already visible on the steel.
 */

export type Point = [number, number];
export type Poly = Point[];

/**
 * Named vertices of the desktop cut: `t*` sit on the top edge, `r*` on the
 * right, `b*` on the bottom, `l*` on the left, and `p`/`q`/`s` are the
 * interior intersections the panels pinwheel around.
 */
const DESKTOP = {
  t1: 44,
  t2: 70,
  r2: 70,
  b1: 24,
  b2: 66,
  l1: 56,
  p: [38, 42] as Point,
  // `q` is deliberately well left of 68% — the portrait's face sits in the
  // 68-82% band, and three panel borders converge on this vertex, which read
  // as a cluster of lines drawn straight across the subject's face when it
  // was further right. Keeping it left puts the whole face inside panel 3.
  q: [58, 56] as Point,
  s: [32, 72] as Point,
};

/**
 * Mobile keeps the same panel *language* (diagonal upper-left cut, slanted
 * right edge, angular lower intersections) on a tall, narrow box — the
 * desktop numbers would collapse the central wedge into a sliver there.
 */
const MOBILE = {
  // the same rule that places DESKTOP's `q` applies here, but the portrait is
  // centred in a near-square band rather than offset into the right of a
  // landscape plate, so the face sits around x 40-72 / y 25-55. The two upper
  // cuts are pushed out to x 22 and x 84 and both interior vertices dropped
  // below y 60, which puts the whole face inside panel 2 and leaves the lower
  // seams to cross the chest and the laptop instead.
  t1: 22,
  t2: 84,
  r2: 78,
  b1: 20,
  b2: 76,
  l1: 30,
  p: [20, 62] as Point,
  q: [80, 68] as Point,
  s: [16, 80] as Point,
};

export const getPanelGeometry = (isDesktop: boolean) => {
  const g = isDesktop ? DESKTOP : MOBILE;
  const TL: Point = [0, 0];
  const TR: Point = [100, 0];
  const BR: Point = [100, 100];
  const BL: Point = [0, 100];
  const T1: Point = [g.t1, 0];
  const T2: Point = [g.t2, 0];
  const R2: Point = [100, g.r2];
  const B1: Point = [g.b1, 100];
  const B2: Point = [g.b2, 100];
  const L1: Point = [0, g.l1];
  const { p: P, q: Q, s: S } = g;

  // every edge below is shared by exactly two panels (or lies on the
  // container border), so the six panels tile the box with no uncovered
  // region — the visible gaps between them come from insetPoly(), not from
  // holes in the tiling, which is what keeps the scroll-shatter pieces from
  // showing slivers of background through the card at rest
  const panels: Poly[] = [
    [TL, T1, P, L1], // 1 — large upper-left, diagonal edge into the centre
    [T1, T2, Q, P], // 2 — wide central wedge
    [T2, TR, R2, Q], // 3 — tall right-side panel, slanted inner edge
    [L1, P, S, B1, BL], // 4 — lower-left
    [P, Q, B2, B1, S], // 5 — lower-centre, notched against panel 4
    [Q, R2, BR, B2], // 6 — lower-right
  ];

  return { points: { TL, TR, BR, BL, T1, T2, R2, B1, B2, L1, P, Q, S }, panels };
};

/** Signed area x2. Positive = counter-clockwise in the authored coordinates. */
const signedArea2 = (poly: Poly): number =>
  poly.reduce((sum, [x, y], i) => {
    const [nx, ny] = poly[(i + 1) % poly.length];
    return sum + (x * ny - nx * y);
  }, 0);

const intersect = (a: Point, ad: Point, b: Point, bd: Point): Point | null => {
  const denom = ad[0] * bd[1] - ad[1] * bd[0];
  // parallel, or near enough that the miter would shoot off to infinity
  if (Math.abs(denom) < 1e-9) return null;
  const t = ((b[0] - a[0]) * bd[1] - (b[1] - a[1]) * bd[0]) / denom;
  return [a[0] + ad[0] * t, a[1] + ad[1] * t];
};

/**
 * Push every edge of `poly` inward by `d` and re-intersect the offset edges,
 * giving a smaller polygon of the *same* shape — which is how the narrow, even
 * gap between neighbouring panels is produced (both panels sharing a seam give
 * up `d`, so the visible gap reads as 2 x `d`).
 */
export const insetPoly = (poly: Poly, d: number): Poly => {
  const n = poly.length;
  if (n < 3 || d === 0) return poly;
  // inward normal depends on winding; getting this backwards would *grow* the
  // panel over its neighbours instead of opening a gap
  const inward = signedArea2(poly) > 0 ? 1 : -1;

  const lines = poly.map((pt, i) => {
    const next = poly[(i + 1) % n];
    const dx = next[0] - pt[0];
    const dy = next[1] - pt[1];
    const len = Math.hypot(dx, dy) || 1;
    const nx = (-dy / len) * inward;
    const ny = (dx / len) * inward;
    return {
      origin: [pt[0] + nx * d, pt[1] + ny * d] as Point,
      dir: [dx, dy] as Point,
    };
  });

  return poly.map((pt, i) => {
    const prev = lines[(i - 1 + n) % n];
    const cur = lines[i];
    const hit = intersect(prev.origin, prev.dir, cur.origin, cur.dir);
    if (!hit) return cur.origin;
    // clamp the miter: at a very sharp vertex the exact intersection can land
    // far outside the panel, reading as a stray spike on the border
    const spike = Math.hypot(hit[0] - pt[0], hit[1] - pt[1]);
    const limit = d * 3.5;
    if (spike <= limit) return hit;
    const k = limit / spike;
    return [pt[0] + (hit[0] - pt[0]) * k, pt[1] + (hit[1] - pt[1]) * k];
  });
};

/** Scale authored percentage x-coords into a viewBox of `aspect`:1. */
export const scalePoly = (poly: Poly, aspect: number): Poly =>
  poly.map(([x, y]) => [x * aspect, y] as Point);

const fmt = (n: number) => Math.round(n * 1000) / 1000;

/**
 * Path data for `poly` with every corner filleted by a quadratic curve — the
 * panels have to read as machined steel plate, which sharp unfinished SVG
 * corners break instantly. `radius` is clamped per corner to half the shorter
 * adjacent edge, so short edges round smoothly instead of inverting.
 */
export const polyToRoundedPathD = (poly: Poly, radius: number): string => {
  const n = poly.length;
  if (n < 3) return '';

  const corners = poly.map((v, i) => {
    const prev = poly[(i - 1 + n) % n];
    const next = poly[(i + 1) % n];
    const lenPrev = Math.hypot(prev[0] - v[0], prev[1] - v[1]) || 1;
    const lenNext = Math.hypot(next[0] - v[0], next[1] - v[1]) || 1;
    const r = Math.min(radius, lenPrev / 2, lenNext / 2);
    return {
      v,
      a: [
        v[0] + ((prev[0] - v[0]) / lenPrev) * r,
        v[1] + ((prev[1] - v[1]) / lenPrev) * r,
      ] as Point,
      b: [
        v[0] + ((next[0] - v[0]) / lenNext) * r,
        v[1] + ((next[1] - v[1]) / lenNext) * r,
      ] as Point,
    };
  });

  const pt = (p: Point) => `${fmt(p[0])},${fmt(p[1])}`;
  let d = `M${pt(corners[0].b)}`;
  for (let i = 1; i < n; i += 1) {
    const c = corners[i];
    d += ` L${pt(c.a)} Q${pt(c.v)} ${pt(c.b)}`;
  }
  const first = corners[0];
  d += ` L${pt(first.a)} Q${pt(first.v)} ${pt(first.b)} Z`;
  return d;
};

export const polyToClipPath = (poly: Poly): string =>
  `polygon(${poly.map(([x, y]) => `${fmt(x)}% ${fmt(y)}%`).join(', ')})`;

/**
 * CSS `transform-origin` defaults to the centre of the element's own box — but
 * each shard piece's box is the *full* container (clip-path only hides the
 * rest, it doesn't shrink the box), so every piece would rotate around roughly
 * the same shared point near the container's centre, hinging open like book
 * pages sharing a spine. Using each panel's own centroid fixes that.
 */
export const polyToTransformOrigin = (poly: Poly): string => {
  const cx = poly.reduce((sum, [x]) => sum + x, 0) / poly.length;
  const cy = poly.reduce((sum, [, y]) => sum + y, 0) / poly.length;
  return `${fmt(cx)}% ${fmt(cy)}%`;
};
