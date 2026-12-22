'use client';

import { useEffect, useRef } from 'react';
import { usePrefersReducedMotion } from '../../lib/scrollMotion';
import './CursorTrail.scss';

// fire-ember sparkles: hot white/yellow core cooling down to orange and red,
// drifting and flickering like embers rather than drawn strands
const EMBER_SHADES = ['#fff4d6', '#ffd27a', '#ff9f43', '#ff6b35', '#d81e2f'];
const pickColor = () => EMBER_SHADES[Math.floor(Math.random() * EMBER_SHADES.length)];

const MIN_SPAWN_DISTANCE = 3;
const MIN_SPAWN_INTERVAL = 12;
const GRAVITY = 0.012;
const DRAG = 0.985;

/* A phone paints this over a page already running the hero plate, the aurora
   blobs and the sparkle field, on a fraction of the fill rate — so the touch
   build is the same effect at a smaller budget: fewer live embers, fewer per
   spawn, and a tighter glow (shadowBlur is the most expensive thing in the
   draw loop by some distance). */
const TUNING = {
  fine: { max: 160, perSpawn: 4, blur: 10, dprCap: 2 },
  /* dprCap 1 on touch, not 1.75. The canvas is cleared and repainted in full
     on every frame, and on a phone those frames are competing with the
     scroll itself — the scroll-shed embers mean this draws *during* the
     gesture it would otherwise be stealing frames from. At 1.75 the field
     costs three times the fill for sparks a few pixels across. */
  coarse: { max: 70, perSpawn: 3, blur: 6, dprCap: 1 },
};

type Spark = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  decay: number;
  flicker: number;
};

const CursorTrail = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const prefersReducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    if (prefersReducedMotion) return undefined;
    if (typeof window === 'undefined') return undefined;

    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    /* Input type decides what drives the trail, not whether there is one.
       A touch screen has no hover to follow, so the finger stands in for the
       cursor — and that is the only thing that lights an ember. Embers are
       struck at the point of contact and nowhere else. */
    const fine = window.matchMedia('(pointer: fine)').matches;
    const {
      max: MAX_PARTICLES,
      perSpawn: SPARKS_PER_SPAWN,
      blur: SHADOW_BLUR,
      dprCap,
    } = fine ? TUNING.fine : TUNING.coarse;

    const dpr = Math.min(window.devicePixelRatio || 1, dprCap);

    const resize = () => {
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    let particles: Spark[] = [];
    let lastX: number | null = null;
    let lastY: number | null = null;
    let lastSpawnAt = 0;

    // each spark is flung slightly backward off the movement angle, then
    // gravity and drag take over so it arcs and drifts like a fire ember
    const spawn = (x: number, y: number, angle: number, speed: number) => {
      for (let i = 0; i < SPARKS_PER_SPAWN; i += 1) {
        const jitter = (Math.random() - 0.5) * 1.6;
        const a = angle + Math.PI + jitter;
        const velocity = 0.6 + Math.min(speed * 0.04, 2.2) + Math.random() * 1.2;
        particles.push({
          x,
          y,
          vx: Math.cos(a) * velocity + (Math.random() - 0.5) * 0.6,
          vy: Math.sin(a) * velocity - Math.random() * 0.8,
          size: 1 + Math.random() * 2.2,
          color: pickColor(),
          life: 1,
          decay: 0.012 + Math.random() * 0.018,
          flicker: Math.random() * Math.PI * 2,
        });
      }
      while (particles.length > MAX_PARTICLES) particles.shift();
      // the loop parks itself when the last spark dies; this wakes it. Safe
      // to call before `start` is declared below — nothing spawns until a
      // pointer event fires, which is long after this effect body has run.
      start();
    };

    /* shared by the mouse and the finger — both are a point moving across the
       page, and the trail only ever cared about the delta */
    const trackPoint = (x: number, y: number) => {
      if (lastX !== null && lastY !== null) {
        const dx = x - lastX;
        const dy = y - lastY;
        const dist = Math.hypot(dx, dy);
        const now = performance.now();
        if (dist > MIN_SPAWN_DISTANCE && now - lastSpawnAt > MIN_SPAWN_INTERVAL) {
          spawn(x, y, Math.atan2(dy, dx), dist);
          lastSpawnAt = now;
        }
      }
      lastX = x;
      lastY = y;
    };

    const handlePointerMove = (e: PointerEvent) => trackPoint(e.clientX, e.clientY);

    /* touchmove rather than pointermove on a touch screen: once the browser
       decides a gesture is a scroll it fires pointercancel and stops sending
       pointermove, so the trail would die the moment the page began to
       move — which is most of the time a finger is down. Passive, so it never
       costs the scroll a frame. */
    const handleTouchMove = (e: TouchEvent) => {
      const touch = e.touches[0];
      if (touch) trackPoint(touch.clientX, touch.clientY);
    };

    // a finger that lifts and lands somewhere else should not draw a line of
    // sparks across the gap between the two
    const forgetPoint = () => {
      lastX = null;
      lastY = null;
    };

    if (fine) {
      window.addEventListener('pointermove', handlePointerMove, { passive: true });
    } else {
      window.addEventListener('touchstart', handleTouchMove, { passive: true });
      window.addEventListener('touchmove', handleTouchMove, { passive: true });
      window.addEventListener('touchend', forgetPoint, { passive: true });
      window.addEventListener('touchcancel', forgetPoint, { passive: true });
    }

    /* The loop used to run for the life of the page, clearing a full
       device-pixel canvas every frame whether or not a single spark was
       alive — which, for anyone not actively waving the mouse, is all the
       time. It now stops when the last particle dies and is restarted by
       whichever handler — pointer or touch — creates new ones. */
    let rafId = 0;
    const render = () => {
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      particles.forEach((p) => {
        p.vy += GRAVITY;
        p.vx *= DRAG;
        p.vy *= DRAG;
        p.x += p.vx;
        p.y += p.vy;
        p.flicker += 0.4;

        const twinkle = 0.7 + 0.3 * Math.sin(p.flicker);
        ctx.save();
        ctx.globalAlpha = Math.max(p.life, 0) * twinkle;
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = SHADOW_BLUR;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.5 + p.life * 0.5), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        p.life -= p.decay;
      });

      particles = particles.filter((p) => p.life > 0);

      if (!particles.length) {
        // wipe the frame the last dying sparks were drawn into, then park
        // the loop rather than burning frames on an empty canvas
        ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
        rafId = 0;
        return;
      }
      rafId = requestAnimationFrame(render);
    };

    const start = () => {
      if (!rafId) rafId = requestAnimationFrame(render);
    };

    return () => {
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('touchstart', handleTouchMove);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', forgetPoint);
      window.removeEventListener('touchcancel', forgetPoint);
      cancelAnimationFrame(rafId);
    };
  }, [prefersReducedMotion]);

  if (prefersReducedMotion) return null;

  return <canvas ref={canvasRef} className="cursor-trail" aria-hidden="true" />;
};

export default CursorTrail;
