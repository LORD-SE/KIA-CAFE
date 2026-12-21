import { useRef } from 'react';
import { motion } from 'motion/react';
import opportunityDesktopBg from '@/assets/images/opportunity-desktop-nowater.webp';
import opportunityMobileBg from '@/assets/images/opportunity-mobile-nowater.webp';
import {
  DESKTOP_OVERHEAD_SHADER,
  MOBILE_OVERHEAD_SHADER,
  OverheadBrewShader,
} from '@/components/OverheadBrewShader';
import {
  OPPORTUNITY_DESKTOP_STEAM_FLOW,
  OPPORTUNITY_MOBILE_STEAM_FLOW,
  SteamFlowCanvas,
} from '@/components/SteamFlowCanvas';
import { useSceneState } from '@/components/SceneScroller';
import { useIsLandscape } from '@/hooks/useIsLandscape';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { EDITORIAL_EASE } from '@/lib/animations';
import { SECTION_IDS } from '@/lib/constants';

const HEADLINE_LINES = ['BE PART OF', 'WHAT’S', 'BREWING.'] as const;

export function Opportunity() {
  const desktopImgRef = useRef<HTMLImageElement | null>(null);
  const mobileImgRef = useRef<HTMLImageElement | null>(null);
  const reducedMotion = useReducedMotion();
  const isLandscape = useIsLandscape();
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

  return (
    <section
      id={SECTION_IDS.opportunity}
      aria-labelledby="opportunity-heading"
      className="relative isolate h-[100dvh] w-full overflow-hidden bg-sand-beige text-espresso-brown"
    >
      {/* ================================================================= */}
      {/*  LANDSCAPE STAGE — horizontal split over overhead studio shot     */}
      {/* ================================================================= */}
      {isLandscape && (
      <div className="relative h-full w-full overflow-hidden">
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
          className="absolute inset-0 h-full w-full will-change-transform"
        >
          <img
            ref={desktopImgRef}
            src={opportunityDesktopBg}
            alt="Overhead view of a stainless steel gooseneck kettle beside a glass coffee dripper and carafe, a terracotta jar, and scattered roasted coffee beans"
            decoding="async"
            className="block h-full w-full object-cover object-center select-none"
            draggable={false}
          />
          <OverheadBrewShader
            config={DESKTOP_OVERHEAD_SHADER}
            imageRef={desktopImgRef}
            active={isActive}
            reducedMotion={reducedMotion}
          />
          <SteamFlowCanvas
            config={OPPORTUNITY_DESKTOP_STEAM_FLOW}
            baseImageSrc={opportunityDesktopBg}
            active={isActive}
            reducedMotion={reducedMotion}
          />
        </motion.div>

        {/* Subtle warm feather left of center for crisp serif legibility at every width */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 z-10 w-[44%] bg-[linear-gradient(90deg,rgba(245,233,208,0.2)_0%,rgba(245,233,208,0)_100%)]"
        />

        {/* Editorial text column lowered comfortably below the floating navbar */}
        <div className="relative z-20 flex h-full w-[45%] max-w-[650px] flex-col justify-center pl-[clamp(1.25rem,6.8vw,7rem)] pt-[clamp(7.5rem,18dvh,11rem)] pb-[clamp(1.5rem,4.5dvh,3.25rem)]">
          <h2
            id="opportunity-heading"
            className="font-['Playfair_Display',Georgia,serif] text-[clamp(1.8rem,min(4.95vw,8.3dvh),5.35rem)] font-extrabold uppercase leading-[0.9] tracking-[-0.025em] text-espresso-brown [font-feature-settings:'liga'_1,'kern'_1]"
          >
            {HEADLINE_LINES.map((line, index) => (
              <span key={line} className="block overflow-hidden pb-[0.04em]">
                <motion.span {...revealLine(0.14 + index * 0.1)} className="block">
                  {line}
                </motion.span>
              </span>
            ))}
          </h2>

          <motion.p
            {...reveal(0.46, 16)}
            className="mt-[clamp(0.6rem,2.4dvh,1.8rem)] max-w-[27.5rem] font-body text-[clamp(0.76rem,min(1.22vw,2.18dvh),1.2rem)] font-normal leading-[1.44] tracking-[-0.01em] text-espresso-brown/95"
          >
            We’re creating a better way to experience everyday breakfast, with convenience, quality
            and room to grow.
          </motion.p>
        </div>
      </div>
      )}

      {/* ================================================================= */}
      {/*  PORTRAIT STAGE — vertical 2:3 studio shot (phones & tablets)     */}
      {/* ================================================================= */}
      {!isLandscape && (
      <div className="relative h-full w-full overflow-hidden">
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
          className="absolute inset-0 h-full w-full will-change-transform"
        >
          <img
            ref={mobileImgRef}
            src={opportunityMobileBg}
            alt="Overhead portrait view of a stainless steel gooseneck kettle beside a glass coffee dripper, terracotta jar, small bowl, and scattered coffee beans"
            decoding="async"
            className="block h-full w-full object-cover object-bottom select-none"
            draggable={false}
          />
          <OverheadBrewShader
            config={MOBILE_OVERHEAD_SHADER}
            imageRef={mobileImgRef}
            active={isActive}
            reducedMotion={reducedMotion}
          />
          <SteamFlowCanvas
            config={OPPORTUNITY_MOBILE_STEAM_FLOW}
            baseImageSrc={opportunityMobileBg}
            active={isActive}
            reducedMotion={reducedMotion}
          />
        </motion.div>

        {/* Soft sunlit scrim in the upper-left wall so copy stays effortless to read */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-10 h-[56%] bg-[radial-gradient(ellipse_92%_86%_at_18%_28%,rgba(245,233,208,0.42)_0%,rgba(245,233,208,0.16)_52%,rgba(245,233,208,0)_100%)]"
        />

        {/* Portrait copy lowered comfortably below the floating mobile navbar & above the jar */}
        <div className="relative z-20 flex h-full w-full flex-col items-start justify-start px-5 pt-[max(clamp(7.6rem,18dvh,11.5rem),calc(env(safe-area-inset-top)_+_6.2rem))] sm:px-10 sm:pt-[max(clamp(8.6rem,18.5dvh,12.5rem),calc(env(safe-area-inset-top)_+_6.8rem))]">
          <div className="max-w-[min(82vw,23rem)] sm:max-w-[32rem]">
            <h2 className="font-['Playfair_Display',Georgia,serif] text-[clamp(2rem,min(10.6vw,5.6dvh),4.55rem)] font-extrabold uppercase leading-[0.9] tracking-[-0.025em] text-espresso-brown [font-feature-settings:'liga'_1,'kern'_1]">
              {HEADLINE_LINES.map((line, index) => (
                <span key={line} className="block overflow-hidden pb-[0.04em]">
                  <motion.span {...revealLine(0.14 + index * 0.1)} className="block">
                    {line}
                  </motion.span>
                </span>
              ))}
            </h2>

            <motion.p
              {...reveal(0.46, 12)}
              className="mt-[clamp(0.6rem,1.8dvh,1.25rem)] max-w-[16.5rem] font-body text-[clamp(0.8rem,min(3.55vw,1.95dvh),1.1rem)] font-normal leading-[1.38] tracking-[-0.01em] text-espresso-brown sm:max-w-[24rem] sm:leading-[1.45]"
            >
              We’re creating a better way to experience everyday breakfast, with convenience,
              quality and room to grow.
            </motion.p>
          </div>
        </div>
      </div>
      )}
    </section>
  );
}
