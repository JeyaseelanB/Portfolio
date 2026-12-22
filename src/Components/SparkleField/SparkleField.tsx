'use client';

import { useEffect, useRef } from 'react';
import { usePrefersReducedMotion } from '../../lib/scrollMotion';
import './SparkleField.scss';

const PARTICLE_COUNT = 160;
const GLOW_RATIO = 0.16; // fraction of particles rendered as larger soft bokeh sparkles
const DEPTH = 1.6; // depth range; a particle's z is a fixed layer, not a travel path
const FOCAL = 280; // perspective focal length, higher = subtler depth distortion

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
  swayAmp: number;
  swaySpeed: number;
  isGlow: boolean;
  baseSize: number;
  baseAlpha: number;
  twinkleSpeed: number;
  phase: number;
};

const makeParticle = (): Particle => {
  const isGlow = Math.random() < GLOW_RATIO;
  const z = rand(0.05, DEPTH);
  // nearer particles drift a touch faster, which reads as depth
  const speed = 1 - (z / DEPTH) * 0.6;
  return {
    // centered 3D space coords; projected to screen space each frame
    x3d: rand(-1.2, 1.2),
    y3d: rand(-1.2, 1.2),
    z,
    driftX: rand(-0.00002, 0.00002) * speed,
    driftY: rand(-0.00006, -0.00002) * speed, // slow, steady rise
    swayAmp: rand(0.004, 0.018),
    swaySpeed: rand(0.00012, 0.0004),
    isGlow,
    baseSize: isGlow ? rand(2.4, 4.2) : rand(0.8, 1.6),
    baseAlpha: isGlow ? rand(0.5, 0.85) : rand(0.35, 0.9),
    twinkleSpeed: rand(0.0004, 0.0012),
    phase: rand(0, Math.PI * 2),
  };
};

/**
 * Field of warm ember sparkles floating gently upward through a
 * perspective-projected 3D space, with a slow horizontal sway, soft twinkle
 * and subtle mouse parallax for depth. Particles hold their depth layer and
 * wrap at the edges, so the motion stays calm instead of rushing the camera.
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
    /* Capped at 1.5 rather than 2. The field is 1-4px dots and soft haloes —
       there is nothing in it that resolves at 2x — while the per-frame cost
       is the full canvas area: on a 1920x1080 screen, 2x means clearing and
       repainting 8.3M pixels every frame behind every other section on the
       page. 1.5x is 4.7M for an identical-looking field. */
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    /* Pre-rendered halo. Each glow particle used to be drawn with
       `shadowBlur`, which is a real blur pass per fill — ~26 of them per
       frame, forever. A radial-gradient sprite blitted with drawImage is the
       same picture for a fraction of the cost, and it lets the per-particle
       `save()`/`restore()` pair go with it. */
    const SPRITE = 64;
    const glowSprite = document.createElement('canvas');
    glowSprite.width = SPRITE;
    glowSprite.height = SPRITE;
    const sprite = glowSprite.getContext('2d');
    if (sprite) {
      const half = SPRITE / 2;
      const gradient = sprite.createRadialGradient(half, half, 0, half, half, half);
      gradient.addColorStop(0, `rgba(${EMBER_CORE.join(',')}, 1)`);
      gradient.addColorStop(0.22, `rgba(${EMBER_GLOW.join(',')}, 0.75)`);
      gradient.addColorStop(1, `rgba(${EMBER_GLOW.join(',')}, 0)`);
      sprite.fillStyle = gradient;
      sprite.fillRect(0, 0, SPRITE, SPRITE);
    }

    let particles: Particle[] = [];
    let width = window.innerWidth;
    let height = window.innerHeight;
    let mouseX = 0; // normalized -1..1, from screen center
    let mouseY = 0;
    let pointerX = 0; // eased toward mouseX/Y so parallax never snaps
    let pointerY = 0;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      /* half the field on a phone. The count was tuned for a desktop canvas;
         on a narrow screen the same 160 particles land in a third of the
         area — denser than the effect ever wanted — while costing a mobile
         GPU far more per frame, during the scroll they are drawn behind. */
      const count = width < 760 ? Math.round(PARTICLE_COUNT * 0.5) : PARTICLE_COUNT;
      particles = Array.from({ length: count }, () => makeParticle());
    };
    resize();
    window.addEventListener('resize', resize);

    const project = (p: Particle, sway = 0) => {
      const cx = width / 2;
      const cy = height / 2;
      const scale = FOCAL / (p.z * FOCAL + FOCAL);
      const parallaxX = pointerX * 0.12 * (1 - p.z / DEPTH);
      const parallaxY = pointerY * 0.12 * (1 - p.z / DEPTH);
      return {
        sx: cx + (p.x3d + sway + parallaxX) * cx * scale * 2,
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
      // clamp dt so a backgrounded tab doesn't resume with one giant jump
      const dt = Math.min(lastTime ? time - lastTime : 16, 50);
      lastTime = time;
      pointerX += (mouseX - pointerX) * 0.03;
      pointerY += (mouseY - pointerY) * 0.03;
      ctx.clearRect(0, 0, width, height);

      particles.forEach((p) => {
        p.x3d += p.driftX * dt;
        p.y3d += p.driftY * dt;
        // wrap around the field instead of respawning, so density stays even
        if (p.y3d < -1.25) p.y3d = 1.25;
        if (p.y3d > 1.25) p.y3d = -1.25;
        if (p.x3d < -1.25) p.x3d = 1.25;
        if (p.x3d > 1.25) p.x3d = -1.25;

        const sway = Math.sin(time * p.swaySpeed + p.phase) * p.swayAmp;
        const { sx, sy, scale } = project(p, sway);
        if (sx < -20 || sx > width + 20 || sy < -20 || sy > height + 20) return;

        const twinkle = 0.5 + 0.5 * Math.sin(time * p.twinkleSpeed + p.phase);
        const alpha = p.baseAlpha * (0.55 + 0.45 * twinkle);
        const size = p.baseSize * scale;

        if (p.isGlow) {
          // the sprite carries its own falloff, so it is drawn at several
          // times the core radius — that span is the halo shadowBlur drew
          const radius = size * 3.2;
          ctx.globalAlpha = alpha;
          ctx.drawImage(glowSprite, sx - radius, sy - radius, radius * 2, radius * 2);
          ctx.globalAlpha = 1;
        } else {
          const [r, g, b] = EMBER_GLOW;
          ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha})`;
          ctx.beginPath();
          ctx.arc(sx, sy, size, 0, Math.PI * 2);
          ctx.fill();
        }
      });

      rafId = requestAnimationFrame(render);
    };
    rafId = requestAnimationFrame(render);

    /* A backgrounded tab throttles rAF but does not stop it, and the dt
       clamp above means it resumes mid-drift rather than jumping. Parking
       the loop outright costs nothing and keeps the field off the CPU while
       the page is not being looked at. */
    const handleVisibility = () => {
      if (document.hidden) {
        cancelAnimationFrame(rafId);
      } else {
        lastTime = 0;
        rafId = requestAnimationFrame(render);
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('visibilitychange', handleVisibility);
      cancelAnimationFrame(rafId);
    };
  }, [reduced]);

  return <canvas ref={canvasRef} className="sparkle-field" aria-hidden="true" />;
};

export default SparkleField;
