/**
 * The JavaScript half of the reveal system in src/styles/reveal.scss.
 *
 * One IntersectionObserver for the whole page. It stamps two things on each
 * `[data-reveal]` element the first time it crosses into view — the `data-in`
 * attribute the stylesheet keys off, and a `--rv-d` start delay — and then
 * stops watching it. Nothing here runs per frame, and nothing re-renders.
 */

/** Elements opt in with this attribute; the value picks the animation. */
const SELECTOR = '[data-reveal]';

/** Seconds between two elements that cross into view on the same tick. */
const STEP = 0.06;

/** Delay ceiling. A dense section would otherwise trail seconds behind. */
const MAX_DELAY = 0.6;

/**
 * Row tolerance in px. Elements whose tops fall in the same band are treated
 * as one row and ordered left to right instead of by sub-pixel top.
 */
const ROW_BAND = 8;

/** Reveal below the fold line rather than exactly at it. */
const ROOT_MARGIN = '0px 0px -6% 0px';

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Starts the reveal system and returns a teardown.
 *
 * The `data-rv` flag on <html> is what arms every rule in reveal.scss, and it
 * is set here rather than in the markup on purpose: if this never runs — no
 * JavaScript, or a visitor who has asked for reduced motion — the stylesheet
 * stays inert and the page is simply visible. There is no state in which
 * content is hidden with no code left to reveal it.
 */
export const initReveal = (): (() => void) => {
  if (typeof document === 'undefined' || prefersReducedMotion()) return () => {};

  const root = document.documentElement;
  root.setAttribute('data-rv', '');

  const observer = new IntersectionObserver(
    (entries) => {
      /* Everything that appears on one tick is staggered by where it sits on
         screen, not by DOM order or by whatever order the observer happened
         to report. Tops are bucketed into ROW_BAND bands so a row of cards
         counts as one row even when they are a pixel or two out, then ties
         break left to right. That is what makes a grid read as filling in
         the way you read it rather than all landing at once. */
      const arriving = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => {
          const ar = a.boundingClientRect;
          const br = b.boundingClientRect;
          return (
            Math.round(ar.top / ROW_BAND) - Math.round(br.top / ROW_BAND) || ar.left - br.left
          );
        });

      let index = 0;

      for (const entry of arriving) {
        const el = entry.target as HTMLElement;
        // one-shot: a reveal that replays on every pass reads as a glitch
        observer.unobserve(el);

        const explicit = el.dataset.revealDelay;
        const delay =
          explicit === undefined ? Math.min(index++ * STEP, MAX_DELAY) : Number(explicit) || 0;

        el.style.setProperty('--rv-d', `${delay}s`);
        el.setAttribute('data-in', '');
      }
    },
    { rootMargin: ROOT_MARGIN }
  );

  /** `data-reveal-hold` parks an element — useful while its data is loading. */
  const watch = (el: Element) => {
    if (el.hasAttribute('data-in')) return;
    if (el.hasAttribute('data-reveal-hold')) observer.unobserve(el);
    else observer.observe(el);
  };

  const walk = (node: Node, fn: (el: Element) => void) => {
    if (!(node instanceof Element)) return;
    if (node.matches(SELECTOR)) fn(node);
    node.querySelectorAll(SELECTOR).forEach(fn);
  };

  /* Sections here are lazy chunks behind Suspense, so most `[data-reveal]`
     elements do not exist yet on the first pass — they mount as their chunk
     arrives, which can be well after the visitor has already scrolled to
     them. Without this they would stay at opacity 0 forever. */
  const mutations = new MutationObserver((records) => {
    for (const record of records) {
      if (record.type === 'attributes') {
        if ((record.target as Element).matches(SELECTOR)) watch(record.target as Element);
      } else {
        record.addedNodes.forEach((node) => walk(node, watch));
        record.removedNodes.forEach((node) => walk(node, (el) => observer.unobserve(el)));
      }
    }
  });

  mutations.observe(document.body, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ['data-reveal-hold'],
  });

  walk(document.body, watch);

  return () => {
    mutations.disconnect();
    observer.disconnect();
    root.removeAttribute('data-rv');
  };
};
