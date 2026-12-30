/**
 * Font-readiness gate for layout-measuring animations.
 *
 * Anything that measures a rect and then animates to it — the hero overture's
 * Flip, in practice — is only correct if the face it measured is the face that
 * finally paints. next/font declares every face with `display: swap`, so the
 * first paint is the metric-adjusted fallback and the real face arrives some
 * frames later. Measure in that window and every number is wrong by a few
 * percent, which on a 150px display line is a visible jump at the end of a
 * 1.2s tween.
 *
 * Two things are load-bearing here and neither is obvious:
 *
 *  1. `document.fonts.ready` only waits for loads that are already *pending*.
 *     A face nothing has requested yet is not pending, so `ready` can resolve
 *     with the face still unloaded. `document.fonts.load()` is what starts the
 *     request; `ready` is what waits for layout to settle afterwards. Both, in
 *     that order.
 *  2. next/font hashes the family name per build (`__Space_Grotesk_a1b2c3`),
 *     so it cannot be written down. The only honest source is the element that
 *     will render the text — ask it what it computed.
 */

/** A face, as `FontFaceSet` wants it described. */
export interface FontFaceSpec {
  family: string;
  weight?: string | number;
  style?: string;
}

/** Families with spaces or punctuation have to be quoted in a font shorthand. */
const quoteFamily = (family: string): string =>
  /^[A-Za-z0-9_-]+$/.test(family) ? family : JSON.stringify(family);

/** First family in a `font-family` stack, unquoted. */
const firstFamily = (stack: string): string | null => {
  const first = stack.split(',')[0]?.trim();
  if (!first) return null;
  return first.replace(/^["']|["']$/g, '') || null;
};

/** `font-style font-weight font-size family` — the shorthand `check`/`load` parse. */
export const fontShorthand = ({ family, weight = 400, style = 'normal' }: FontFaceSpec): string =>
  `${style} ${weight} 1rem ${quoteFamily(family)}`;

/**
 * The face `el` will actually render in, read off the cascade.
 *
 * This is the only way to get a next/font family name at runtime that does not
 * involve guessing the hash. Reading the `--font-display` custom property
 * instead would be a second guess: whether `getPropertyValue` returns a custom
 * property with its inner `var()` already substituted is not consistent across
 * engines, and `fontFamily` on a real element always is.
 */
export const describeRenderedFace = (el: Element): FontFaceSpec | null => {
  const computed = getComputedStyle(el);
  const family = firstFamily(computed.fontFamily);
  if (!family) return null;
  return { family, weight: computed.fontWeight || 400, style: computed.fontStyle || 'normal' };
};

const delay = (ms: number): Promise<void> =>
  new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });

/**
 * Resolves `true` once every spec is loaded and layout has settled, `false` if
 * the cap elapsed first.
 *
 * A `false` is not a failure to handle quietly — the caller is expected to skip
 * the animation and render the finished state. A visitor whose font request has
 * been outstanding for two seconds is on a connection that does not need three
 * more seconds of choreography.
 */
export const waitForFonts = async (
  specs: FontFaceSpec[],
  { timeoutMs = 2000 }: { timeoutMs?: number } = {}
): Promise<boolean> => {
  if (typeof document === 'undefined') return false;
  const faces = document.fonts;
  // No FontFaceSet (very old engines): nothing better to do than proceed.
  if (!faces) return true;
  if (specs.length === 0) return true;

  const shorthands = specs.map(fontShorthand);

  // `check` throws a SyntaxError on a shorthand it cannot parse rather than
  // returning false, which would otherwise take the whole hero down.
  try {
    if (shorthands.every((shorthand) => faces.check(shorthand))) return true;
  } catch {
    return true;
  }

  const loaded = Promise.all(shorthands.map((shorthand) => faces.load(shorthand)))
    .then(() => faces.ready)
    .then(() => true)
    .catch(() => false);

  return Promise.race([loaded, delay(timeoutMs).then(() => false)]);
};
