/* Author: Jeyaseelan B */

/**
 * Scroll lock for the opening animation and the mobile navigation drawer,
 * Lenis-aware with a native fallback.
 *
 * Why this does NOT set `overflow: hidden`
 * ----------------------------------------
 * The usual lock is `html { overflow: hidden }`. On Windows Chrome that removes
 * the classic scrollbar, which widens the viewport by ~15px for as long as the
 * lock is held. Every rect measured during the lock is then taken against a
 * viewport that is about to get narrower again, so a centred element is ~7px
 * off its mark and the whole page shifts sideways on release. Since this lock
 * exists specifically to hold the page still *while rects are being measured*,
 * that is the one failure mode it cannot have. Preventing the input events
 * instead leaves layout completely untouched.
 *
 * Lenis already calls preventDefault on wheel and touch while it owns the
 * scroll, so `lenis.stop()` covers those. What it does not cover is the
 * keyboard, and it does not exist at all when the visitor prefers reduced
 * motion (SmoothScroll returns early) or when the chunk failed to load. The
 * listeners below are what make the lock the same lock in all three cases.
 *
 * `window.__lenis` is declared in src/lib/scroll.ts.
 */

/** Keys the browser scrolls with. Space is both ' ' and the legacy 'Spacebar'. */
const SCROLL_KEYS = new Set([
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'PageUp',
  'PageDown',
  'Home',
  'End',
  ' ',
  'Spacebar',
]);

const isTypingTarget = (target: EventTarget | null): boolean => {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  return target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT';
};

/**
 * Regions the lock deliberately lets through.
 *
 * A lock that cancels every wheel and every touchmove on the window also
 * cancels them inside whatever panel is the reason the lock is held — and the
 * navigation drawer has to scroll on a landscape phone, where its six links
 * and two buttons need ~460px and the panel has 360.
 *
 * `data-lenis-prevent` is Lenis's own attribute for "this box owns its own
 * scrolling, keep your hands off it", and it is the right selector here
 * because it is the same claim: a box the page's scroll machinery must not
 * speak for. Honouring one attribute in both places means a panel cannot end
 * up exempt from Lenis but not from the lock, which is a state that looks
 * fine until someone holds a lock. `data-scroll-locked-allow` is accepted
 * alongside it for anything that needs the lock exemption without Lenis
 * having an opinion.
 *
 * `overscroll-behavior: contain` on the element itself is the other half:
 * it stops a flick that reaches the end of the panel from chaining out to
 * the page the lock is there to protect.
 */
const ALLOW_SELECTOR = '[data-lenis-prevent], [data-scroll-locked-allow]';

const insideAllowedRegion = (target: EventTarget | null): boolean =>
  target instanceof Element && target.closest(ALLOW_SELECTOR) !== null;

const preventEvent = (event: Event): void => {
  if (insideAllowedRegion(event.target)) return;
  if (event.cancelable) event.preventDefault();
};

const preventScrollKeys = (event: KeyboardEvent): void => {
  // Never swallow a space inside a field — the lock must not break typing even
  // though nothing on the page is focusable while it is held.
  if (isTypingTarget(event.target)) return;
  /* A button's click is the DEFAULT ACTION of the space keydown, so cancelling
     the key cancels the activation. Blocking space is only ever meant to stop
     the page paging down, and that only happens when the scroll container
     itself has focus — anything activatable keeps its key. Without this, every
     button and link on the page is dead to the keyboard for as long as a lock
     is held. */
  const el = event.target instanceof Element ? event.target : null;
  if (
    event.key === ' ' &&
    el?.closest('button, [role="button"], a[href], summary, label, [tabindex]')
  ) {
    return;
  }
  if (SCROLL_KEYS.has(event.key)) event.preventDefault();
};

/** Ref-counted so two overlapping locks cannot release each other's. */
let holders = 0;
let teardown: (() => void) | null = null;

const engage = (toTop: boolean): void => {
  const root = document.documentElement;
  const lenis = window.__lenis;

  /* `force` is required: a stopped Lenis ignores scrollTo without it, and we
     may be re-locking after a soft navigation that left an offset behind.

     Only the overture wants this. A lock held for the mobile navigation
     drawer has to hold the page exactly where the reader left it — jumping
     them to the top of the document to open a menu, and leaving them there
     when they close it, is a worse bug than the one the lock is fixing. */
  if (toTop) {
    if (lenis) lenis.scrollTo(0, { immediate: true, force: true });
    else window.scrollTo(0, 0);
  }
  lenis?.stop();

  const previousRestoration = history.scrollRestoration;
  // Without this, a reload part-way down the page restores that offset under a
  // fixed overture — the name animates to a hero that is already off-screen.
  // Only meaningful for the lock that also parks at the top; a drawer lock
  // leaves the browser's own restoration alone.
  try {
    if (toTop) history.scrollRestoration = 'manual';
  } catch {
    /* Safari in some embedded contexts; the lock still works without it. */
  }

  window.addEventListener('wheel', preventEvent, { passive: false });
  window.addEventListener('touchmove', preventEvent, { passive: false });
  window.addEventListener('keydown', preventScrollKeys);
  // Pairs with `:root[data-scroll-locked] { touch-action: none }` so mobile
  // never depends on the touchmove handler winning a race with the compositor.
  root.setAttribute('data-scroll-locked', '');

  teardown = () => {
    window.removeEventListener('wheel', preventEvent);
    window.removeEventListener('touchmove', preventEvent);
    window.removeEventListener('keydown', preventScrollKeys);
    root.removeAttribute('data-scroll-locked');
    try {
      if (toTop) history.scrollRestoration = previousRestoration;
    } catch {
      /* as above */
    }
    window.__lenis?.start();
  };
};

export interface LockScrollOptions {
  /**
   * Park the page at the top before locking. True for the opening overture,
   * which measures rects against a viewport that must not move; false for the
   * navigation drawer, which has to hold the reader's place.
   */
  toTop?: boolean;
}

/**
 * Locks scrolling and returns an idempotent release.
 *
 * Call the release as many times as you like from as many places as you like —
 * that is the point. The overture calls it from the timeline's onComplete, from
 * the GSAP context cleanup, from a watchdog timer and from `pagehide`, and
 * exactly one of those does the work.
 */
export const lockScroll = ({ toTop = true }: LockScrollOptions = {}): (() => void) => {
  if (typeof window === 'undefined') return () => {};

  holders += 1;
  if (holders === 1) engage(toTop);

  let released = false;
  return () => {
    if (released) return;
    released = true;
    holders = Math.max(0, holders - 1);
    if (holders === 0) {
      teardown?.();
      teardown = null;
    }
  };
};

/* `releaseAllScrollLocks` used to sit here — "the last-resort path, for
   `pagehide`", except there was no `pagehide` handler anywhere in the project
   and nothing had ever imported it. It was written for the old opening
   overture, which held a lock across its whole timeline and had four ways to
   end; the only lock left is the navigation drawer's, and that one is released
   by the effect cleanup that engaged it, so React unmounting the header covers
   every exit including a route change and a bfcache eviction. A documented
   safety valve nothing is plumbed to is not a safety valve. */

export const isScrollLocked = (): boolean => holders > 0;
