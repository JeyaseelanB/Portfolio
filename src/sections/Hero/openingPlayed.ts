/**
 * "Once per page load" for the hero opening animation.
 *
 * Module scope, deliberately. The three candidates and what each one actually
 * means on this site:
 *
 *  useRef           A ref is per-mount. React 19 Strict Mode unmounts and
 *                   remounts, which hands the second mount a fresh ref, so a
 *                   ref cannot tell "re-render" from "remount" — the exact
 *                   distinction being asked for. Useless here.
 *
 *  sessionStorage   Survives a full reload, which is wrong: the brief is once
 *                   per *page load*, and sessionStorage makes it once per tab,
 *                   for the life of the tab. It also makes the animation
 *                   un-seeable in development without clearing storage.
 *
 *  module scope     Lives exactly as long as the JS realm. A real reload gets a
 *                   new realm and the intro plays; nothing React does gets a
 *                   new realm, so it never replays.
 *
 * The two cases that matter on this site:
 *
 *  Back from /work/[slug]   A next/link return is a client navigation: no
 *                           module re-execution, so the flag holds and the
 *                           intro does not replay. Right behaviour — the
 *                           visitor has already seen it this session.
 *
 *  bfcache restore          A bfcache restore resumes the same realm with the
 *                           page's pixels intact; the module is not re-run, the
 *                           flag is still true, and the intro correctly stays
 *                           down. Were this in sessionStorage the outcome would
 *                           be the same, and were it in a ref the hero would
 *                           re-animate over a page the visitor is already
 *                           looking at.
 *
 * The one cost: a hot-module replacement in `next dev` may re-execute this
 * module and replay the intro while editing the hero. That is a feature when
 * you are building the thing and the reason for the `#opening` escape hatch.
 */

let played = false;

export const openingHasPlayed = (): boolean => {
  if (typeof window === 'undefined') return true;
  // `/#opening` forces a replay without clearing anything — the only way to
  // see the opening again on a client-side return to the home route.
  if (window.location.hash === '#opening') return false;
  return played;
};

export const markOpeningPlayed = (): void => {
  played = true;
};
