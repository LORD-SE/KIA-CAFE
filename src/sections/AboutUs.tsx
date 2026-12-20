import { useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import aboutPourDesktopBase from '@/assets/images/about-pour-desktop-v2.jpg';
import kettleDesktop from '@/assets/images/kettle-desktop-clean.png';
import waterDesktop from '@/assets/images/water-desktop-clean.png';
import aboutPourMobileBase from '@/assets/images/about-pour-mobile-v2.jpg';
import kettleMobile from '@/assets/images/kettle-mobile.png';
import waterMobile from '@/assets/images/water-mobile-clean.png';
import {
  DESKTOP_POUR_CONFIG,
  MOBILE_POUR_CONFIG,
  PourFluidCanvas,
} from '@/components/PourFluidCanvas';
import { useSceneState } from '@/components/SceneScroller';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { EDITORIAL_EASE, gsap } from '@/lib/animations';
import { SECTION_IDS } from '@/lib/constants';

const POUR_DELAY_SEC = 0.88;
const KETTLE_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

const SUN_MOTES = [
  { left: '14%', top: '22%', size: 4, driftX: 18, driftY: -36, duration: 9.8, delay: 0.3, opacity: 0.38 },
  { left: '31%', top: '14%', size: 3, driftX: 15, driftY: -30, duration: 8.4, delay: 1.1, opacity: 0.3 },
  { left: '46%', top: '36%', size: 4.5, driftX: -14, driftY: -40, duration: 11.2, delay: 1.8, opacity: 0.34 },
  { left: '26%', top: '52%', size: 3.5, driftX: 12, driftY: -28, duration: 9.1, delay: 0.7, opacity: 0.28 },
  { left: '54%', top: '20%', size: 3, driftX: -18, driftY: -34, duration: 10.6, delay: 2.4, opacity: 0.32 },
  { left: '64%', top: '42%', size: 3.5, driftX: -12, driftY: -32, duration: 9.4, delay: 1.5, opacity: 0.26 },
  { left: '38%', top: '66%', size: 2.8, driftX: 10, driftY: -24, duration: 10.2, delay: 2.1, opacity: 0.25 },
] as const;

const STORY_PARA_1 = [
  'As a university student,',
  'finding convenient, affordable',
  'and reliable breakfast options',
  "wasn't always easy.",
] as const;

const STORY_PARA_2 = [
  'Students often had to settle',
  'for junk food or roadside food vendors,',
  'where food quality and hygiene',
  'could be uncertain.',
] as const;

export function AboutUs() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const bgParallaxRef = useRef<HTMLDivElement | null>(null);
  const sunbeamParallaxRef = useRef<HTMLDivElement | null>(null);
  const headlineParallaxRef = useRef<HTMLDivElement | null>(null);
  const bodyParallaxRef = useRef<HTMLDivElement | null>(null);
  const quoteParallaxRef = useRef<HTMLDivElement | null>(null);
  const mobileBgParallaxRef = useRef<HTMLDivElement | null>(null);

  const reducedMotion = useReducedMotion();
  const { isSceneMode, isActive } = useSceneState(SECTION_IDS.aboutUs);

  // Smooth interactive 60fps pointer & touch parallax across room, light beam, and editorial planes
  useEffect(() => {
    const section = sectionRef.current;
    if (!section || reducedMotion || !isActive) {
      return;
    }

    const makeLayer = (el: Element | null, xAmp: number, yAmp: number, duration = 0.9) => {
      if (!el) return null;
      return {
        xTo: gsap.quickTo(el, 'x', { duration, ease: 'power3.out' }),
        yTo: gsap.quickTo(el, 'y', { duration, ease: 'power3.out' }),
        xAmp,
        yAmp,
      };
    };

    const layers = [
      makeLayer(bgParallaxRef.current, -8, -5, 1.12),
      makeLayer(mobileBgParallaxRef.current, -6, -4, 1.05),
      makeLayer(sunbeamParallaxRef.current, 18, 10, 1.35),
      makeLayer(headlineParallaxRef.current, 14, 8, 0.78),
      makeLayer(bodyParallaxRef.current, 8, 4.5, 0.86),
      makeLayer(quoteParallaxRef.current, 10, 6, 0.82),
    ].filter((item): item is NonNullable<typeof item> => item !== null);

    const apply = (nx: number, ny: number) => {
      for (const layer of layers) {
        layer.xTo(nx * layer.xAmp);
        layer.yTo(ny * layer.yAmp);
      }
    };

    const onMove = (event: PointerEvent) => {
      const rect = section.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
      const ny = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
      const s = event.pointerType === 'touch' ? 0.55 : 1;
      apply(nx * s, ny * s);
    };

    const onLeave = () => apply(0, 0);

    section.addEventListener('pointermove', onMove, { passive: true });
    section.addEventListener('pointerleave', onLeave, { passive: true });
    section.addEventListener('pointerup', onLeave, { passive: true });
    section.addEventListener('pointercancel', onLeave, { passive: true });

    return () => {
      section.removeEventListener('pointermove', onMove);
      section.removeEventListener('pointerleave', onLeave);
      section.removeEventListener('pointerup', onLeave);
      section.removeEventListener('pointercancel', onLeave);
      apply(0, 0);
    };
  }, [isActive, reducedMotion]);

  const animateHeadingLine = (delay: number, tiltDeg: number) =>
    reducedMotion
      ? {}
      : isSceneMode
        ? {
            initial: { y: '116%', rotate: tiltDeg, opacity: 0, letterSpacing: '-0.014em' },
            animate: isActive
              ? { y: '0%', rotate: 0, opacity: 1, letterSpacing: '-0.048em' }
              : { y: '116%', rotate: tiltDeg, opacity: 0, letterSpacing: '-0.014em' },
            transition: {
              duration: isActive ? 0.96 : 0.2,
              delay: isActive ? delay : 0,
              ease: EDITORIAL_EASE,
            },
          }
        : {
            initial: { y: '116%', rotate: tiltDeg, opacity: 0, letterSpacing: '-0.014em' },
            whileInView: { y: '0%', rotate: 0, opacity: 1, letterSpacing: '-0.048em' },
            viewport: { once: true, amount: 0.2 },
            transition: { duration: 0.92, delay, ease: EDITORIAL_EASE },
          };

  const animateClause = (delay: number, yOffset = 14) =>
    reducedMotion
      ? {}
      : isSceneMode
        ? {
            initial: { opacity: 0, y: yOffset, filter: 'blur(5px)' },
            animate: isActive
              ? { opacity: 1, y: 0, filter: 'blur(0px)' }
              : { opacity: 0, y: yOffset, filter: 'blur(5px)' },
            transition: {
              duration: isActive ? 0.72 : 0.18,
              delay: isActive ? delay : 0,
              ease: EDITORIAL_EASE,
            },
          }
        : {
            initial: { opacity: 0, y: yOffset, filter: 'blur(5px)' },
            whileInView: { opacity: 1, y: 0, filter: 'blur(0px)' },
            viewport: { once: true, amount: 0.2 },
            transition: { duration: 0.68, delay, ease: EDITORIAL_EASE },
          };

  const animateQuoteWipe = (delay: number) =>
    reducedMotion
      ? {}
      : isSceneMode
        ? {
            initial: { opacity: 0, x: -16, clipPath: 'inset(0% 100% 0% 0%)', filter: 'blur(3px)' },
            animate: isActive
              ? { opacity: 1, x: 0, clipPath: 'inset(0% 0% 0% 0%)', filter: 'blur(0px)' }
              : { opacity: 0, x: -16, clipPath: 'inset(0% 100% 0% 0%)', filter: 'blur(3px)' },
            transition: {
              duration: isActive ? 0.9 : 0.2,
              delay: isActive ? delay : 0,
              ease: EDITORIAL_EASE,
            },
          }
        : {
            initial: { opacity: 0, x: -16, clipPath: 'inset(0% 100% 0% 0%)', filter: 'blur(3px)' },
            whileInView: { opacity: 1, x: 0, clipPath: 'inset(0% 0% 0% 0%)', filter: 'blur(0px)' },
            viewport: { once: true, amount: 0.2 },
            transition: { duration: 0.85, delay, ease: EDITORIAL_EASE },
          };

  return (
    <section
      ref={sectionRef}
      id={SECTION_IDS.aboutUs}
      aria-labelledby="about-us-heading"
      className="relative isolate h-[100dvh] w-full overflow-hidden bg-[#F3E1CA] text-espresso-brown"
    >
      {/* ===================================================================== */}
      {/*  LANDSCAPE STAGE — sunlit pour-over editorial layout                  */}
      {/* ===================================================================== */}
      <div className="relative h-full w-full overflow-hidden hidden landscape:block">
        {/* Shared room frame so base plate, water stream, fluid canvas & kettle stay pixel-locked */}
        <div
          ref={bgParallaxRef}
          className="pointer-events-none absolute -inset-3 will-change-transform"
        >
          <motion.div
            initial={reducedMotion ? undefined : { scale: 1.06, opacity: 0.8 }}
            animate={
              reducedMotion
                ? undefined
                : isActive
                  ? { scale: 1, opacity: 1 }
                  : { scale: 1.06, opacity: 0.8 }
            }
            transition={{ duration: isActive ? 1.25 : 0.25, ease: EDITORIAL_EASE }}
            className="relative h-full w-full"
          >
            {/* Act 1: Seamless kettle-free, water-free sunlit room plate */}
            <img
              src={aboutPourDesktopBase}
              alt="Sunlit pour-over coffee dripper resting on a glass server beside a terracotta vase and roasted coffee beans"
              className="block h-full w-full object-cover object-center select-none [filter:contrast(1.04)_saturate(1.08)]"
              draggable={false}
            />

            {/* Static real water stream fallback only when reduced motion is preferred */}
            {reducedMotion && (
              <img
                src={waterDesktop}
                alt=""
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center select-none"
                draggable={false}
              />
            )}

            {/* Act 3: Synchronized 60fps fluid canvas + optical real water wipe */}
            <PourFluidCanvas
              config={DESKTOP_POUR_CONFIG}
              active={isActive}
              reducedMotion={reducedMotion}
              pourDelaySec={POUR_DELAY_SEC}
              waterImageSrc={waterDesktop}
            />

            {/* Act 2: Brushed-bronze gooseneck kettle glides in from upper-right & tilts to pour */}
            <motion.div
              aria-hidden="true"
              style={{ transformOrigin: '96% 18%' }}
              initial={
                reducedMotion
                  ? undefined
                  : {
                      x: '22%',
                      y: '-11%',
                      rotate: -17,
                      opacity: 0,
                      filter: 'drop-shadow(-18px 26px 26px rgba(68,30,12,0.26))',
                    }
              }
              animate={
                reducedMotion
                  ? undefined
                  : isActive
                    ? {
                        x: '0%',
                        y: '0%',
                        rotate: 0,
                        opacity: 1,
                        filter: 'drop-shadow(0px 0px 0px rgba(68,30,12,0))',
                      }
                    : {
                        x: '22%',
                        y: '-11%',
                        rotate: -17,
                        opacity: 0,
                        filter: 'drop-shadow(-18px 26px 26px rgba(68,30,12,0.26))',
                      }
              }
              transition={{
                duration: isActive ? 0.88 : 0.22,
                delay: isActive ? 0.08 : 0,
                ease: KETTLE_EASE,
                opacity: {
                  duration: isActive ? 0.34 : 0.16,
                  delay: isActive ? 0.08 : 0,
                  ease: 'easeOut',
                },
                filter: {
                  duration: isActive ? 0.95 : 0.2,
                  delay: isActive ? 0.12 : 0,
                  ease: KETTLE_EASE,
                },
              }}
              className="pointer-events-none absolute inset-0 will-change-transform"
            >
              <motion.img
                src={kettleDesktop}
                alt="Brushed bronze gooseneck kettle pouring hot water"
                style={{ transformOrigin: '96% 18%' }}
                animate={
                  reducedMotion || !isActive
                    ? undefined
                    : { y: [0, -1, 0], rotate: [0, -0.14, 0] }
                }
                transition={{
                  duration: 5.6,
                  delay: 1.05,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }}
                className="block h-full w-full object-cover object-center select-none [filter:contrast(1.04)_saturate(1.08)]"
                draggable={false}
              />
            </motion.div>
          </motion.div>
        </div>

        {/* Diagonal golden morning sunbeam sweeping gently across the plaster wall */}
        {!reducedMotion && (
          <div
            ref={sunbeamParallaxRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-10 overflow-hidden will-change-transform"
          >
            <motion.div
              initial={{ x: '-30%', opacity: 0 }}
              animate={
                isActive
                  ? {
                      x: ['-6%', '8%', '-6%'],
                      opacity: [0.22, 0.44, 0.22],
                    }
                  : { x: '-30%', opacity: 0 }
              }
              transition={{
                duration: isActive ? 11.5 : 0.25,
                repeat: isActive ? Infinity : 0,
                ease: 'easeInOut',
              }}
              className="absolute -top-[28%] left-[-12%] h-[155%] w-[46%] rotate-[22deg] bg-[linear-gradient(90deg,rgba(255,246,226,0)_0%,rgba(255,243,218,0.48)_48%,rgba(255,246,226,0)_100%)]"
            />
            <motion.div
              animate={
                isActive
                  ? { opacity: [0.2, 0.42, 0.2], scale: [1, 1.07, 1] }
                  : { opacity: 0.14 }
              }
              transition={{ duration: 8.5, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute -top-[15%] -left-[8%] h-[72%] w-[58%] bg-[radial-gradient(ellipse_at_center,rgba(255,244,224,0.62)_0%,rgba(255,244,224,0)_70%)]"
            />
          </div>
        )}

        {/* Golden floating dust motes catching the morning sunlight */}
        {!reducedMotion && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-20">
            {SUN_MOTES.map((mote, index) => (
              <motion.span
                key={index}
                style={{ left: mote.left, top: mote.top, width: mote.size, height: mote.size }}
                initial={{ opacity: 0 }}
                animate={
                  isActive
                    ? {
                        opacity: [0, mote.opacity, mote.opacity * 0.52, 0],
                        x: [0, mote.driftX * 0.6, mote.driftX],
                        y: [10, mote.driftY * 0.5, mote.driftY],
                      }
                    : { opacity: 0 }
                }
                transition={{
                  duration: mote.duration,
                  delay: isActive ? mote.delay : 0,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }}
                className="absolute rounded-full bg-[radial-gradient(circle,#FFF9EF_0%,rgba(245,201,132,0.75)_55%,rgba(245,201,132,0)_100%)] will-change-transform"
              />
            ))}
          </div>
        )}

        {/* Act 4: Kinetic editorial typography choreography */}
        <div className="relative z-20 flex h-full w-[48%] max-w-[620px] flex-col justify-center pl-[clamp(1.25rem,6.5vw,6.5rem)] pt-[clamp(3.6rem,9.5dvh,6.2rem)] pb-[clamp(1rem,3dvh,2rem)]">
          <div ref={headlineParallaxRef} className="w-full will-change-transform">
            <h2
              id="about-us-heading"
              className="font-display text-[clamp(1.65rem,min(4.4vw,7.4dvh),4.45rem)] font-black leading-[0.92] tracking-[-0.048em] [font-feature-settings:'cv02','cv03','cv04','cv11']"
            >
              <span className="block overflow-hidden pb-[0.07em]">
                <motion.span
                  {...animateHeadingLine(0.16, 2.2)}
                  className="block origin-bottom-left text-[#2D160E]"
                >
                  It started with
                </motion.span>
              </span>
              <span className="block overflow-hidden pb-[0.07em]">
                <motion.span
                  {...animateHeadingLine(0.3, -1.6)}
                  className="block origin-bottom-left text-[#BC6E48]"
                >
                  a simple need.
                </motion.span>
              </span>
            </h2>
          </div>

          <div
            ref={bodyParallaxRef}
            className="mt-[clamp(0.55rem,2.4dvh,2rem)] max-w-[30rem] space-y-[clamp(0.38rem,1.6dvh,1.25rem)] font-body text-[clamp(0.7rem,min(1.12vw,2.05dvh),1.06rem)] font-normal leading-[1.42] tracking-[-0.012em] text-[#3B2118] will-change-transform"
          >
            <p>
              {STORY_PARA_1.map((phrase, idx) => (
                <motion.span
                  key={phrase}
                  {...animateClause(0.46 + idx * 0.08, 14)}
                  className="inline-block pr-[0.28em]"
                >
                  {phrase}
                </motion.span>
              ))}
            </p>

            <p>
              {STORY_PARA_2.map((phrase, idx) => (
                <motion.span
                  key={phrase}
                  {...animateClause(0.68 + idx * 0.08, 14)}
                  className="inline-block pr-[0.28em]"
                >
                  {phrase}
                </motion.span>
              ))}
            </p>
          </div>

          <div ref={quoteParallaxRef} className="w-full will-change-transform">
            <blockquote className="relative mt-[clamp(0.55rem,2.5dvh,2.15rem)] max-w-[30rem] pl-3.5 font-body text-[clamp(0.69rem,min(1.1vw,2dvh),1.04rem)] leading-[1.42] tracking-[-0.012em] text-[#3B2118] lg:pl-4">
              <motion.span
                aria-hidden="true"
                {...(reducedMotion
                  ? {}
                  : {
                      initial: { scaleY: 0 },
                      animate: isActive ? { scaleY: 1 } : { scaleY: 0 },
                      transition: {
                        duration: isActive ? 0.8 : 0.2,
                        delay: isActive ? 0.94 : 0,
                        ease: EDITORIAL_EASE,
                      },
                    })}
                className="absolute inset-y-0 left-0 w-[3.5px] origin-top rounded-full bg-[#B46640]"
              />
              <motion.span className="block" {...animateQuoteWipe(1.0)}>
                <strong className="font-bold tracking-[-0.016em] text-[#2D160E]">
                  KIA Café was born to offer a better breakfast experience,
                </strong>{' '}
                built on convenience, affordability, quality and a welcoming environment.
              </motion.span>
            </blockquote>
          </div>
        </div>
      </div>

      {/* ===================================================================== */}
      {/*  PORTRAIT STAGE — full-bleed 9:16 visual (phones & portrait tablets)  */}
      {/* ===================================================================== */}
      <div className="relative h-full w-full overflow-hidden block landscape:hidden">
        {/* Shared mobile room frame anchored cleanly to the sunlit wooden table */}
        <div
          ref={mobileBgParallaxRef}
          className="pointer-events-none absolute -inset-2 will-change-transform"
        >
          <motion.div
            initial={reducedMotion ? undefined : { scale: 1.055, opacity: 0.82 }}
            animate={
              reducedMotion
                ? undefined
                : isActive
                  ? { scale: 1, opacity: 1 }
                  : { scale: 1.055, opacity: 0.82 }
            }
            transition={{ duration: isActive ? 1.2 : 0.24, ease: EDITORIAL_EASE }}
            className="relative h-full w-full"
          >
            {/* Act 1: Seamless kettle-free, water-free vertical 9:16 studio plate */}
            <img
              src={aboutPourMobileBase}
              alt="Sunlit pour-over coffee dripper resting on a glass server beside a terracotta vase and roasted coffee beans on a wooden table"
              className="block h-full w-full object-cover object-bottom select-none [filter:contrast(1.05)_saturate(1.09)]"
              draggable={false}
            />

            {/* Static real water stream fallback only when reduced motion is preferred */}
            {reducedMotion && (
              <img
                src={waterMobile}
                alt=""
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 h-full w-full object-cover object-bottom select-none"
                draggable={false}
              />
            )}

            {/* Act 3: Synchronized 60fps fluid canvas + optical real water wipe */}
            <PourFluidCanvas
              config={MOBILE_POUR_CONFIG}
              active={isActive}
              reducedMotion={reducedMotion}
              pourDelaySec={POUR_DELAY_SEC}
              waterImageSrc={waterMobile}
            />

            {/* Act 2: Brushed-bronze gooseneck kettle glides in from upper-right & tilts to pour */}
            <motion.div
              aria-hidden="true"
              style={{ transformOrigin: '96% 24%' }}
              initial={
                reducedMotion
                  ? undefined
                  : {
                      x: '25%',
                      y: '-12%',
                      rotate: -18,
                      opacity: 0,
                      filter: 'drop-shadow(-14px 20px 22px rgba(68,30,12,0.26))',
                    }
              }
              animate={
                reducedMotion
                  ? undefined
                  : isActive
                    ? {
                        x: '0%',
                        y: '0%',
                        rotate: 0,
                        opacity: 1,
                        filter: 'drop-shadow(0px 0px 0px rgba(68,30,12,0))',
                      }
                    : {
                        x: '25%',
                        y: '-12%',
                        rotate: -18,
                        opacity: 0,
                        filter: 'drop-shadow(-14px 20px 22px rgba(68,30,12,0.26))',
                      }
              }
              transition={{
                duration: isActive ? 0.88 : 0.22,
                delay: isActive ? 0.08 : 0,
                ease: KETTLE_EASE,
                opacity: {
                  duration: isActive ? 0.34 : 0.16,
                  delay: isActive ? 0.08 : 0,
                  ease: 'easeOut',
                },
                filter: {
                  duration: isActive ? 0.95 : 0.2,
                  delay: isActive ? 0.12 : 0,
                  ease: KETTLE_EASE,
                },
              }}
              className="pointer-events-none absolute inset-0 will-change-transform"
            >
              <motion.img
                src={kettleMobile}
                alt="Brushed bronze gooseneck kettle pouring hot water"
                style={{ transformOrigin: '96% 24%' }}
                animate={
                  reducedMotion || !isActive
                    ? undefined
                    : { y: [0, -1, 0], rotate: [0, -0.14, 0] }
                }
                transition={{
                  duration: 5.6,
                  delay: 1.05,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }}
                className="block h-full w-full object-cover object-bottom select-none [filter:contrast(1.05)_saturate(1.09)]"
                draggable={false}
              />
            </motion.div>
          </motion.div>
        </div>

        {/* Soft sunlit feather behind upper-left text for effortless legibility */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-10 h-[54%] bg-[radial-gradient(ellipse_90%_85%_at_18%_28%,rgba(248,233,213,0.68)_0%,rgba(248,233,213,0.34)_52%,rgba(248,233,213,0)_100%)]"
        />

        {/* Subtle golden sunlit sweep on mobile */}
        {!reducedMotion && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
            <motion.div
              initial={{ x: '-35%', opacity: 0 }}
              animate={
                isActive
                  ? { x: ['-8%', '12%', '-8%'], opacity: [0.18, 0.36, 0.18] }
                  : { x: '-35%', opacity: 0 }
              }
              transition={{
                duration: isActive ? 10.5 : 0.25,
                repeat: isActive ? Infinity : 0,
                ease: 'easeInOut',
              }}
              className="absolute -top-[20%] left-[-22%] h-[95%] w-[62%] rotate-[22deg] bg-[linear-gradient(90deg,rgba(255,246,226,0)_0%,rgba(255,243,218,0.44)_50%,rgba(255,246,226,0)_100%)]"
            />
          </div>
        )}

        {/* Golden floating dust motes on mobile */}
        {!reducedMotion && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-10">
            {SUN_MOTES.slice(0, 5).map((mote, index) => (
              <motion.span
                key={index}
                style={{ left: mote.left, top: mote.top, width: mote.size, height: mote.size }}
                initial={{ opacity: 0 }}
                animate={
                  isActive
                    ? {
                        opacity: [0, mote.opacity, mote.opacity * 0.52, 0],
                        x: [0, mote.driftX * 0.5, mote.driftX * 0.8],
                        y: [8, mote.driftY * 0.4, mote.driftY * 0.75],
                      }
                    : { opacity: 0 }
                }
                transition={{
                  duration: mote.duration,
                  delay: isActive ? mote.delay : 0,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }}
                className="absolute rounded-full bg-[radial-gradient(circle,#FFF9EF_0%,rgba(245,201,132,0.75)_55%,rgba(245,201,132,0)_100%)] will-change-transform"
              />
            ))}
          </div>
        )}

        {/* Story copy floating serenely in the open sunlit plaster wall above the vase & left of the kettle */}
        <div className="relative z-20 flex h-full w-full flex-col items-start justify-start px-5 pt-[clamp(4.4rem,10.5dvh,6.8rem)] sm:px-10 sm:pt-[clamp(5.6rem,11.5dvh,7.8rem)]">
          <div className="max-w-[min(80vw,20.5rem)] sm:max-w-[30rem]">
            <h2 className="font-display text-[clamp(1.62rem,min(8.4vw,4.7dvh),3.55rem)] font-black leading-[0.92] tracking-[-0.048em] [font-feature-settings:'cv02','cv03','cv04','cv11']">
              <span className="block overflow-hidden pb-[0.07em]">
                <motion.span
                  {...animateHeadingLine(0.16, 2.2)}
                  className="block origin-bottom-left text-[#2D160E]"
                >
                  It started with
                </motion.span>
              </span>
              <span className="block overflow-hidden pb-[0.07em]">
                <motion.span
                  {...animateHeadingLine(0.3, -1.6)}
                  className="block origin-bottom-left text-[#BC6E48]"
                >
                  a simple need.
                </motion.span>
              </span>
            </h2>

            <div className="mt-[clamp(0.38rem,1.25dvh,1.15rem)] max-w-[17.5rem] space-y-[clamp(0.28rem,0.95dvh,0.85rem)] font-body text-[clamp(0.71rem,min(3.2vw,1.8dvh),1.02rem)] font-normal leading-[1.32] tracking-[-0.012em] text-[#2D160E] sm:max-w-[26rem] sm:leading-[1.44]">
              <p>
                {STORY_PARA_1.map((phrase, idx) => (
                  <motion.span
                    key={phrase}
                    {...animateClause(0.46 + idx * 0.08, 12)}
                    className="inline-block pr-[0.26em]"
                  >
                    {phrase}
                  </motion.span>
                ))}
              </p>

              <p>
                {STORY_PARA_2.map((phrase, idx) => (
                  <motion.span
                    key={phrase}
                    {...animateClause(0.68 + idx * 0.08, 12)}
                    className="inline-block pr-[0.26em]"
                  >
                    {phrase}
                  </motion.span>
                ))}
              </p>
            </div>

            <blockquote className="relative mt-[clamp(0.4rem,1.3dvh,1.2rem)] max-w-[17.5rem] pl-3.5 font-body text-[clamp(0.7rem,min(3.15vw,1.76dvh),1rem)] leading-[1.33] tracking-[-0.012em] text-[#2D160E] sm:max-w-[26.5rem] sm:pl-4 sm:leading-[1.44]">
              <motion.span
                aria-hidden="true"
                {...(reducedMotion
                  ? {}
                  : {
                      initial: { scaleY: 0 },
                      animate: isActive ? { scaleY: 1 } : { scaleY: 0 },
                      transition: {
                        duration: isActive ? 0.8 : 0.2,
                        delay: isActive ? 0.94 : 0,
                        ease: EDITORIAL_EASE,
                      },
                    })}
                className="absolute inset-y-0 left-0 w-[3.5px] origin-top rounded-full bg-[#B46640]"
              />
              <motion.span className="block" {...animateQuoteWipe(1.0)}>
                <strong className="font-bold tracking-[-0.016em] text-[#2D160E]">
                  KIA Café was born to offer a better breakfast experience,
                </strong>{' '}
                built on convenience, affordability, quality and a welcoming environment.
              </motion.span>
            </blockquote>
          </div>
        </div>
      </div>
    </section>
  );
}
