'use client';

import { useEffect, useRef } from 'react';
import { usePrefersReducedMotion } from '../../lib/scrollMotion';
import './CursorTrail.scss';

// fire-ember sparkles: hot white/yellow core cooling down to orange and red,
// drifting and flickering like embers rather than drawn strands
const EMBER_SHADES = ['#fff4d6', '#ffd27a', '#ff9f43', '#ff6b35', '#d81e2f'];
const pickColor = () => EMBER_SHADES[Math.floor(Math.random() * EMBER_SHADES.length)];

const MAX_PARTICLES = 160;
const MIN_SPAWN_DISTANCE = 3;
const MIN_SPAWN_INTERVAL = 12;
const SPARKS_PER_SPAWN = 4;
const GRAVITY = 0.012;
const DRAG = 0.985;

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
    if (!window.matchMedia('(pointer: fine)').matches) return undefined;

    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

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
    };

    const handlePointerMove = (e: PointerEvent) => {
      const { clientX: x, clientY: y } = e;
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
    window.addEventListener('pointermove', handlePointerMove, { passive: true });

    let rafId: number;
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
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.5 + p.life * 0.5), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        p.life -= p.decay;
      });

      particles = particles.filter((p) => p.life > 0);
      rafId = requestAnimationFrame(render);
    };
    rafId = requestAnimationFrame(render);

    return () => {
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', handlePointerMove);
      cancelAnimationFrame(rafId);
    };
  }, [prefersReducedMotion]);

  if (prefersReducedMotion) return null;

  return <canvas ref={canvasRef} className="cursor-trail" aria-hidden="true" />;
};

export default CursorTrail;
