'use client';

import { useEffect, useRef } from 'react';
import { usePrefersReducedMotion } from '../../lib/scrollMotion';
import './SparkleField.scss';

const PARTICLE_COUNT = 160;
const GLOW_RATIO = 0.16; // fraction of particles rendered as larger soft bokeh sparkles
const DEPTH = 1.6; // far clip plane; particles are born anywhere in (0, DEPTH]
const FOCAL = 280; // perspective focal length, higher = subtler depth distortion
const Z_SPEED = 0.0022; // how fast particles drift toward the camera per ms

const rand = (min: number, max: number) => min + Math.random() * (max - min);

// warm ember palette, matching the cursor trail's fire-sparkle look
const EMBER_CORE = [255, 210, 160];
const EMBER_GLOW = [255, 140, 90];

type Particle = {
  x3d: number;
  y3d: number;
  z: number;
  driftX: number;
  driftY: number;
  isGlow: boolean;
  baseSize: number;
  baseAlpha: number;
  twinkleSpeed: number;
  phase: number;
};

const makeParticle = (): Particle => {
  const isGlow = Math.random() < GLOW_RATIO;
  return {
    // centered 3D space coords; projected to screen space each frame
    x3d: rand(-1, 1),
    y3d: rand(-1, 1),
    z: rand(0.05, DEPTH),
    driftX: rand(-0.00015, 0.00015),
    driftY: rand(-0.00025, -0.00005),
    isGlow,
    baseSize: isGlow ? rand(2.4, 4.2) : rand(0.8, 1.6),
    baseAlpha: isGlow ? rand(0.5, 0.85) : rand(0.35, 0.9),
    twinkleSpeed: rand(0.0006, 0.0022),
    phase: rand(0, Math.PI * 2),
  };
};

/**
 * Starfield of warm ember sparkles drifting toward the camera through a
 * perspective-projected 3D space, with subtle mouse parallax for depth.
 * Sits behind the drifting aurora orbs' glow, in front of the plain page bg.
 */
const SparkleField = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    let particles: Particle[] = [];
    let width = window.innerWidth;
    let height = window.innerHeight;
    let mouseX = 0; // normalized -1..1, from screen center
    let mouseY = 0;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      particles = Array.from({ length: PARTICLE_COUNT }, () => makeParticle());
    };
    resize();
    window.addEventListener('resize', resize);

    const project = (p: Particle) => {
      const cx = width / 2;
      const cy = height / 2;
      const scale = FOCAL / (p.z * FOCAL + FOCAL);
      const parallaxX = mouseX * 0.4 * (1 - p.z / DEPTH);
      const parallaxY = mouseY * 0.4 * (1 - p.z / DEPTH);
      return {
        sx: cx + (p.x3d + parallaxX) * cx * scale * 2,
        sy: cy + (p.y3d + parallaxY) * cy * scale * 2,
        scale,
      };
    };

    if (reduced) {
      // static scatter, no animation loop
      ctx.clearRect(0, 0, width, height);
      particles.forEach((p) => {
        const { sx, sy, scale } = project(p);
        const [r, g, b] = EMBER_GLOW;
        ctx.beginPath();
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${p.baseAlpha * 0.6})`;
        ctx.arc(sx, sy, p.baseSize * scale, 0, Math.PI * 2);
        ctx.fill();
      });
      return () => window.removeEventListener('resize', resize);
    }

    const handlePointerMove = (e: PointerEvent) => {
      mouseX = e.clientX / width - 0.5;
      mouseY = e.clientY / height - 0.5;
    };
    window.addEventListener('pointermove', handlePointerMove, { passive: true });

    let rafId: number;
    let lastTime = 0;
    const render = (time: number) => {
      const dt = lastTime ? time - lastTime : 16;
      lastTime = time;
      ctx.clearRect(0, 0, width, height);

      particles.forEach((p) => {
        p.z -= Z_SPEED * dt;
        p.x3d += p.driftX * dt;
        p.y3d += p.driftY * dt;
        if (p.z <= 0.02 || Math.abs(p.x3d) > 1.4 || Math.abs(p.y3d) > 1.4) {
          Object.assign(p, makeParticle());
          p.z = DEPTH;
        }

        const { sx, sy, scale } = project(p);
        if (sx < -20 || sx > width + 20 || sy < -20 || sy > height + 20) return;

        const twinkle = 0.5 + 0.5 * Math.sin(time * p.twinkleSpeed + p.phase);
        const depthFade = Math.min(1, (DEPTH - p.z) / 0.3);
        const alpha = p.baseAlpha * (0.4 + 0.6 * twinkle) * depthFade;
        const size = p.baseSize * scale;

        ctx.save();
        ctx.beginPath();
        if (p.isGlow) {
          const [gr, gg, gb] = EMBER_GLOW;
          ctx.shadowColor = `rgba(${gr}, ${gg}, ${gb}, ${alpha})`;
          ctx.shadowBlur = 10 * scale;
          const [cr, cg, cb] = EMBER_CORE;
          ctx.fillStyle = `rgba(${cr}, ${cg}, ${cb}, ${Math.min(alpha + 0.15, 1)})`;
        } else {
          const [r, g, b] = EMBER_GLOW;
          ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha})`;
        }
        ctx.arc(sx, sy, size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      rafId = requestAnimationFrame(render);
    };
    rafId = requestAnimationFrame(render);

    return () => {
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', handlePointerMove);
      cancelAnimationFrame(rafId);
    };
  }, [reduced]);

  return <canvas ref={canvasRef} className="sparkle-field" aria-hidden="true" />;
};

export default SparkleField;
