import { useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import { ArrowUpRight } from 'lucide-react';
import opportunityDesktopBg from '@/assets/images/opportunity-desktop-v2.jpg';
import opportunityMobileBg from '@/assets/images/opportunity-mobile-v3.jpg';
import { useSceneScroll, useSceneState } from '@/components/SceneScroller';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { EDITORIAL_EASE } from '@/lib/animations';
import { SECTION_IDS } from '@/lib/constants';

interface OverheadPourConfig {
  imageWidth: number;
  imageHeight: number;
  alignY: 'center' | 'bottom';
  stream: {
    x0: number;
    y0: number;
    x1: number;
    y1: number;
    width: number;
  };
  steamOrigin: {
    x: number;
    y: number;
    spreadX: number;
  };
}

const DESKTOP_OVERHEAD_CONFIG: OverheadPourConfig = {
  imageWidth: 1672,
  imageHeight: 941,
  alignY: 'center',
  stream: {
    x0: 1386,
    y0: 262,
    x1: 1316,
    y1: 516,
    width: 14,
  },
  steamOrigin: {
    x: 1280,
    y: 350,
    spreadX: 90,
  },
};

const MOBILE_OVERHEAD_CONFIG: OverheadPourConfig = {
  imageWidth: 1024,
  imageHeight: 1536,
  alignY: 'bottom',
  stream: {
    x0: 768,
    y0: 522,
    x1: 672,
    y1: 912,
    width: 16,
  },
  steamOrigin: {
    x: 655,
    y: 720,
    spreadX: 85,
  },
};

function OverheadSteamCanvas({
  config,
  active,
  reducedMotion,
}: {
  config: OverheadPourConfig;
  active: boolean;
  reducedMotion: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || reducedMotion || !active) return;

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

    const tx = (x: number) => offsetX + x * scale;
    const ty = (y: number) => offsetY + y * scale;

    const puffs = Array.from({ length: 10 }, (_, i) => ({
      xOff: (Math.random() - 0.5) * config.steamOrigin.spreadX,
      age: (i / 10) * 6,
      life: 5 + Math.random() * 2.4,
      speedY: 26 + Math.random() * 18,
      baseR: 34 + Math.random() * 26,
      grow: 64 + Math.random() * 48,
      phase: Math.random() * Math.PI * 2,
      driftX: 12 + Math.random() * 22,
      alpha: 0.065 + Math.random() * 0.045,
    }));

    const glints = Array.from({ length: 9 }, (_, i) => ({
      t: i / 9,
      speed: 0.72 + Math.random() * 0.35,
      lane: (Math.random() - 0.5) * 0.58,
      len: 0.09 + Math.random() * 0.08,
    }));

    let last = performance.now();
    let elapsed = 0;

    const frame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      elapsed += dt;

      ctx.clearRect(0, 0, cssW, cssH);

      // Gentle translucent steam wisps drifting upward from the blooming coffee
      for (const p of puffs) {
        p.age = (p.age + dt) % p.life;
        const u = p.age / p.life;
        const fade = Math.sin(u * Math.PI) * Math.pow(1 - u, 0.5);
        const cx = tx(
          config.steamOrigin.x + p.xOff + Math.sin(u * 4.5 + p.phase + elapsed * 0.45) * 18 + p.driftX * u,
        );
        const cy = ty(config.steamOrigin.y - u * p.speedY * p.life * 0.75);
        const r = (p.baseR + p.grow * u) * scale;
        const a = fade * p.alpha;
        if (a > 0.004 && r > 1) {
          const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
          g.addColorStop(0, `rgba(255, 248, 236, ${a.toFixed(3)})`);
          g.addColorStop(0.5, `rgba(252, 236, 212, ${(a * 0.45).toFixed(3)})`);
          g.addColorStop(1, 'rgba(252, 236, 212, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.ellipse(cx, cy, r * 0.9, r * 1.15, 0.15, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Subtle moving specular glints along the overhead water stream
      const s = config.stream;
      const dx = s.x1 - s.x0;
      const dy = s.y1 - s.y0;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;

      for (const gl of glints) {
        gl.t = (gl.t + dt * gl.speed * (0.7 + gl.t * 0.7)) % 1;
        const t0 = gl.t;
        const t1 = Math.min(1, gl.t + gl.len);
        const off = gl.lane * s.width * 0.5;
        const xA = s.x0 + dx * t0 + nx * off;
        const yA = s.y0 + dy * t0 + ny * off;
        const xB = s.x0 + dx * t1 + nx * off;
        const yB = s.y0 + dy * t1 + ny * off;
        const a = Math.sin(t0 * Math.PI) * 0.48;
        ctx.strokeStyle = `rgba(255, 251, 242, ${a.toFixed(3)})`;
        ctx.lineWidth = 1.65 * scale;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(tx(xA), ty(yA));
        ctx.lineTo(tx(xB), ty(yB));
        ctx.stroke();
      }

      // Soft pulsing bloom glint where the water hits the coffee foam
      const pulse = 0.5 + 0.5 * Math.sin(elapsed * 5.2);
      const fx = tx(s.x1);
      const fy = ty(s.y1);
      const fg = ctx.createRadialGradient(fx, fy, 0, fx, fy, 20 * scale);
      fg.addColorStop(0, `rgba(255, 246, 224, ${(0.22 + pulse * 0.14).toFixed(3)})`);
      fg.addColorStop(1, 'rgba(255, 246, 224, 0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.arc(fx, fy, 20 * scale, 0, Math.PI * 2);
      ctx.fill();

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [active, config, reducedMotion]);

  if (reducedMotion) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}

const HEADLINE_LINES = ['BE PART OF', 'WHAT’S', 'BREWING.'] as const;

export function Opportunity() {
  const reducedMotion = useReducedMotion();
  const { goToScene } = useSceneScroll();
  const { isSceneMode, isActive } = useSceneState(SECTION_IDS.opportunity);

  const reveal = (delay: number, yOffset = 18) =>
    reducedMotion
      ? {}
      : isSceneMode
        ? {
            initial: { opacity: 0, y: yOffset },
            animate: isActive ? { opacity: 1, y: 0 } : { opacity: 0, y: yOffset },
            transition: {
              duration: isActive ? 0.78 : 0.2,
              delay: isActive ? delay : 0,
              ease: EDITORIAL_EASE,
            },
          }
        : {
            initial: { opacity: 0, y: yOffset },
            whileInView: { opacity: 1, y: 0 },
            viewport: { once: true, amount: 0.2 },
            transition: { duration: 0.75, delay, ease: EDITORIAL_EASE },
          };

  const revealLine = (delay: number) =>
    reducedMotion
      ? {}
      : isSceneMode
        ? {
            initial: { y: '108%', opacity: 0 },
            animate: isActive ? { y: '0%', opacity: 1 } : { y: '108%', opacity: 0 },
            transition: {
              duration: isActive ? 0.85 : 0.2,
              delay: isActive ? delay : 0,
              ease: EDITORIAL_EASE,
            },
          }
        : {
            initial: { y: '108%', opacity: 0 },
            whileInView: { y: '0%', opacity: 1 },
            viewport: { once: true, amount: 0.2 },
            transition: { duration: 0.8, delay, ease: EDITORIAL_EASE },
          };

  const handleExploreClick = () => {
    goToScene(`#${SECTION_IDS.cafeExperience}`);
  };

  return (
    <section
      id={SECTION_IDS.opportunity}
      aria-labelledby="opportunity-heading"
      className="relative isolate h-[100dvh] w-full overflow-hidden bg-sand-beige text-espresso-brown"
    >
      {/* ================================================================= */}
      {/*  LANDSCAPE STAGE — horizontal split over overhead studio shot     */}
      {/* ================================================================= */}
      <div className="relative h-full w-full overflow-hidden hidden landscape:block">
        <motion.div
          initial={reducedMotion ? undefined : { scale: 1.04, opacity: 0.84 }}
          animate={
            reducedMotion
              ? undefined
              : isActive
                ? { scale: 1, opacity: 1 }
                : { scale: 1.04, opacity: 0.84 }
          }
          transition={{ duration: isActive ? 1.1 : 0.22, ease: EDITORIAL_EASE }}
          className="relative h-full w-full will-change-transform"
        >
          <img
            src={opportunityDesktopBg}
            alt="Overhead view of a stainless steel gooseneck kettle pouring hot water into a glass coffee dripper and carafe beside a terracotta jar and scattered roasted coffee beans"
            className="block h-full w-full object-cover object-center select-none"
            draggable={false}
          />
          <OverheadSteamCanvas
            config={DESKTOP_OVERHEAD_CONFIG}
            active={isActive}
            reducedMotion={reducedMotion}
          />
        </motion.div>

        {/* Subtle warm feather left of center for crisp serif legibility at every width */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 z-10 w-[44%] bg-[linear-gradient(90deg,rgba(245,233,208,0.2)_0%,rgba(245,233,208,0)_100%)]"
        />

        {/* Editorial text column positioned cleanly to the left of the terracotta jar */}
        <div className="relative z-20 flex h-full w-[45%] max-w-[650px] flex-col justify-center pl-[clamp(1.25rem,6.8vw,7rem)] pt-[clamp(3.4rem,8dvh,5.2rem)] pb-[clamp(0.85rem,2.5dvh,2rem)]">
          <motion.p
            {...reveal(0.08, 12)}
            className="font-body text-[clamp(0.62rem,min(0.92vw,1.8dvh),0.9rem)] font-semibold uppercase tracking-[0.2em] text-caramel"
          >
            The Opportunity
          </motion.p>

          <h2
            id="opportunity-heading"
            className="mt-[clamp(0.32rem,1.4dvh,1.1rem)] font-['Playfair_Display',Georgia,serif] text-[clamp(1.75rem,min(4.85vw,8.1dvh),5.25rem)] font-extrabold uppercase leading-[0.9] tracking-[-0.025em] text-espresso-brown [font-feature-settings:'liga'_1,'kern'_1]"
          >
            {HEADLINE_LINES.map((line, index) => (
              <span key={line} className="block overflow-hidden pb-[0.04em]">
                <motion.span {...revealLine(0.16 + index * 0.1)} className="block">
                  {line}
                </motion.span>
              </span>
            ))}
          </h2>

          <motion.p
            {...reveal(0.46, 16)}
            className="mt-[clamp(0.5rem,2.2dvh,1.7rem)] max-w-[27.5rem] font-body text-[clamp(0.72rem,min(1.2vw,2.15dvh),1.18rem)] font-normal leading-[1.42] tracking-[-0.01em] text-espresso-brown/95"
          >
            We’re creating a better way to experience everyday breakfast, with convenience, quality
            and room to grow.
          </motion.p>

          <motion.p
            {...reveal(0.58, 14)}
            className="mt-[clamp(0.45rem,2.1dvh,1.65rem)] font-body text-[clamp(0.72rem,min(1.2vw,2.1dvh),1.16rem)] font-bold tracking-[-0.015em] text-espresso-brown"
          >
            Something good is just getting started.
          </motion.p>

          <motion.div {...reveal(0.68, 14)} className="mt-[clamp(0.65rem,2.8dvh,2.2rem)]">
            <button
              type="button"
              onClick={handleExploreClick}
              className="group inline-flex cursor-pointer items-center gap-2 rounded-full bg-espresso-brown px-[clamp(1.1rem,2vw,2rem)] py-[clamp(0.55rem,1.45dvh,1rem)] font-body text-[clamp(0.64rem,min(0.9vw,1.65dvh),0.82rem)] font-semibold uppercase tracking-[0.09em] text-cream-white shadow-[0_14px_28px_-14px_rgba(59,33,24,0.45)] transition-all duration-300 ease-out hover:-translate-y-0.5 hover:bg-roasted-cocoa focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-caramel"
            >
              <span>Explore the Vision</span>
              <ArrowUpRight
                className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 lg:h-4 lg:w-4"
                aria-hidden="true"
              />
            </button>
          </motion.div>
        </div>
      </div>

      {/* ================================================================= */}
      {/*  PORTRAIT STAGE — vertical 2:3 studio shot (phones & tablets)     */}
      {/* ================================================================= */}
      <div className="relative h-full w-full overflow-hidden block landscape:hidden">
        <motion.div
          initial={reducedMotion ? undefined : { scale: 1.04, opacity: 0.86 }}
          animate={
            reducedMotion
              ? undefined
              : isActive
                ? { scale: 1, opacity: 1 }
                : { scale: 1.04, opacity: 0.86 }
          }
          transition={{ duration: isActive ? 1.08 : 0.22, ease: EDITORIAL_EASE }}
          className="relative h-full w-full will-change-transform"
        >
          <img
            src={opportunityMobileBg}
            alt="Overhead portrait view of a stainless steel gooseneck kettle pouring hot water into a glass coffee dripper beside a terracotta jar, small bowl and scattered coffee beans"
            className="block h-full w-full object-cover object-bottom select-none"
            draggable={false}
          />
          <OverheadSteamCanvas
            config={MOBILE_OVERHEAD_CONFIG}
            active={isActive}
            reducedMotion={reducedMotion}
          />
        </motion.div>

        {/* Soft sunlit scrim in the upper-left wall so copy stays effortless to read */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-10 h-[56%] bg-[radial-gradient(ellipse_92%_86%_at_18%_28%,rgba(245,233,208,0.42)_0%,rgba(245,233,208,0.16)_52%,rgba(245,233,208,0)_100%)]"
        />

        {/* Portrait copy anchored cleanly above the jar and left of the spout */}
        <div className="relative z-20 flex h-full w-full flex-col items-start justify-start px-5 pt-[clamp(4.5rem,10.5dvh,7.2rem)] sm:px-10 sm:pt-[clamp(5.8rem,11.8dvh,8.2rem)]">
          <div className="max-w-[min(82vw,23rem)] sm:max-w-[32rem]">
            <motion.p
              {...reveal(0.08, 10)}
              className="font-body text-[clamp(0.64rem,min(2.8vw,1.45dvh),0.88rem)] font-semibold uppercase tracking-[0.2em] text-espresso-brown/90"
            >
              The Opportunity
            </motion.p>

            <h2 className="mt-[clamp(0.32rem,0.95dvh,0.8rem)] font-['Playfair_Display',Georgia,serif] text-[clamp(1.88rem,min(10.2vw,5.2dvh),4.45rem)] font-extrabold uppercase leading-[0.9] tracking-[-0.025em] text-espresso-brown [font-feature-settings:'liga'_1,'kern'_1]">
              {HEADLINE_LINES.map((line, index) => (
                <span key={line} className="block overflow-hidden pb-[0.04em]">
                  <motion.span {...revealLine(0.16 + index * 0.1)} className="block">
                    {line}
                  </motion.span>
                </span>
              ))}
            </h2>

            <motion.p
              {...reveal(0.46, 12)}
              className="mt-[clamp(0.45rem,1.35dvh,1.15rem)] max-w-[16rem] font-body text-[clamp(0.76rem,min(3.4vw,1.85dvh),1.08rem)] font-normal leading-[1.35] tracking-[-0.01em] text-espresso-brown sm:max-w-[24rem] sm:leading-[1.45]"
            >
              We’re creating a better way to experience everyday breakfast, with convenience,
              quality and room to grow.
            </motion.p>

            <motion.p
              {...reveal(0.56, 12)}
              className="mt-[clamp(0.42rem,1.25dvh,1.05rem)] max-w-[14.5rem] font-body text-[clamp(0.76rem,min(3.4vw,1.82dvh),1.06rem)] font-bold leading-[1.28] tracking-[-0.015em] text-espresso-brown sm:max-w-[22rem]"
            >
              Something good is just getting started.
            </motion.p>

            <motion.div {...reveal(0.66, 12)} className="mt-[clamp(0.58rem,1.65dvh,1.4rem)]">
              <button
                type="button"
                onClick={handleExploreClick}
                className="group inline-flex cursor-pointer items-center gap-2 rounded-full bg-espresso-brown px-5 py-2.5 font-body text-[clamp(0.64rem,min(2.7vw,1.42dvh),0.78rem)] font-semibold uppercase tracking-[0.08em] text-cream-white shadow-[0_10px_22px_-12px_rgba(59,33,24,0.45)] transition-all duration-300 ease-out hover:bg-roasted-cocoa focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-caramel sm:px-7 sm:py-3.5"
              >
                <span>Explore the Vision</span>
                <ArrowUpRight
                  className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  aria-hidden="true"
                />
              </button>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}
