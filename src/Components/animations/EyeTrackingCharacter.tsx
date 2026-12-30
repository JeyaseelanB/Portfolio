/* Author: Jeyaseelan B */
'use client';

import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { subscribePointer } from '../../lib/pointer';
import { usePointerEffectsEnabled, useReducedMotion } from '../../hooks/useReducedMotion';
import './EyeTrackingCharacter.scss';

export interface EyePosition {
  /** Top-left of the eye capsule, in the 100x100 viewBox. */
  x: number;
  y: number;
}

export interface EyeTrackingCharacterProps {
  /** Body outline, drawn on a 0 0 100 100 box so every number is a percent. */
  body: string;
  /** Fill for the body. A `var()` is fine — these are themed from the host. */
  fill: string;
  /** The two eyes. Order is irrelevant; they move together. */
  eyes: [EyePosition, EyePosition];
  /** Eye capsule size, in viewBox units. */
  eyeWidth?: number;
  eyeHeight?: number;
  /** Max eye travel, in viewBox units. At the hero's ~110px render that is
      roughly 5px, which is the brief's 4-6 band. */
  eyeRange?: number;
  className?: string;
  /** Shifts every float cycle, so two characters on one page never sync. */
  seed?: number;
  /** Shown briefly when the character is clicked. */
  greeting?: string;
}

/* The float. Six cycles whose durations share no common factor, so the pair
   never lands back in phase — and each starts at a negative offset, which has
   them already mid-cycle on the first frame instead of all setting off from
   rest together. Drift is px, not %: a percentage of an element that is itself
   a percentage of the plate would scale the gesture with the viewport, so the
   same motion would read as large on a desktop and invisible on a laptop. */
const FLOAT = {
  y: { amount: 13, duration: 6.1, offset: -2.4 },
  rotation: { amount: 7, duration: 9.7, offset: -5.1 },
  drift: { amount: 6, duration: 8.3, offset: -1.2 },
};

/**
 * One of the two characters that live around the portrait, with eyes that
 * follow the cursor.
 *
 * Structure, and why it is two elements rather than one:
 *
 *   span.deco-char    the float — an infinite y / rotation / x yoyo
 *     svg.deco-char__shape   the hover scale and the click squash
 *       path                 the body
 *       g[data-eyes]         translated toward the cursor every frame
 *
 * Splitting them is not tidiness. The float animates `scale` and `rotation`
 * forever; a hover bounce animating `scale` on the same node would be
 * overwritten by the next frame of the yoyo, and the squash on click would
 * fight it outright. Two elements means two independent transform stacks that
 * multiply instead of collide.
 *
 * The eyes are written as an SVG `transform` ATTRIBUTE rather than a CSS
 * transform. On an SVG child the two are not equivalent everywhere, and the
 * attribute is in user units — the same coordinate system every number in
 * `eyes` is already expressed in, so there is no px-to-viewBox conversion to
 * get wrong when the character is resized by a media query.
 */
const EyeTrackingCharacter = ({
  body,
  fill,
  eyes,
  eyeWidth = 10,
  eyeHeight = 17,
  eyeRange = 4.5,
  className,
  seed = 0,
  greeting = 'Hello!',
}: EyeTrackingCharacterProps) => {
  const rootRef = useRef<HTMLSpanElement>(null);
  const reduced = useReducedMotion();
  const pointerEffects = usePointerEffectsEnabled();

  /* ── the float ─────────────────────────────────────────────────────────
     Its own effect, because it is the one thing here that is NOT gated on
     having a pointer: a touch visitor still gets the drifting characters. */
  useEffect(() => {
    const root = rootRef.current;
    if (!root || reduced) return undefined;

    /* The sign flip and the per-seed duration offsets are what stop the two
       characters reading as one animation applied twice. */
    const flip = seed % 2 === 0 ? 1 : -1;
    const tweens = [
      gsap.to(root, {
        y: FLOAT.y.amount,
        duration: FLOAT.y.duration + seed * 0.7,
        ease: 'sine.inOut',
        repeat: -1,
        yoyo: true,
        delay: FLOAT.y.offset - seed,
      }),
      gsap.to(root, {
        rotation: FLOAT.rotation.amount * flip,
        duration: FLOAT.rotation.duration + seed * 1.3,
        ease: 'sine.inOut',
        repeat: -1,
        yoyo: true,
        delay: FLOAT.rotation.offset - seed,
      }),
      gsap.to(root, {
        x: FLOAT.drift.amount * -flip,
        duration: FLOAT.drift.duration + seed * 0.9,
        ease: 'sine.inOut',
        repeat: -1,
        yoyo: true,
        delay: FLOAT.drift.offset - seed,
      }),
    ];

    /* Off-screen and in a background tab both cost nothing to honour, and
       without them these are three infinite tweens per character running for
       the life of the page. rAF already stops in a hidden tab, so the
       visibility branch is belt and braces — it is here because the brief
       asks for it in as many words, and because pausing explicitly is the
       only version that stays true if these tweens are ever moved off the
       main ticker. */
    const setPaused = (paused: boolean): void => {
      for (const tween of tweens) tween.paused(paused);
    };

    let onScreen = true;
    const sync = (): void => setPaused(!onScreen || document.visibilityState === 'hidden');

    const viewObserver = new IntersectionObserver(
      ([entry]) => {
        onScreen = entry.isIntersecting;
        sync();
      },
      { rootMargin: '150px' }
    );
    viewObserver.observe(root);
    document.addEventListener('visibilitychange', sync);

    return () => {
      viewObserver.disconnect();
      document.removeEventListener('visibilitychange', sync);
      for (const tween of tweens) tween.kill();
      /* Only the float's own properties. `clearProps: 'all'` here would also
         wipe the hover scale the other effect owns, and the two unmount in an
         order nothing guarantees. */
      gsap.set(root, { clearProps: 'x,y,rotation' });
    };
  }, [reduced, seed]);

  /* ── the eyes, the hover and the click ─────────────────────────────── */
  useEffect(() => {
    const root = rootRef.current;
    if (!root || !pointerEffects) return undefined;

    const shape = root.querySelector<SVGSVGElement>('.deco-char__shape');
    const eyeGroup = root.querySelector<SVGGElement>('[data-eyes]');
    const bubble = root.querySelector<HTMLElement>('.deco-char__bubble');
    if (!shape || !eyeGroup) return undefined;

    /* The hero section is the "is the pointer anywhere near me" boundary. It
       is found from the DOM rather than passed in, so this component stays
       usable anywhere without a ref being threaded through two parents. */
    const boundary = root.closest('section') ?? root.parentElement;

    let cx = 0;
    let cy = 0;
    let baseScrollY = 0;
    let dirty = true;
    let onScreen = true;
    let tracking = false;

    const invalidate = (): void => {
      dirty = true;
    };

    const measure = (): void => {
      const rect = root.getBoundingClientRect();
      cx = rect.left + rect.width / 2;
      cy = rect.top + rect.height / 2;
      baseScrollY = window.scrollY;
      dirty = false;
    };

    /* Current and target eye offset, in viewBox units. Interpolated rather
       than set, so the eyes swing rather than snap — which is the whole
       difference between "alive" and "a pair of sliders". */
    let ex = 0;
    let ey = 0;
    let lastWritten = '';

    const unsubscribe = subscribePointer((p) => {
      if (!onScreen) return;
      if (dirty) measure();

      let tx = 0;
      let ty = 0;

      if (tracking && p.inside) {
        const dx = p.x - cx;
        const dy = p.y - (cy - (window.scrollY - baseScrollY));
        const distance = Math.hypot(dx, dy);
        if (distance > 1) {
          /* A unit vector, so the eyes point AT the cursor rather than
             leaning proportionally toward it — that is what makes it read as
             looking. The near-field damp stops them juddering when the cursor
             is right on top of the character and the direction flips every
             few px. */
          const damp = Math.min(1, distance / 40);
          tx = (dx / distance) * eyeRange * damp;
          ty = (dy / distance) * eyeRange * damp;
        }
      }

      ex += (tx - ex) * 0.12;
      ey += (ty - ey) * 0.12;

      const next = `translate(${ex.toFixed(2)} ${ey.toFixed(2)})`;
      /* One string comparison saves an attribute write — and an SVG attribute
         write is a style invalidation, not a cheap property set. Once the eyes
         have settled this costs nothing at all. */
      if (next !== lastWritten) {
        lastWritten = next;
        eyeGroup.setAttribute('transform', next);
      }
    });

    /* Tracking is on only while the pointer is somewhere in the hero. Outside
       it the eyes return to centre, which is what the brief asks for and is
       also the honest behaviour: a character staring at a cursor three
       sections down the page is following something it cannot see. */
    const startTracking = (): void => {
      tracking = true;
      dirty = true;
    };
    const stopTracking = (): void => {
      tracking = false;
    };
    boundary?.addEventListener('pointerenter', startTracking);
    boundary?.addEventListener('pointerleave', stopTracking);

    /* Hover: a bounce up into a slightly larger size. `back.out` overshoots,
       which is the bounce — a plain ease would just be a resize. */
    const onEnter = (): void => {
      gsap.to(shape, { scale: 1.14, duration: 0.5, ease: 'back.out(2.2)', overwrite: 'auto' });
    };
    const onLeave = (): void => {
      gsap.to(shape, { scale: 1, duration: 0.55, ease: 'power2.out', overwrite: 'auto' });
    };

    /* Click: squash, stretch, settle. Three keyframes on one timeline rather
       than three chained tweens, so an impatient second click restarts it
       cleanly instead of queueing a second animation behind the first. */
    const onClick = (): void => {
      gsap
        .timeline({ overwrite: 'auto' })
        .to(shape, { scaleX: 1.28, scaleY: 0.76, duration: 0.12, ease: 'power2.out' })
        .to(shape, { scaleX: 0.86, scaleY: 1.22, duration: 0.14, ease: 'power2.inOut' })
        .to(shape, { scaleX: 1, scaleY: 1, duration: 0.6, ease: 'elastic.out(1, 0.4)' });

      if (bubble) {
        gsap
          .timeline({ overwrite: 'auto' })
          .fromTo(
            bubble,
            { opacity: 0, y: 6, scale: 0.8 },
            { opacity: 1, y: 0, scale: 1, duration: 0.25, ease: 'back.out(2)' }
          )
          .to(bubble, { opacity: 0, y: -6, duration: 0.3, ease: 'power2.in' }, '+=0.9');
      }
    };

    root.addEventListener('pointerenter', onEnter);
    root.addEventListener('pointerleave', onLeave);
    root.addEventListener('click', onClick);

    window.addEventListener('resize', invalidate);
    const resizeObserver = new ResizeObserver(invalidate);
    resizeObserver.observe(root);

    const viewObserver = new IntersectionObserver(
      ([entry]) => {
        onScreen = entry.isIntersecting;
        if (onScreen) dirty = true;
      },
      { rootMargin: '150px' }
    );
    viewObserver.observe(root);

    return () => {
      unsubscribe();
      boundary?.removeEventListener('pointerenter', startTracking);
      boundary?.removeEventListener('pointerleave', stopTracking);
      root.removeEventListener('pointerenter', onEnter);
      root.removeEventListener('pointerleave', onLeave);
      root.removeEventListener('click', onClick);
      window.removeEventListener('resize', invalidate);
      resizeObserver.disconnect();
      viewObserver.disconnect();
      gsap.killTweensOf(shape);
      gsap.set(shape, { clearProps: 'transform' });
      if (bubble) {
        gsap.killTweensOf(bubble);
        gsap.set(bubble, { clearProps: 'all' });
      }
      eyeGroup.removeAttribute('transform');
    };
  }, [eyeRange, pointerEffects]);

  return (
    <span className={`deco-char${className ? ` ${className}` : ''}`} ref={rootRef}>
      <svg
        className="deco-char__shape"
        viewBox="0 0 100 100"
        aria-hidden="true"
        focusable="false"
      >
        <path d={body} fill={fill} />
        {/* The eyes are rounded capsules rather than circles. Two circles read
            as holes punched in a shape; the vertical capsule is what makes the
            same silhouette read as a face. */}
        <g data-eyes>
          {eyes.map((eye) => (
            <rect
              key={`${eye.x}-${eye.y}`}
              x={eye.x}
              y={eye.y}
              width={eyeWidth}
              height={eyeHeight}
              rx={eyeWidth / 2}
              fill="#fff"
            />
          ))}
        </g>
      </svg>
      {greeting && (
        <span className="deco-char__bubble" aria-hidden="true">
          {greeting}
        </span>
      )}
    </span>
  );
};

export default EyeTrackingCharacter;
