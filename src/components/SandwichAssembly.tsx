import { useEffect, useRef, useState } from 'react';
import { gsap } from '@/lib/animations';
import { useReducedMotion } from '@/hooks/useReducedMotion';

export interface SandwichLayerConfig {
  id: string;
  label: string;
  src: string;
  /** Exact horizontal center inside the 1672x941 source photo (%) */
  leftPct: number;
  /** Exact bottom anchor inside the 1672x941 source photo (%) */
  bottomPct: number;
  /** Exact width inside the 1672x941 source photo (%) */
  widthPct: number;
  /** Stacking order (higher = in front / on top) */
  zIndex: number;
  /** Vertical floating offset before assembly (px) */
  startY: number;
  /** Horizontal drift before assembly (px) */
  startX: number;
  /** Depth offset along Z axis before assembly (px) */
  startZ: number;
  /** Starting 3D tilt (deg) */
  startRotateX: number;
  startRotateY: number;
  startRotateZ: number;
  /** Subtle independent floating motion while waiting to descend */
  floatAmp: number;
  floatDur: number;
  /** Timeline start offset (s) */
  dropAt: number;
  /** Descent duration (s) */
  dropDuration: number;
  /** Elevated shadow while floating */
  shadowFloating: string;
  /** Subtle resting contact shadow once stacked */
  shadowResting: string;
}

const ASSET_BASE = '/assets/sandwich';
const HERO_LANDSCAPE = '/assets/aistudio/file_00000000388481f48ded26fe42c57a2d_01f21159.png';
const HERO_PORTRAIT = '/assets/aistudio/file_00000000d65c8210a30a4cd1b90574ce_0eb163cf.png';

/**
 * Exact pixel-sliced transparent PNG layers cut directly from the user's
 * 1672x941 reference photograph. When every layer lands at (x:0, y:0, r:0),
 * they reconstruct the exact original sandwich and iced latte pixel-for-pixel.
 */
export const SANDWICH_LAYERS: readonly SandwichLayerConfig[] = [
  {
    id: 'iced-latte',
    label: 'Swirled Iced Latte',
    src: `${ASSET_BASE}/iced-latte.png`,
    leftPct: 78.74,
    bottomPct: 16.68,
    widthPct: 21.23,
    zIndex: 0,
    startY: -96,
    startX: 28,
    startZ: 40,
    startRotateX: 5,
    startRotateY: -6,
    startRotateZ: 2.5,
    floatAmp: 5,
    floatDur: 2.9,
    dropAt: 2.05,
    dropDuration: 0.78,
    shadowFloating: 'drop-shadow(10px 22px 30px rgba(59, 33, 24, 0.16))',
    shadowResting: 'drop-shadow(0px 4px 10px rgba(59, 33, 24, 0.14))',
  },
  {
    id: 'board',
    label: 'Walnut Board',
    src: `${ASSET_BASE}/board.png`,
    leftPct: 46.71,
    bottomPct: 6.7,
    widthPct: 54.9,
    zIndex: 1,
    startY: -22,
    startX: 0,
    startZ: -16,
    startRotateX: 10,
    startRotateY: 0,
    startRotateZ: 0,
    floatAmp: 3,
    floatDur: 2.7,
    dropAt: 0.04,
    dropDuration: 0.62,
    shadowFloating: 'drop-shadow(8px 20px 28px rgba(59, 33, 24, 0.22))',
    shadowResting: 'drop-shadow(0px 5px 10px rgba(42, 22, 13, 0.24))',
  },
  {
    id: 'toast-bottom',
    label: 'Bottom Sourdough Toast',
    src: `${ASSET_BASE}/toast-bottom.png`,
    leftPct: 46.17,
    bottomPct: 16.9,
    widthPct: 45.22,
    zIndex: 2,
    startY: -64,
    startX: -10,
    startZ: 18,
    startRotateX: 12,
    startRotateY: -4,
    startRotateZ: -3.2,
    floatAmp: 5,
    floatDur: 2.45,
    dropAt: 0.28,
    dropDuration: 0.66,
    shadowFloating: 'drop-shadow(8px 18px 26px rgba(59, 33, 24, 0.18))',
    shadowResting: 'drop-shadow(0px 2px 4px rgba(42, 22, 13, 0.14))',
  },
  {
    id: 'filling-bottom',
    label: 'Lower Chicken and Melted Cheese',
    src: `${ASSET_BASE}/filling-bottom.png`,
    leftPct: 45.93,
    bottomPct: 18.17,
    widthPct: 45.33,
    zIndex: 3,
    startY: -108,
    startX: 10,
    startZ: 34,
    startRotateX: 14,
    startRotateY: 5,
    startRotateZ: 3.0,
    floatAmp: 6,
    floatDur: 2.3,
    dropAt: 0.56,
    dropDuration: 0.68,
    shadowFloating: 'drop-shadow(8px 18px 26px rgba(59, 33, 24, 0.16))',
    shadowResting: 'drop-shadow(0px 2px 4px rgba(42, 22, 13, 0.12))',
  },
  {
    id: 'produce-bottom',
    label: 'Lower Lettuce and Tomato',
    src: `${ASSET_BASE}/produce-bottom.png`,
    leftPct: 46.5,
    bottomPct: 26.35,
    widthPct: 47.79,
    zIndex: 4,
    startY: -152,
    startX: -12,
    startZ: 50,
    startRotateX: 13,
    startRotateY: -6,
    startRotateZ: -3.5,
    floatAmp: 7,
    floatDur: 2.55,
    dropAt: 0.82,
    dropDuration: 0.68,
    shadowFloating: 'drop-shadow(8px 20px 28px rgba(59, 33, 24, 0.15))',
    shadowResting: 'drop-shadow(0px 2px 4px rgba(42, 22, 13, 0.12))',
  },
  {
    id: 'toast-middle',
    label: 'Middle Sourdough Toast',
    src: `${ASSET_BASE}/toast-middle.png`,
    leftPct: 45.87,
    bottomPct: 31.24,
    widthPct: 44.5,
    zIndex: 5,
    startY: -196,
    startX: 10,
    startZ: 68,
    startRotateX: 15,
    startRotateY: 4,
    startRotateZ: 2.8,
    floatAmp: 7,
    floatDur: 2.65,
    dropAt: 1.06,
    dropDuration: 0.7,
    shadowFloating: 'drop-shadow(9px 20px 30px rgba(59, 33, 24, 0.16))',
    shadowResting: 'drop-shadow(0px 2px 4px rgba(42, 22, 13, 0.14))',
  },
  {
    id: 'filling-top',
    label: 'Upper Chicken and Melted Cheese',
    src: `${ASSET_BASE}/filling-top.png`,
    leftPct: 45.69,
    bottomPct: 37.94,
    widthPct: 44.98,
    zIndex: 6,
    startY: -242,
    startX: -12,
    startZ: 86,
    startRotateX: 16,
    startRotateY: -5,
    startRotateZ: -3.2,
    floatAmp: 8,
    floatDur: 2.4,
    dropAt: 1.32,
    dropDuration: 0.7,
    shadowFloating: 'drop-shadow(9px 22px 30px rgba(59, 33, 24, 0.15))',
    shadowResting: 'drop-shadow(0px 2px 4px rgba(42, 22, 13, 0.12))',
  },
  {
    id: 'produce-top',
    label: 'Upper Tomato and Lettuce',
    src: `${ASSET_BASE}/produce-top.png`,
    leftPct: 45.19,
    bottomPct: 49.1,
    widthPct: 43.96,
    zIndex: 7,
    startY: -286,
    startX: 12,
    startZ: 104,
    startRotateX: 15,
    startRotateY: 6,
    startRotateZ: 3.4,
    floatAmp: 9,
    floatDur: 2.5,
    dropAt: 1.56,
    dropDuration: 0.72,
    shadowFloating: 'drop-shadow(10px 22px 32px rgba(59, 33, 24, 0.15))',
    shadowResting: 'drop-shadow(0px 2px 4px rgba(42, 22, 13, 0.12))',
  },
  {
    id: 'toast-top',
    label: 'Top Grilled Sourdough Toast',
    src: `${ASSET_BASE}/toast-top.png`,
    leftPct: 43.63,
    bottomPct: 56.11,
    widthPct: 38.58,
    zIndex: 8,
    startY: -332,
    startX: -8,
    startZ: 124,
    startRotateX: 18,
    startRotateY: -4,
    startRotateZ: -4.2,
    floatAmp: 10,
    floatDur: 2.75,
    dropAt: 1.8,
    dropDuration: 0.82,
    shadowFloating: 'drop-shadow(10px 24px 34px rgba(59, 33, 24, 0.16))',
    shadowResting: 'drop-shadow(0px 2px 5px rgba(42, 22, 13, 0.14))',
  },
] as const;

interface SandwichAssemblyProps {
  /** Controlled visibility signal (used in scene-scroll mode). Omit to use continuous viewport intersection. */
  isInView?: boolean;
  /** Optional delay (s) before layers begin descending after entering view */
  startDelay?: number;
  className?: string;
}

export function SandwichAssembly({
  isInView,
  startDelay = 0,
  className = '',
}: SandwichAssemblyProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const layersWrapRef = useRef<HTMLDivElement | null>(null);
  const finalHeroRef = useRef<HTMLPictureElement | null>(null);
  const layerRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const hasShownRef = useRef(false);
  const [observedInView, setObservedInView] = useState(false);
  const [isPortrait, setIsPortrait] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 767px)').matches : false,
  );

  const reducedMotion = useReducedMotion();
  const isControlled = isInView !== undefined;
  const isCurrentlyVisible = isControlled ? isInView : observedInView;

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const onChange = (event: MediaQueryListEvent) => setIsPortrait(event.matches);
    setIsPortrait(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Continuously observe viewport entry/exit on regular mobile scroll
  useEffect(() => {
    if (isControlled) return;
    const el = rootRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        setObservedInView(entries.some((entry) => entry.isIntersecting));
      },
      { threshold: 0.2 },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [isControlled]);

  // Reset layers offscreen and replay the full 3D assembly every time the section enters view
  useEffect(() => {
    const offsetScale = isPortrait ? 0.36 : 1;

    const resetLayersToFloating = () => {
      if (finalHeroRef.current) {
        gsap.set(finalHeroRef.current, { opacity: 0 });
      }
      if (layersWrapRef.current) {
        gsap.set(layersWrapRef.current, { opacity: 1 });
      }

      SANDWICH_LAYERS.forEach((layer) => {
        const el = layerRefs.current[layer.id];
        if (!el) return;

        gsap.set(el, {
          xPercent: -50,
          x: layer.startX * offsetScale,
          y: layer.startY * offsetScale,
          z: layer.startZ * offsetScale,
          rotateX: layer.startRotateX,
          rotateY: layer.startRotateY,
          rotateZ: layer.startRotateZ,
          opacity: 0.98,
          filter: layer.shadowFloating,
          transformOrigin: '50% 55%',
        });
      });
    };

    if (reducedMotion) {
      if (layersWrapRef.current) {
        gsap.set(layersWrapRef.current, { opacity: 0 });
      }
      if (finalHeroRef.current) {
        gsap.set(finalHeroRef.current, { opacity: 1 });
      }
      return;
    }

    if (!isCurrentlyVisible) {
      if (!isControlled || !hasShownRef.current) {
        resetLayersToFloating();
        return;
      }

      // Let the outgoing scene fade out cleanly before resetting layers offscreen
      const resetTimer = window.setTimeout(resetLayersToFloating, 380);
      return () => window.clearTimeout(resetTimer);
    }

    hasShownRef.current = true;

    const ctx = gsap.context(() => {
      const ambientTweens: Record<string, gsap.core.Tween> = {};

      resetLayersToFloating();

      SANDWICH_LAYERS.forEach((layer) => {
        const el = layerRefs.current[layer.id];
        if (!el) return;

        ambientTweens[layer.id] = gsap.to(el, {
          y: layer.startY * offsetScale - layer.floatAmp * offsetScale,
          rotateZ: layer.startRotateZ + (layer.startX >= 0 ? -1.0 : 1.0),
          duration: layer.floatDur,
          ease: 'sine.inOut',
          repeat: -1,
          yoyo: true,
        });
      });

      const tl = gsap.timeline({ delay: startDelay, defaults: { overwrite: 'auto' } });

      SANDWICH_LAYERS.forEach((layer) => {
        const el = layerRefs.current[layer.id];
        if (!el) return;

        tl.call(
          () => {
            ambientTweens[layer.id]?.kill();
            delete ambientTweens[layer.id];
          },
          undefined,
          layer.dropAt,
        );

        tl.to(
          el,
          {
            xPercent: -50,
            x: 0,
            y: 0,
            z: 0,
            rotateX: 0,
            rotateY: 0,
            rotateZ: 0,
            opacity: 1,
            filter: layer.shadowResting,
            duration: layer.dropDuration,
            ease: 'power3.inOut',
          },
          layer.dropAt,
        );
      });

      // On desktop, gently fade in the original photograph to restore the real marble reflection
      // (mobile keeps the crisp pixel-exact stacked sandwich directly over the marble backdrop so there is zero jump)
      if (!isPortrait && finalHeroRef.current) {
        tl.to(
          finalHeroRef.current,
          {
            opacity: 1,
            duration: 0.45,
            ease: 'power2.inOut',
          },
          2.9,
        );
      }

      return () => {
        Object.values(ambientTweens).forEach((t) => t.kill());
        tl.kill();
      };
    }, rootRef);

    return () => {
      ctx.kill();
    };
  }, [isControlled, isCurrentlyVisible, isPortrait, reducedMotion, startDelay]);

  return (
    <div
      ref={rootRef}
      className={`relative h-full w-full overflow-hidden select-none ${className}`}
      style={{ containerType: 'size' }}
    >
      {/* Clean empty sunlit plaster wall & veined marble countertop matching the user's photo */}
      <picture className="pointer-events-none absolute inset-0 block h-full w-full">
        <source media="(max-width: 767px)" srcSet={`${ASSET_BASE}/backdrop-port.jpg`} />
        <img
          src={`${ASSET_BASE}/backdrop-land.jpg`}
          alt=""
          aria-hidden="true"
          draggable={false}
          className="h-full w-full object-cover object-[50%_72%] select-none"
        />
      </picture>

      {/* Pixel-exact sliced PNG assembly stage: full 1672:941 cover on desktop, un-zoomed full-width fit on mobile */}
      <div
        ref={layersWrapRef}
        className={
          isPortrait
            ? 'pointer-events-none absolute bottom-[16%] left-[44%] aspect-[1672/941] w-[134%] -translate-x-1/2 will-change-[opacity]'
            : 'pointer-events-none absolute top-[72%] left-1/2 -translate-x-1/2 -translate-y-[72%] will-change-[opacity]'
        }
        style={
          isPortrait
            ? { perspective: '1000px', transformStyle: 'preserve-3d' }
            : {
                width: 'max(100cqw, 177.683cqh)',
                height: 'max(100cqh, 56.28cqw)',
                perspective: '1400px',
                transformStyle: 'preserve-3d',
              }
        }
      >
        {SANDWICH_LAYERS.map((layer) => (
          <div
            key={layer.id}
            ref={(el) => {
              layerRefs.current[layer.id] = el;
            }}
            style={{
              bottom: `${layer.bottomPct}%`,
              left: `${layer.leftPct}%`,
              width: `${layer.widthPct}%`,
              zIndex: layer.zIndex,
              transformStyle: 'preserve-3d',
            }}
            className="pointer-events-none absolute will-change-transform"
          >
            <img
              src={layer.src}
              alt={layer.label}
              draggable={false}
              decoding="async"
              className="block h-auto w-full object-contain select-none"
            />
          </div>
        ))}
      </div>

      {/* Original photo layer (desktop restores exact marble reflection; reduced-motion fallback on all sizes) */}
      <picture
        ref={finalHeroRef}
        className="pointer-events-none absolute inset-0 z-20 block h-full w-full opacity-0 will-change-[opacity]"
      >
        <source media="(max-width: 767px)" srcSet={HERO_PORTRAIT} />
        <img
          src={HERO_LANDSCAPE}
          alt="KIA Café double-deck grilled chicken club sandwich and swirled iced latte on a walnut board"
          draggable={false}
          className="h-full w-full object-cover object-[50%_72%] select-none"
        />
      </picture>
    </div>
  );
}
