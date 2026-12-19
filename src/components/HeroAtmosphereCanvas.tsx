import { useEffect, useRef } from 'react';
import { useReducedMotion } from '@/hooks/useReducedMotion';

interface DustMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  phase: number;
}

/**
 * Subtle sunlit morning dust motes drifting softly through the window beams
 * so the stationary hero scene feels alive and cinematic.
 */
export function HeroAtmosphereCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const reducedMotion = useReducedMotion();
  const dustRef = useRef<DustMote[]>([]);
  const sizeRef = useRef<{ w: number; h: number }>({ w: 1, h: 1 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return;
    }

    const initDust = (w: number, h: number) => {
      const motes: DustMote[] = [];
      const count = Math.min(32, Math.max(14, Math.floor(w / 48)));
      for (let i = 0; i < count; i += 1) {
        motes.push({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: (Math.random() * 9 + 3) * (Math.random() < 0.7 ? -1 : 1),
          vy: -(Math.random() * 6 + 2.5),
          radius: Math.random() * 1.8 + 0.65,
          alpha: Math.random() * 0.32 + 0.1,
          phase: Math.random() * Math.PI * 2,
        });
      }
      dustRef.current = motes;
    };

    const resize = () => {
      const rect = canvas.parentElement?.getBoundingClientRect();
      const w = Math.max(1, Math.floor(rect?.width ?? window.innerWidth));
      const h = Math.max(1, Math.floor(rect?.height ?? window.innerHeight));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      sizeRef.current = { w, h };
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (dustRef.current.length === 0) {
        initDust(w, h);
      }
    };

    resize();
    window.addEventListener('resize', resize);

    if (reducedMotion) {
      return () => {
        window.removeEventListener('resize', resize);
      };
    }

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const { w, h } = sizeRef.current;
      ctx.clearRect(0, 0, w, h);

      for (const mote of dustRef.current) {
        mote.x += mote.vx * dt;
        mote.y += mote.vy * dt;
        mote.phase += dt * 1.2;

        if (mote.x < -10) mote.x = w + 10;
        if (mote.x > w + 10) mote.x = -10;
        if (mote.y < -10) mote.y = h + 10;

        const sunWeight = Math.max(0.2, Math.min(1, (mote.x / w) * 0.8 + (mote.y / h) * 0.45));
        const twinkle = 0.72 + Math.sin(mote.phase) * 0.28;
        ctx.beginPath();
        ctx.fillStyle = `rgba(255, 240, 210, ${(mote.alpha * sunWeight * twinkle).toFixed(3)})`;
        ctx.arc(mote.x, mote.y, mote.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('resize', resize);
      window.cancelAnimationFrame(rafId);
    };
  }, [reducedMotion]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-40 h-full w-full"
    />
  );
}
