/* Author: Jeyaseelan B */
'use client';

import { useEffect, useMemo, useRef } from 'react';
import { gsap } from 'gsap';
import { subscribePointer } from '../../lib/pointer';
import { usePointerEffectsEnabled } from '../../hooks/useReducedMotion';
import './InteractiveText.scss';

export interface InteractiveTextProps {
  /** The word. Split per character; spaces stay real spaces, not boxes. */
  text: string;
  /** Applied to the root, which is the element the parent lays out. */
  className?: string;
  /** Max px an individual letter is pushed away from the cursor. 0 = off. */
  repel?: number;
  /** Max px the whole run drifts with the cursor's screen position. 0 = off. */
  parallax?: number;
  /** Cut a circular window of accent-coloured type under the cursor. */
  spotlight?: boolean;
  /** Radius of that window, in px. */
  spotlightRadius?: number;
  /** Suppresses every pointer response without unmounting. */
  disabled?: boolean;
}

/* How far a letter closes the gap to its target each frame. 0.14 settles a
   5px displacement in about a fifth of a second: attached enough to feel
   driven by the cursor, slow enough that the return reads as a glide. */
const LERP = 0.14;
/** Radius of a letter's sensitivity to the cursor, in px. */
const INFLUENCE = 150;

/* Spelled as an escape rather than typed. A literal no-break space in source
   is invisible in every editor and diff, and the one thing it must not be is
   silently "corrected" back to a normal space by a formatter — which would
   collapse every gap in a multi-word run to zero width. */
const CHAR_NBSP = '\u00A0';

/**
 * Oversized type that answers to the pointer.
 *
 * Three effects over one set of character spans:
 *
 *   parallax   the whole run drifts a few px with the cursor's position on
 *              screen, which is what stops the heading reading as a flat
 *              sticker on the page.
 *   repel      each letter is pushed away from the cursor as it passes, by a
 *              few px at most, falling off to nothing within ~150px.
 *   spotlight  a second, accent-coloured copy of the same run sits exactly on
 *              top of the first, masked down to a circle under the cursor —
 *              so the name appears lit in yellow where the pointer is, and is
 *              untouched everywhere else.
 *
 * The spotlight is a MASKED DUPLICATE rather than a colour change on the
 * original, and that is a requirement rather than a preference: the brief asks
 * that the heading's colour never be permanently altered. A duplicate layer
 * has no state to restore — fade its mask radius to zero and the original is,
 * byte for byte, what it always was.
 *
 * ── what this file will not do ───────────────────────────────────────────
 * There is not one `getBoundingClientRect` inside the pointer loop, and that
 * shapes everything below. Measuring twenty letters on every frame of a
 * smooth scroll is ~20 forced layouts per frame, which is the difference
 * between this hero running at 60fps and running at 30.
 *
 * So geometry is cached, and the two things that can invalidate it are
 * handled differently because they cost differently:
 *
 *   resize / font swap / reflow  →  re-measure everything (rare, expensive)
 *   scroll                       →  shift the cached Y by the scroll delta
 *                                   (constant, every frame, free)
 *
 * The run also stops working entirely once it leaves the viewport, via an
 * IntersectionObserver — scrolling down to the rest of the page should not be
 * paying for a heading that is no longer on screen.
 */
const InteractiveText = ({
  text,
  className,
  repel = 0,
  parallax = 0,
  spotlight = false,
  spotlightRadius = 130,
  disabled = false,
}: InteractiveTextProps) => {
  const rootRef = useRef<HTMLSpanElement>(null);
  const pointerEffects = usePointerEffectsEnabled();
  const active = pointerEffects && !disabled && (repel > 0 || parallax > 0 || spotlight);

  /* Split once per string. `Array.from` rather than `split('')` so an accented
     or non-BMP character is never cut in half mid-codepoint. */
  const chars = useMemo(() => Array.from(text), [text]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root || !active) return undefined;

    const letters = Array.from(root.querySelectorAll<HTMLElement>('[data-char]'));
    if (letters.length === 0) return undefined;

    /* One entry per VISUAL character, each holding both layers' spans — the
       base and, when the spotlight is on, its accent twin. They have to move
       as one or the yellow copy drifts out of register with the black one,
       which reads as a printing fault rather than as an effect. */
    type Letter = {
      nodes: HTMLElement[];
      cx: number;
      cy: number;
      x: number;
      y: number;
    };

    const byIndex = new Map<number, Letter>();
    for (const node of letters) {
      const index = Number(node.dataset.index);
      const entry = byIndex.get(index);
      if (entry) entry.nodes.push(node);
      else byIndex.set(index, { nodes: [node], cx: 0, cy: 0, x: 0, y: 0 });
    }
    const group = Array.from(byIndex.values());

    /* Cached geometry, in viewport coordinates as of `baseScrollY`. */
    let rootLeft = 0;
    let rootTop = 0;
    let baseScrollY = 0;
    let dirty = true;
    let visible = true;

    const invalidate = (): void => {
      dirty = true;
    };

    const measure = (): void => {
      const rootRect = root.getBoundingClientRect();
      rootLeft = rootRect.left;
      rootTop = rootRect.top;
      baseScrollY = window.scrollY;
      for (const letter of group) {
        /* The first node of a pair is measured and the pair is in register by
           construction. The rect is read while the letter may be displaced, so
           the displacement is subtracted back out — otherwise every
           measurement chases the offset it just applied. */
        const rect = letter.nodes[0].getBoundingClientRect();
        letter.cx = rect.left + rect.width / 2 - letter.x;
        letter.cy = rect.top + rect.height / 2 - letter.y;
      }
      dirty = false;
    };

    /* ── the spotlight ─────────────────────────────────────────────────── */
    const spot = { r: 0 };
    let spotTween: gsap.core.Tween | null = null;
    const openSpot = (): void => {
      spotTween?.kill();
      spotTween = gsap.to(spot, { r: spotlightRadius, duration: 0.45, ease: 'power3.out' });
    };
    const closeSpot = (): void => {
      spotTween?.kill();
      spotTween = gsap.to(spot, { r: 0, duration: 0.35, ease: 'power2.in' });
    };

    if (spotlight) {
      root.addEventListener('pointerenter', openSpot);
      root.addEventListener('pointerleave', closeSpot);
    }

    /* ── the whole-run drift ───────────────────────────────────────────── */
    const driftX = parallax ? gsap.quickTo(root, 'x', { duration: 0.9, ease: 'power3.out' }) : null;
    const driftY = parallax ? gsap.quickTo(root, 'y', { duration: 0.9, ease: 'power3.out' }) : null;

    let lastR = -1;
    let settled = false;

    const unsubscribe = subscribePointer((p) => {
      if (!visible) return;
      if (dirty) measure();

      /* The scroll correction. Everything cached above was measured at
         `baseScrollY`; one subtraction brings it to now, for any number of
         letters, with no layout read at all. */
      const shift = window.scrollY - baseScrollY;

      if (driftX && driftY) {
        /* Halved vertically. The same amplitude on both axes makes a wide
           headline look like it is swimming — the eye reads vertical movement
           of type as far larger than horizontal. */
        driftX(p.nx * parallax);
        driftY(p.ny * parallax * 0.5);
      }

      if (spotlight) {
        /* In the run's own coordinates: the masked layer is `inset: 0` inside
           this root, so the cached origin plus the scroll delta is exactly the
           mask's origin. The ±6px of parallax drift is deliberately not
           corrected for — against a 130px radius it is invisible, and
           correcting it would cost a layout read every frame to find out where
           the drift currently is. */
        root.style.setProperty('--spot-x', `${p.x - rootLeft}px`);
        root.style.setProperty('--spot-y', `${p.y - rootTop - shift}px`);
        if (spot.r !== lastR) {
          lastR = spot.r;
          root.style.setProperty('--spot-r', `${spot.r}px`);
        }
      }

      if (!repel) return;

      /* The early out. With the cursor elsewhere on the page every letter is
         already home, and the loop below would be twenty style writes a frame
         setting `translate3d(0px, 0px, 0)` on elements that already say
         exactly that. */
      let moving = false;

      for (const letter of group) {
        let tx = 0;
        let ty = 0;

        if (p.inside) {
          const dx = letter.cx - p.x;
          const dy = letter.cy - shift - p.y;
          const distance = Math.hypot(dx, dy);
          /* 150px of influence. Smaller and only the letter directly under the
             cursor reacts, which reads as a glitch; larger and the whole word
             drifts as a block, which is what the parallax above is for and
             does better. */
          if (distance < INFLUENCE && distance > 0.001) {
            const falloff = (1 - distance / INFLUENCE) ** 2;
            tx = (dx / distance) * repel * falloff;
            ty = (dy / distance) * repel * falloff;
          }
        }

        letter.x += (tx - letter.x) * LERP;
        letter.y += (ty - letter.y) * LERP;

        /* A twentieth of a pixel is below what any subpixel renderer will
           show, so anything under it counts as home. Without this the lerp
           asymptotes forever and the early out never engages. */
        if (Math.abs(letter.x) > 0.05 || Math.abs(letter.y) > 0.05) moving = true;
      }

      if (!moving) {
        if (settled) return;
        settled = true;
        for (const letter of group) {
          letter.x = 0;
          letter.y = 0;
          for (const node of letter.nodes) node.style.transform = '';
        }
        return;
      }

      settled = false;
      for (const letter of group) {
        const transform = `translate3d(${letter.x.toFixed(2)}px, ${letter.y.toFixed(2)}px, 0)`;
        for (const node of letter.nodes) node.style.transform = transform;
      }
    });

    window.addEventListener('resize', invalidate);
    /* The hero's type is fluid (a `clamp` on a vw term) and the webfont can
       swap in late, so the letters move without `resize` ever firing. */
    const resizeObserver = new ResizeObserver(invalidate);
    resizeObserver.observe(root);

    /* Off-screen is off. Scrolling down to read the rest of the page should
       not be paying for a heading that left the viewport. The re-measure on
       re-entry is what makes this safe — the cached rects are stale by then. */
    const viewObserver = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        if (visible) dirty = true;
      },
      { rootMargin: '120px' }
    );
    viewObserver.observe(root);

    return () => {
      unsubscribe();
      spotTween?.kill();
      root.removeEventListener('pointerenter', openSpot);
      root.removeEventListener('pointerleave', closeSpot);
      window.removeEventListener('resize', invalidate);
      resizeObserver.disconnect();
      viewObserver.disconnect();
      gsap.killTweensOf(root);
      gsap.set(root, { clearProps: 'transform' });
      root.style.removeProperty('--spot-r');
      for (const node of letters) node.style.transform = '';
    };
  }, [active, parallax, repel, spotlight, spotlightRadius]);

  /* `data-index` rather than DOM order, because the two layers interleave:
     with the spotlight on there are two elements carrying index 4, and both
     the grouping above and the opening timeline's stagger key off this number
     so the twins stay in lockstep. */
  const run = (variant: 'base' | 'accent') => (
    <span
      className={`itext__run${variant === 'accent' ? ' itext__run--accent' : ''}`}
      aria-hidden="true"
    >
      {chars.map((char, index) => (
        <span key={`${variant}-${index}`} className="itext__char" data-char data-index={index}>
          {/* A no-break space, because an inline-block containing a normal one
              collapses to zero width and closes every gap in the string. */}
          {char === ' ' ? CHAR_NBSP : char}
        </span>
      ))}
    </span>
  );

  return (
    <span className={`itext${className ? ` ${className}` : ''}`} ref={rootRef}>
      {run('base')}
      {spotlight && run('accent')}
    </span>
  );
};

export default InteractiveText;
