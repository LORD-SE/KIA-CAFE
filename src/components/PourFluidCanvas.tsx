import { useEffect, useRef } from 'react';

export interface PourSceneConfig {
  imageWidth: number;
  imageHeight: number;
  alignY: 'center' | 'bottom';
  /** Parabolic water stream control points in natural image pixels */
  stream: {
    x0: number;
    y0: number;
    cx1: number;
    y1: number;
    cx2: number;
    y2: number;
    x3: number;
    y3: number;
    wStart: number;
    wEnd: number;
  };
  /** Filter entry crater & steam origin width in natural image pixels */
  filter: {
    x: number;
    y: number;
    steamSpreadX: number;
    rimHalfW: number;
  };
  /** Coffee drip stream inside the glass server in natural image pixels */
  drip: {
    x: number;
    yStart: number;
    yEnd: number;
    wTop: number;
    wBot: number;
  };
  /** Espresso pool surface ripple bounds in natural image pixels */
  pool: {
    x: number;
    y: number;
    maxRx: number;
    maxRy: number;
  };
}

export const DESKTOP_POUR_CONFIG: PourSceneConfig = {
  imageWidth: 1376,
  imageHeight: 768,
  alignY: 'center',
  stream: {
    x0: 1004,
    y0: 136,
    cx1: 974,
    y1: 184,
    cx2: 944,
    y2: 248,
    x3: 920,
    y3: 324,
    wStart: 25,
    wEnd: 15,
  },
  filter: {
    x: 920,
    y: 324,
    steamSpreadX: 118,
    rimHalfW: 110,
  },
  drip: {
    x: 890,
    yStart: 548,
    yEnd: 688,
    wTop: 10,
    wBot: 6.5,
  },
  pool: {
    x: 890,
    y: 688,
    maxRx: 96,
    maxRy: 13.5,
  },
};

export const MOBILE_POUR_CONFIG: PourSceneConfig = {
  imageWidth: 768,
  imageHeight: 1376,
  alignY: 'bottom',
  stream: {
    x0: 600,
    y0: 472,
    cx1: 566,
    y1: 534,
    cx2: 535,
    y2: 626,
    x3: 512,
    y3: 726,
    wStart: 21,
    wEnd: 13.5,
  },
  filter: {
    x: 512,
    y: 726,
    steamSpreadX: 96,
    rimHalfW: 88,
  },
  drip: {
    x: 495,
    yStart: 962,
    yEnd: 1098,
    wTop: 8.5,
    wBot: 5.5,
  },
  pool: {
    x: 495,
    y: 1098,
    maxRx: 88,
    maxRy: 13,
  },
};

interface SteamPuff {
  xOffset: number;
  age: number;
  life: number;
  speedY: number;
  baseSize: number;
  grow: number;
  freq: number;
  phase: number;
  maxAlpha: number;
  driftX: number;
}

interface SplashDrop {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  age: number;
  life: number;
}

interface StreamGlint {
  t: number;
  speed: number;
  lane: number;
  len: number;
  w: number;
  alpha: number;
}

interface CoffeeBead {
  t: number;
  speed: number;
  radius: number;
}

function cubicBezier(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const mt = 1 - t;
  return mt * mt * mt * p0 + 3 * mt * mt * t * p1 + 3 * mt * t * t * p2 + t * t * t * p3;
}

function cubicTangent(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const mt = 1 - t;
  return 3 * mt * mt * (p1 - p0) + 6 * mt * t * (p2 - p1) + 3 * t * t * (p3 - p2);
}

export interface PourFluidCanvasProps {
  config: PourSceneConfig;
  active: boolean;
  reducedMotion: boolean;
  /** Delay before water starts falling from spout (syncs with kettle entry tilt) */
  pourDelaySec?: number;
  /** Optional RGBA water-stream image aligned to the full natural base frame */
  waterImageSrc?: string;
  className?: string;
}

/**
 * 60fps HTML5 Canvas fluid simulator for the gooseneck kettle pour:
 * optical real water stream reveal, moving specular glints, filter crater
 * splash & micro-droplets, Rayleigh-Plateau coffee drip stream, falling beads,
 * concentric espresso meniscus ripples, and organic curling volumetric steam.
 */
export function PourFluidCanvas({
  config,
  active,
  reducedMotion,
  pourDelaySec = 0,
  waterImageSrc,
  className = '',
}: PourFluidCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const waterImgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    if (!waterImageSrc) {
      waterImgRef.current = null;
      return;
    }
    const img = new Image();
    img.src = waterImageSrc;
    const onLoad = () => {
      waterImgRef.current = img;
    };
    if (img.complete && img.naturalWidth > 0) {
      waterImgRef.current = img;
    } else {
      img.addEventListener('load', onLoad, { once: true });
    }
    return () => {
      img.removeEventListener('load', onLoad);
    };
  }, [waterImageSrc]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || reducedMotion || !active) {
      return;
    }

    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    let rafId = 0;
    let cssW = 0;
    let cssH = 0;
    let scale = 1;
    let offsetX = 0;
    let offsetY = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      cssW = Math.max(1, rect.width);
      cssH = Math.max(1, rect.height);
      const maxDpr = window.innerWidth < 1024 ? 1.5 : 2;
      const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      scale = Math.max(cssW / config.imageWidth, cssH / config.imageHeight);
      const drawW = config.imageWidth * scale;
      const drawH = config.imageHeight * scale;
      offsetX = (cssW - drawW) * 0.5;
      offsetY = config.alignY === 'bottom' ? cssH - drawH : (cssH - drawH) * 0.5;
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const tx = (x: number) => offsetX + x * scale;
    const ty = (y: number) => offsetY + y * scale;

    // Seed volumetric steam puffs
    const steamCount = 15;
    const steamPuffs: SteamPuff[] = Array.from({ length: steamCount }, (_, i) => ({
      xOffset: (Math.random() - 0.5) * config.filter.steamSpreadX,
      age: (i / steamCount) * 6.5,
      life: 4.8 + Math.random() * 2.8,
      speedY: 42 + Math.random() * 26,
      baseSize: 28 + Math.random() * 24,
      grow: 70 + Math.random() * 58,
      freq: 0.75 + Math.random() * 0.6,
      phase: Math.random() * Math.PI * 2,
      maxAlpha: 0.1 + Math.random() * 0.085,
      driftX: -24 - Math.random() * 44,
    }));

    // Seed moving water specular glints
    const glints: StreamGlint[] = Array.from({ length: 18 }, (_, i) => ({
      t: i / 18,
      speed: 1.05 + Math.random() * 0.65,
      lane: (Math.random() - 0.5) * 0.72,
      len: 0.065 + Math.random() * 0.075,
      w: 0.9 + Math.random() * 1.9,
      alpha: 0.45 + Math.random() * 0.48,
    }));

    // Seed coffee beads plunging into the server
    const beads: CoffeeBead[] = Array.from({ length: 5 }, (_, i) => ({
      t: i / 5,
      speed: 0.92 + Math.random() * 0.35,
      radius: 2.2 + Math.random() * 1.8,
    }));

    // Seed crater splash micro-droplets
    const drops: SplashDrop[] = Array.from({ length: 10 }, (_, i) => ({
      x: 0,
      y: 0,
      vx: (Math.random() - 0.5) * 72,
      vy: -32 - Math.random() * 58,
      r: 1.1 + Math.random() * 1.7,
      age: (i / 10) * 0.65,
      life: 0.42 + Math.random() * 0.32,
    }));

    const s = config.stream;
    const d = config.drip;
    const pl = config.pool;

    let last = performance.now();
    let elapsed = 0;

    const frame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      elapsed += dt;

      ctx.clearRect(0, 0, cssW, cssH);

      const pourElapsed = Math.max(0, elapsed - pourDelaySec);
      const pourHead = Math.min(1, pourElapsed / 0.28);
      const headEased = 1 - Math.pow(1 - pourHead, 2);
      const drawW = config.imageWidth * scale;
      const drawH = config.imageHeight * scale;

      // 1. Real RGBA water stream revealed from spout mouth down into filter
      const waterImg = waterImgRef.current;
      if (pourHead > 0.001 && waterImg) {
        const yTop = ty(s.y0 - 4);
        const yBot = ty(s.y0 + (s.y3 - s.y0 + 6) * headEased);
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, yTop, cssW, Math.max(0, yBot - yTop));
        ctx.clip();
        ctx.drawImage(waterImg, offsetX, offsetY, drawW, drawH);
        ctx.restore();
      }

      // 2. Flowing specular highlights gliding down the curved water column
      if (pourHead > 0.05) {
        ctx.save();
        ctx.lineCap = 'round';
        for (const gl of glints) {
          gl.t = (gl.t + dt * gl.speed * (0.65 + gl.t * 1.1)) % 1;
          if (gl.t > headEased) continue;
          const t0 = gl.t;
          const t1 = Math.min(headEased, gl.t + gl.len);
          if (t1 <= t0) continue;
          const steps = 4;
          const fade = Math.sin(t0 * Math.PI) * gl.alpha;
          if (fade < 0.03) continue;

          ctx.strokeStyle = `rgba(255, 250, 240, ${fade.toFixed(3)})`;
          ctx.lineWidth = gl.w * scale;
          ctx.beginPath();
          for (let k = 0; k <= steps; k++) {
            const tt = t0 + (t1 - t0) * (k / steps);
            const px = cubicBezier(s.x0, s.cx1, s.cx2, s.x3, tt);
            const py = cubicBezier(s.y0, s.y1, s.y2, s.y3, tt);
            const txv = cubicTangent(s.x0, s.cx1, s.cx2, s.x3, tt);
            const tyv = cubicTangent(s.y0, s.y1, s.y2, s.y3, tt);
            const len = Math.hypot(txv, tyv) || 1;
            const nx = -tyv / len;
            const ny = txv / len;
            const w = s.wStart + (s.wEnd - s.wStart) * tt;
            const off = gl.lane * w * 0.42;
            const sx = tx(px + nx * off);
            const sy = ty(py + ny * off);
            if (k === 0) ctx.moveTo(sx, sy);
            else ctx.lineTo(sx, sy);
          }
          ctx.stroke();
        }
        ctx.restore();
      }

      // 3. Filter crater splash glow & micro-droplets once water hits the grounds
      if (pourHead >= 0.96) {
        const fx = tx(config.filter.x);
        const fy = ty(config.filter.y);
        const pulse = 0.5 + 0.5 * Math.sin(elapsed * 7.5);
        const cr = (16 + pulse * 5) * scale;
        const cg = ctx.createRadialGradient(fx, fy, 1, fx, fy, cr);
        cg.addColorStop(0, 'rgba(255, 246, 224, 0.36)');
        cg.addColorStop(1, 'rgba(255, 246, 224, 0)');
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.ellipse(fx, fy, cr * 1.3, cr * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();

        for (const dr of drops) {
          dr.age += dt;
          if (dr.age >= dr.life) {
            dr.age = 0;
            dr.vx = (Math.random() - 0.5) * 76;
            dr.vy = -34 - Math.random() * 54;
            dr.life = 0.42 + Math.random() * 0.3;
          }
          const u = dr.age / dr.life;
          const dx = dr.vx * dr.age;
          const dy = dr.vy * dr.age + 120 * dr.age * dr.age;
          if (dy > 8) continue;
          ctx.fillStyle = `rgba(255, 244, 218, ${((1 - u) * 0.65).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(tx(config.filter.x + dx), ty(config.filter.y + dy), dr.r * scale, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 4. Coffee drip stream glints & falling amber beads inside the glass server
      const dripTop = ty(d.yStart);
      const dripBot = ty(d.yEnd);
      const dripX = tx(d.x);
      ctx.save();
      for (const b of beads) {
        b.t = (b.t + dt * b.speed * (0.7 + b.t * 0.9)) % 1;
        const by = dripTop + (dripBot - dripTop) * b.t;
        const alpha = Math.sin(b.t * Math.PI) * 0.62;
        const bw = (d.wTop + (d.wBot - d.wTop) * b.t) * 0.42 * scale;
        ctx.fillStyle = `rgba(218, 128, 36, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(dripX, by, Math.max(1.2, bw), b.radius * scale, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // 5. Concentric espresso meniscus ripples in the glass server
      const pX = tx(pl.x);
      const pY = ty(pl.y);
      for (let i = 0; i < 4; i++) {
        const u = ((elapsed * 0.55 + i * 0.25) % 1);
        const rx = (8 + pl.maxRx * u) * scale;
        const ry = (1.5 + pl.maxRy * u) * scale;
        const alpha = Math.sin(u * Math.PI) * (1 - u * 0.5) * 0.34;
        ctx.strokeStyle = `rgba(255, 224, 174, ${alpha.toFixed(3)})`;
        ctx.lineWidth = Math.max(0.8, (1.8 - u * 0.8) * scale);
        ctx.beginPath();
        ctx.ellipse(pX, pY, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 6. Volumetric curling steam wisps rising gently above the filter rim
      for (const p of steamPuffs) {
        p.age = (p.age + dt) % p.life;
        const u = p.age / p.life;
        const fade = Math.sin(u * Math.PI) * Math.pow(1 - u, 0.55);
        const sx = tx(
          config.filter.x +
            p.xOffset +
            Math.sin(u * Math.PI * 2 * p.freq + p.phase + elapsed * 0.35) * 20 +
            p.driftX * u,
        );
        const sy = ty(config.filter.y - 18 - u * p.speedY * p.life * 0.85);
        const r = (p.baseSize + p.grow * u) * scale;
        const a = fade * p.maxAlpha;
        if (a > 0.004 && r > 1) {
          const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, r);
          g.addColorStop(0, `rgba(255, 250, 240, ${a.toFixed(3)})`);
          g.addColorStop(0.5, `rgba(252, 236, 214, ${(a * 0.48).toFixed(3)})`);
          g.addColorStop(1, 'rgba(252, 236, 214, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.ellipse(sx, sy, r * 0.88, r * 1.22, 0.12, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [active, config, pourDelaySec, reducedMotion]);

  if (reducedMotion) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 h-full w-full ${className}`}
    />
  );
}
