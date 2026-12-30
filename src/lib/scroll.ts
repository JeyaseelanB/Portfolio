/**
 * Lenis-aware scroll helpers. Falls back to native scrolling when Lenis
 * has not booted (SSR, reduced motion, script failure).
 */
import type Lenis from 'lenis';

declare global {
  interface Window {
    __lenis?: Lenis;
  }
}

export const HEADER_OFFSET = 80;

/**
 * Distance from the top of the document to `el`.
 *
 * `el.offsetTop` alone is measured against the nearest positioned ancestor,
 * and every section sits inside a `position: relative` .stack-section wrapper
 * — which made it report ~0 for all of them. Walking the offsetParent chain
 * gives the real document position (and ignores the scroll-linked transforms
 * on those wrappers, which is what we want for a scroll target).
 */
export const getDocumentTop = (el: HTMLElement): number => {
  let top = 0;
  let node: HTMLElement | null = el;
  while (node) {
    top += node.offsetTop;
    node = node.offsetParent as HTMLElement | null;
  }
  return top;
};

/** Scroll target for a section id, header allowance included. */
export const getSectionTop = (id: string): number | null => {
  if (id === 'home') return 0;
  const el = document.getElementById(id);
  if (!el) return null;
  return Math.max(0, getDocumentTop(el) - HEADER_OFFSET);
};

/**
 * `immediate` is for a landing rather than a journey: arriving on `/#skills`
 * should put the reader there, not play a 1.15s glide past three sections
 * they did not ask to see. Everything triggered by a click keeps the glide.
 */
export const scrollToY = (top: number, { immediate = false } = {}): void => {
  const lenis = typeof window !== 'undefined' ? window.__lenis : null;
  if (lenis) {
    lenis.scrollTo(top, immediate ? { immediate: true } : { duration: 1.15 });
    return;
  }
  window.scrollTo({ top, behavior: immediate ? 'auto' : 'smooth' });
};

export const scrollToSection = (id: string): void => {
  if (id === 'home') {
    scrollToY(0);
    return;
  }
  const top = getSectionTop(id);
  if (top === null) return;
  scrollToY(top);
};
