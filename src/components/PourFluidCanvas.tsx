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
 * 60fps photorealistic HTML5 Canvas fluid simulator for the gooseneck kettle pour:
 * undulating glass-like hot water column, helical caustic highlights, filter crater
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
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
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

    // Coordinate helpers (natural image px -> CSS px)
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
    const beads: CoffeeBead[] = [
      { t: 0.15, speed: 0.85, radius: 3.1 },
      { t: 0.62, speed: 0.92, radius: 2.6 },
    ];

    // Live micro-splash droplets popping out of the coffee filter crater
    const splashDrops: SplashDrop[] = [];
    let splashCooldown = 0;

    // Ripple ring phases inside the glass server
    const rippleCount = 4;
    const ripplePhases = Array.from({ length: rippleCount }, (_, i) => i / rippleCount);

    let lastTime = performance.now();
    let elapsed = 0;

    const frame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      elapsed += dt;

      ctx.clearRect(0, 0, cssW, cssH);

      const s = config.stream;
      const segs = 38;
      const pourAge = elapsed - pourDelaySec;
      // Smooth gravity-accelerated water stream drop (0 -> 1 over 0.42s)
      const rawDrop = pourDelaySec > 0 ? Math.max(0, Math.min(1, pourAge / 0.42)) : 1;
      const waterHead = rawDrop * rawDrop * (3 - 2 * rawDrop);
      const impactAlpha = pourDelaySec > 0 ? Math.max(0, Math.min(1, (pourAge - 0.34) / 0.45)) : 1;
      const dripAlpha = pourDelaySec > 0 ? Math.max(0, Math.min(1, (pourAge - 0.45) / 0.5)) : 1;

      // Helper returning displaced water-ribbon point & normal in image space
      const sampleStream = (t: number) => {
        const bx = cubicBezier(s.x0, s.cx1, s.cx2, s.x3, t);
        const by = cubicBezier(s.y0, s.y1, s.y2, s.y3, t);
        const dx = cubicTangent(s.x0, s.cx1, s.cx2, s.x3, t);
        const dy = cubicTangent(s.y0, s.y1, s.y2, s.y3, t);
        const len = Math.hypot(dx, dy) || 1;
        const nx = -dy / len;
        const ny = dx / len;

        // Subtle fluid sway (pinned tightly at spout mouth t=0, grows gracefully downward)
        const swayAmp = Math.sin(t * Math.PI) * 1.45 + t * 0.8;
        const sway =
          Math.sin(t * 11 - elapsed * 10.5) * 0.65 * swayAmp +
          Math.sin(t * 21 - elapsed * 16.2 + 1.2) * 0.35 * swayAmp;

        // Traveling thickness ripples (realistic liquid necking / pulsing)
        const baseW = s.wStart + (s.wEnd - s.wStart) * Math.pow(t, 0.72);
        const pulse =
          1 +
          0.095 * Math.sin(t * 14 - elapsed * 13.5) +
          0.055 * Math.sin(t * 26 - elapsed * 20.4 + 2.1);
        const halfW = (baseW * pulse) / 2;

        return {
          x: bx + nx * sway,
          y: by + ny * sway,
          nx,
          ny,
          halfW,
        };
      };

      const pts = Array.from({ length: segs + 1 }, (_, i) => sampleStream(i / segs));
      const activeSegs = Math.max(0, Math.round(segs * waterHead));

      // ------------------------------------------------------------------
      // 1. Volumetric curling hot steam wisps rising behind/around stream
      // ------------------------------------------------------------------
      if (impactAlpha > 0.01) {
        for (const p of steamPuffs) {
          p.age += dt;
          if (p.age >= p.life) {
            p.age -= p.life;
            p.xOffset = (Math.random() - 0.5) * config.filter.steamSpreadX;
            p.phase = Math.random() * Math.PI * 2;
          }
          const u = p.age / p.life;
          const fade = Math.sin(u * Math.PI) * Math.pow(1 - u, 0.45);
          const curlX =
            Math.sin(u * Math.PI * 2.2 * p.freq + p.phase + elapsed * 0.6) * (18 + 34 * u) +
            p.driftX * u * u;
          const imgX = config.filter.x + p.xOffset + curlX;
          const imgY = config.filter.y - 10 - u * p.speedY * p.life * 0.85;
          const r = (p.baseSize + p.grow * u) * scale;
          const alpha = fade * p.maxAlpha * impactAlpha;

          if (alpha > 0.004 && r > 1) {
            const cx = tx(imgX);
            const cy = ty(imgY);
            const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
            g.addColorStop(0, `rgba(255, 250, 242, ${alpha.toFixed(3)})`);
            g.addColorStop(0.42, `rgba(252, 241, 226, ${(alpha * 0.55).toFixed(3)})`);
            g.addColorStop(1, 'rgba(252, 241, 226, 0)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.ellipse(cx, cy, r * 0.92, r * 1.18, Math.sin(u * 3 + p.phase) * 0.25, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // ------------------------------------------------------------------
      // 1b. Optical real water pixels wiped in exact sync with falling head
      // ------------------------------------------------------------------
      const waterImg = waterImgRef.current;
      if (waterImg && waterImg.complete && waterImg.naturalWidth > 0 && waterHead > 0.01) {
        const drawW = config.imageWidth * scale;
        const drawH = config.imageHeight * scale;
        const clipTop = ty(s.y0 - 4);
        const clipBottom = ty(s.y0 + (s.y3 - s.y0 + 18) * waterHead);
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, clipTop, cssW, Math.max(0, clipBottom - clipTop));
        ctx.clip();
        ctx.globalAlpha = Math.min(1, waterHead * 1.15);
        ctx.drawImage(waterImg, offsetX, offsetY, drawW, drawH);
        ctx.restore();
      }

      // ------------------------------------------------------------------
      // 2. Flowing translucent cylindrical hot water column
      // ------------------------------------------------------------------
      if (activeSegs >= 2) {
        ctx.save();
        ctx.beginPath();
        for (let i = 0; i <= activeSegs; i++) {
          const p = pts[i];
          const lx = tx(p.x - p.nx * p.halfW);
          const ly = ty(p.y - p.ny * p.halfW);
          if (i === 0) ctx.moveTo(lx, ly);
          else ctx.lineTo(lx, ly);
        }
        for (let i = activeSegs; i >= 0; i--) {
          const p = pts[i];
          ctx.lineTo(tx(p.x + p.nx * p.halfW), ty(p.y + p.ny * p.halfW));
        }
        ctx.closePath();

        // Cylindrical refraction gradient across the stream
        const topMid = pts[Math.floor(activeSegs * 0.35)];
        const bodyGrad = ctx.createLinearGradient(
          tx(topMid.x - topMid.nx * topMid.halfW),
          ty(topMid.y - topMid.ny * topMid.halfW),
          tx(topMid.x + topMid.nx * topMid.halfW),
          ty(topMid.y + topMid.ny * topMid.halfW),
        );
        bodyGrad.addColorStop(0, 'rgba(255, 252, 246, 0.72)');
        bodyGrad.addColorStop(0.24, 'rgba(232, 206, 178, 0.26)');
        bodyGrad.addColorStop(0.55, 'rgba(255, 250, 240, 0.42)');
        bodyGrad.addColorStop(0.84, 'rgba(176, 128, 86, 0.26)');
        bodyGrad.addColorStop(1, 'rgba(96, 56, 30, 0.42)');
        ctx.fillStyle = bodyGrad;
        ctx.fill();

        // Clip interior moving caustic streaks cleanly inside the water column
        ctx.clip();

        // 3 continuous helical glassy highlight ribbons racing downward
        const ribbonConfigs = [
          { lane: -0.46, amp: 0.14, freq: 11, speed: 12.5, width: 2.2, color: 'rgba(255,253,248,0.82)' },
          { lane: 0.08, amp: 0.22, freq: 15, speed: 16.0, width: 2.8, color: 'rgba(255,248,236,0.68)' },
          { lane: 0.56, amp: 0.1, freq: 13, speed: 10.8, width: 1.8, color: 'rgba(104,64,36,0.34)' },
        ];
        for (const rc of ribbonConfigs) {
          ctx.beginPath();
          for (let i = 0; i <= activeSegs; i++) {
            const t = i / segs;
            const p = pts[i];
            const u = rc.lane + Math.sin(t * rc.freq - elapsed * rc.speed) * rc.amp;
            const rx = tx(p.x + p.nx * p.halfW * u);
            const ry = ty(p.y + p.ny * p.halfW * u);
            if (i === 0) ctx.moveTo(rx, ry);
            else ctx.lineTo(rx, ry);
          }
          ctx.strokeStyle = rc.color;
          ctx.lineWidth = rc.width * scale;
          ctx.lineCap = 'round';
          ctx.stroke();
        }

        // Fast accelerating specular water glints racing downward (gravity speed-up)
        for (const glint of glints) {
          glint.t = (glint.t + dt * glint.speed * (0.65 + glint.t * 0.9)) % 1;
          const t0 = Math.max(0, glint.t);
          const t1 = Math.min(waterHead, glint.t + glint.len);
          if (t1 <= t0) continue;
          const p0 = sampleStream(t0);
          const p1 = sampleStream(t1);
          const wobble = Math.sin(t0 * 18 - elapsed * 14) * 0.14;
          const gAlpha = Math.sin(t0 * Math.PI) * glint.alpha;
          ctx.beginPath();
          ctx.moveTo(tx(p0.x + p0.nx * p0.halfW * (glint.lane + wobble)), ty(p0.y + p0.ny * p0.halfW * (glint.lane + wobble)));
          ctx.lineTo(tx(p1.x + p1.nx * p1.halfW * (glint.lane + wobble)), ty(p1.y + p1.ny * p1.halfW * (glint.lane + wobble)));
          ctx.strokeStyle = `rgba(255, 253, 248, ${gAlpha.toFixed(3)})`;
          ctx.lineWidth = glint.w * scale;
          ctx.lineCap = 'round';
          ctx.stroke();
        }

        ctx.restore();

        // Razor-sharp sunlit edge sheen & subtle warm shadow contour on outer water walls
        ctx.beginPath();
        for (let i = 0; i <= activeSegs; i++) {
          const p = pts[i];
          const lx = tx(p.x - p.nx * p.halfW);
          const ly = ty(p.y - p.ny * p.halfW);
          if (i === 0) ctx.moveTo(lx, ly);
          else ctx.lineTo(lx, ly);
        }
        ctx.strokeStyle = 'rgba(255, 252, 245, 0.78)';
        ctx.lineWidth = 1.45 * scale;
        ctx.stroke();

        ctx.beginPath();
        for (let i = 0; i <= activeSegs; i++) {
          const p = pts[i];
          const rx = tx(p.x + p.nx * p.halfW);
          const ry = ty(p.y + p.ny * p.halfW);
          if (i === 0) ctx.moveTo(rx, ry);
          else ctx.lineTo(rx, ry);
        }
        ctx.strokeStyle = 'rgba(104, 62, 32, 0.36)';
        ctx.lineWidth = 1.2 * scale;
        ctx.stroke();
      }

      // ------------------------------------------------------------------
      // 3. Filter crater splash glow, foam ring & micro-droplets
      // ------------------------------------------------------------------
      if (impactAlpha > 0.01) {
        const fx = tx(config.filter.x);
        const fy = ty(config.filter.y);
        const craterPulse = 0.5 + 0.5 * Math.sin(elapsed * 9.2);
        const bloomGrad = ctx.createRadialGradient(fx, fy, 0, fx, fy, 28 * scale);
        bloomGrad.addColorStop(0, `rgba(255, 250, 240, ${((0.55 + craterPulse * 0.2) * impactAlpha).toFixed(3)})`);
        bloomGrad.addColorStop(0.5, `rgba(238, 198, 148, ${((0.28 + craterPulse * 0.1) * impactAlpha).toFixed(3)})`);
        bloomGrad.addColorStop(1, 'rgba(238, 198, 148, 0)');
        ctx.fillStyle = bloomGrad;
        ctx.beginPath();
        ctx.ellipse(fx, fy, 28 * scale, 7.5 * scale, 0, 0, Math.PI * 2);
        ctx.fill();

        // Expanding tiny agitation ring inside the blooming filter bed
        for (let rIdx = 0; rIdx < 2; rIdx++) {
          const phase = (elapsed * 1.15 + rIdx * 0.5) % 1;
          ctx.strokeStyle = `rgba(255, 245, 228, ${((1 - phase) * 0.55 * impactAlpha).toFixed(3)})`;
          ctx.lineWidth = 1.3 * scale;
          ctx.beginPath();
          ctx.ellipse(
            fx,
            fy + 1.5 * scale,
            (9 + phase * 32) * scale,
            (2.2 + phase * 6.5) * scale,
            0,
            0,
            Math.PI * 2,
          );
          ctx.stroke();
        }

        // Micro-droplet splash particles leaping subtly off the wet filter surface
        splashCooldown -= dt;
        if (splashCooldown <= 0 && splashDrops.length < 14) {
          splashCooldown = 0.09 + Math.random() * 0.11;
          const angle = -Math.PI * 0.5 + (Math.random() - 0.5) * 1.35;
          const speed = 28 + Math.random() * 44;
          splashDrops.push({
            x: config.filter.x + (Math.random() - 0.5) * 10,
            y: config.filter.y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 18,
            r: 1.1 + Math.random() * 1.4,
            age: 0,
            life: 0.42 + Math.random() * 0.25,
          });
        }

        for (let i = splashDrops.length - 1; i >= 0; i--) {
          const d = splashDrops[i];
          d.age += dt;
          if (d.age >= d.life) {
            splashDrops.splice(i, 1);
            continue;
          }
          d.vy += 210 * dt;
          d.x += d.vx * dt;
          d.y += d.vy * dt;
          const da = (1 - d.age / d.life) * 0.78 * impactAlpha;
          ctx.fillStyle = `rgba(255, 248, 236, ${da.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(tx(d.x), ty(d.y), d.r * scale, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // ------------------------------------------------------------------
      // 4. Glossy continuous coffee drip stream inside the glass server
      // ------------------------------------------------------------------
      if (dripAlpha > 0.01) {
        ctx.save();
        ctx.globalAlpha = dripAlpha;
        const dr = config.drip;
        const dripSegs = 22;
        const dripPts = Array.from({ length: dripSegs + 1 }, (_, i) => {
          const t = i / dripSegs;
          const y = dr.yStart + (dr.yEnd - dr.yStart) * t;
          const wobble = Math.sin(t * 9 - elapsed * 14) * 0.9 * Math.sin(t * Math.PI);
          const w =
            (dr.wTop + (dr.wBot - dr.wTop) * t) *
            (1 + 0.16 * Math.sin(t * 16 - elapsed * 15.5));
          return { x: dr.x + wobble, y, halfW: w * 0.5 };
        });

        ctx.save();
        ctx.beginPath();
        for (let i = 0; i <= dripSegs; i++) {
          const p = dripPts[i];
          const lx = tx(p.x - p.halfW);
          const ly = ty(p.y);
          if (i === 0) ctx.moveTo(lx, ly);
          else ctx.lineTo(lx, ly);
        }
        for (let i = dripSegs; i >= 0; i--) {
          const p = dripPts[i];
          ctx.lineTo(tx(p.x + p.halfW), ty(p.y));
        }
        ctx.closePath();

        const dripGrad = ctx.createLinearGradient(tx(dr.x - 5), 0, tx(dr.x + 5), 0);
        dripGrad.addColorStop(0, 'rgba(62, 24, 6, 0.9)');
        dripGrad.addColorStop(0.32, 'rgba(186, 98, 28, 0.95)');
        dripGrad.addColorStop(0.55, 'rgba(242, 178, 92, 0.85)');
        dripGrad.addColorStop(0.85, 'rgba(72, 28, 8, 0.92)');
        dripGrad.addColorStop(1, 'rgba(38, 12, 3, 0.88)');
        ctx.fillStyle = dripGrad;
        ctx.fill();
        ctx.restore();

        // Specular highlight streaking rapidly down the amber coffee column
        for (let h = 0; h < 3; h++) {
          const ht = (elapsed * 1.45 + h / 3) % 1;
          const y0 = dr.yStart + (dr.yEnd - dr.yStart) * ht;
          const y1 = Math.min(dr.yEnd, y0 + 24);
          const ha = Math.sin(ht * Math.PI) * 0.9;
          ctx.strokeStyle = `rgba(255, 224, 168, ${ha.toFixed(3)})`;
          ctx.lineWidth = 1.6 * scale;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(tx(dr.x - 0.8), ty(y0));
          ctx.lineTo(tx(dr.x - 0.8), ty(y1));
          ctx.stroke();
        }

        // Gravity-accelerating falling coffee beads along the stream
        for (const bead of beads) {
          bead.t = (bead.t + dt * bead.speed * (0.45 + bead.t * 1.35)) % 1;
          const easeT = bead.t * bead.t;
          const by = dr.yStart + (dr.yEnd - dr.yStart) * easeT;
          const bAlpha = Math.sin(bead.t * Math.PI);
          const br = bead.radius * (0.75 + 0.35 * (1 - bead.t)) * scale;
          ctx.fillStyle = `rgba(232, 152, 68, ${(bAlpha * 0.72).toFixed(3)})`;
          ctx.beginPath();
          ctx.ellipse(tx(dr.x), ty(by), br * 0.82, br * 1.35, 0, 0, Math.PI * 2);
          ctx.fill();
        }

        // ------------------------------------------------------------------
        // 5. Concentric liquid ripples & shimmering plunge crown on pool
        // ------------------------------------------------------------------
        const pl = config.pool;
        const px = tx(pl.x);
        const py = ty(pl.y);

        // Soft warm golden plunge flare right where the drip enters the espresso
        const plungePulse = 0.5 + 0.5 * Math.sin(elapsed * 11.4);
        const plungeGrad = ctx.createRadialGradient(px, py, 0, px, py, 16 * scale);
        plungeGrad.addColorStop(0, `rgba(255, 214, 146, ${(0.62 + plungePulse * 0.24).toFixed(3)})`);
        plungeGrad.addColorStop(0.55, `rgba(196, 114, 42, ${(0.28 + plungePulse * 0.1).toFixed(3)})`);
        plungeGrad.addColorStop(1, 'rgba(196, 114, 42, 0)');
        ctx.fillStyle = plungeGrad;
        ctx.beginPath();
        ctx.ellipse(px, py, 16 * scale, 4.5 * scale, 0, 0, Math.PI * 2);
        ctx.fill();

        // Multi-ring elliptical meniscus waves rippling outward across the coffee surface
        for (let i = 0; i < rippleCount; i++) {
          ripplePhases[i] = (ripplePhases[i] + dt * 0.52) % 1;
          const u = ripplePhases[i];
          const easeU = 1 - Math.pow(1 - u, 1.8);
          const rx = (8 + easeU * (pl.maxRx - 8)) * scale;
          const ry = (1.8 + easeU * (pl.maxRy - 1.8)) * scale;
          const alpha = Math.pow(1 - u, 1.55) * 0.72;

          // Warm amber crest
          ctx.strokeStyle = `rgba(242, 182, 108, ${alpha.toFixed(3)})`;
          ctx.lineWidth = (1.9 - u * 0.8) * scale;
          ctx.beginPath();
          ctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
          ctx.stroke();

          // Dark inner trough giving true 3D wave height
          ctx.strokeStyle = `rgba(28, 10, 4, ${(alpha * 0.45).toFixed(3)})`;
          ctx.lineWidth = 1.1 * scale;
          ctx.beginPath();
          ctx.ellipse(px, py, Math.max(2, rx - 2.2 * scale), Math.max(0.8, ry - 0.8 * scale), 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [active, config, pourDelaySec, reducedMotion]);

  if (reducedMotion) {
    return null;
  }

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 h-full w-full ${className}`}
    />
  );
}
