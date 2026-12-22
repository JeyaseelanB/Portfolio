/* Author: Jeyaseelan B */
'use client';

import { useEffect, useRef, type MouseEvent, type ReactNode } from 'react';
import { motion, useMotionValue, useSpring } from 'framer-motion';
import { FaArrowRight } from 'react-icons/fa';
import { useHasFinePointer, usePrefersReducedMotion } from '../../lib/scrollMotion';

type ActionButtonProps = {
  href: string;
  variant?: 'primary' | 'outline';
  onClick?: () => void;
  showArrow?: boolean;
  children: ReactNode;
};

/** How far outside the pill the cursor is still "near enough" to pull goo out. */
const FIELD = 120;

/* Drips hung along the pill's lower edge. Each one is a plain circle sitting
   *inside* that edge at rest — invisible, because the goo filter has already
   fused it with the pill silhouette — and the cursor's proximity is what
   walks it down. The filter does the rest: as the circle travels it drags a
   neck behind it, the neck thins, and past a certain length the alpha
   threshold pinches it off into a falling bead. That is the same mechanism
   the cursor blob uses, pointed down instead of sideways. */
const DRIP_COUNT = 5;
/* how sharply a drip stops answering to a cursor that is not above it — at
   1.9 roughly two neighbours react to any one position, so the row sags as a
   curve rather than one drip at a time */
const DRIP_FALLOFF = 1.9;

/**
 * Pill-shaped CTA button used by the hero. `variant` is 'primary' | 'outline'.
 *
 * Two layers of pointer reaction:
 *  - inside the pill, a soft glow blob chases the cursor (spring-lagged, so it
 *    reads as the button's colour melting toward the pointer);
 *  - within FIELD px *outside* the pill, a metaball blob is pulled off the
 *    button's edge toward the cursor. The blob and a silhouette of the pill
 *    share an SVG goo filter, so they fuse into one liquid shape that stretches
 *    and finally snaps as the cursor leaves the field;
 *  - and the same proximity hangs a row of drips off the pill's lower edge,
 *    the ones nearest the cursor sagging furthest, so the button reads as
 *    something molten the pointer is drawing out of it.
 */
const ActionButton = ({
  href,
  variant = 'primary',
  onClick,
  showArrow = false,
  children,
}: ActionButtonProps) => {
  const btnRef = useRef<HTMLAnchorElement>(null);
  const dripsRef = useRef<HTMLSpanElement>(null);
  const reducedMotion = usePrefersReducedMotion();
  const finePointer = useHasFinePointer();
  const interactive = !reducedMotion && finePointer;

  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const glowX = useSpring(mx, { stiffness: 160, damping: 16, mass: 0.4 });
  const glowY = useSpring(my, { stiffness: 160, damping: 16, mass: 0.4 });

  // goo blob: position in button-local px, plus a 0..1 proximity strength
  const blobX = useMotionValue(0);
  const blobY = useMotionValue(0);
  const near = useMotionValue(0);
  // low stiffness on the blob is what makes it lag behind the cursor and read
  // as viscous rather than as a dot glued to the pointer
  const gooX = useSpring(blobX, { stiffness: 110, damping: 14, mass: 0.6 });
  const gooY = useSpring(blobY, { stiffness: 110, damping: 14, mass: 0.6 });
  const gooScale = useSpring(near, { stiffness: 180, damping: 20, mass: 0.5 });

  const trackPointer = (e: MouseEvent<HTMLAnchorElement>) => {
    if (!interactive) return;
    const rect = btnRef.current?.getBoundingClientRect();
    if (!rect) return;
    mx.set(e.clientX - rect.left);
    my.set(e.clientY - rect.top);
  };

  // proximity needs the pointer *outside* the element, so it listens on window
  useEffect(() => {
    if (!interactive) return undefined;

    let frame = 0;
    const onMove = (e: PointerEvent) => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const rect = btnRef.current?.getBoundingClientRect();
        if (!rect) return;

        // shortest distance from the cursor to the pill's bounding box
        const dx = Math.max(rect.left - e.clientX, 0, e.clientX - rect.right);
        const dy = Math.max(rect.top - e.clientY, 0, e.clientY - rect.bottom);
        const dist = Math.hypot(dx, dy);
        const strength = Math.max(0, 1 - dist / FIELD);

        if (strength > 0) {
          const localX = e.clientX - rect.left;
          const localY = e.clientY - rect.top;
          blobX.set(Math.min(Math.max(localX, -FIELD), rect.width + FIELD));
          blobY.set(Math.min(Math.max(localY, -FIELD), rect.height + FIELD));
        }
        // ease the falloff so the blob holds its mass near the button and
        // thins out quickly at the edge of the field, where it snaps
        const pull = strength * strength;
        near.set(pull);

        /* The drips are written as custom properties rather than as motion
           values: five springs per button is five more subscriptions on
           every frame, and a CSS transition on a property the compositor
           already owns gives the same viscous lag for nothing. They are set
           on the wrapper and inherited, so this is one style write per drip
           on a frame the handler is already throttled to. */
        const drips = dripsRef.current;
        if (drips) {
          const frac = rect.width ? (e.clientX - rect.left) / rect.width : 0.5;
          for (let i = 0; i < DRIP_COUNT; i += 1) {
            const center = (i + 0.5) / DRIP_COUNT;
            const weight = Math.max(0, 1 - Math.abs(center - frac) * DRIP_FALLOFF);
            drips.style.setProperty(`--drip-${i}`, (pull * weight).toFixed(3));
          }
        }
      });
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onMove);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [interactive, blobX, blobY, near]);

  return (
    <span className="hero-btn-wrap">
      {interactive && (
        <span className="hero-btn__goo" aria-hidden="true">
          <span className={`hero-btn__goo-pill hero-btn__goo-pill--${variant}`} />
          <motion.span
            className={`hero-btn__goo-blob hero-btn__goo-blob--${variant}`}
            style={{ x: gooX, y: gooY, scale: gooScale }}
          />
          {/* inset to the pill's own box, so a drip's `top: 100%` is the
              pill's lower edge and not the 120px field's */}
          <span ref={dripsRef} className="hero-btn__goo-drips">
            {Array.from({ length: DRIP_COUNT }, (_, i) => (
              <span
                key={i}
                className={`hero-btn__goo-drip hero-btn__goo-drip--${variant}`}
                style={{ left: `${((i + 0.5) / DRIP_COUNT) * 100}%` }}
              />
            ))}
          </span>
        </span>
      )}

      <a
        ref={btnRef}
        href={href}
        className={`hero-btn hero-btn--${variant}`}
        onClick={(e) => {
          e.preventDefault();
          onClick?.();
        }}
        onMouseEnter={trackPointer}
        onMouseMove={trackPointer}
      >
        {interactive && (
          <motion.span className="hero-btn__glow" aria-hidden="true" style={{ x: glowX, y: glowY }} />
        )}
        <span className="hero-btn__shine" aria-hidden="true" />
        <span className="hero-btn__label">{children}</span>
        {showArrow && <FaArrowRight aria-hidden="true" className="hero-btn__icon" />}
      </a>
    </span>
  );
};

export default ActionButton;
