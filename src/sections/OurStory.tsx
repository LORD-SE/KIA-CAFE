import { useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import ourStoryCafe from '@/assets/images/our-story-cafe.png';
import ourStoryCafeMobile from '@/assets/images/our-story-cafe-mobile.png';
import kiaLogo from '@/assets/logos/kia-logo.png';
import { useSceneState } from '@/components/SceneScroller';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { createParallaxTween, EDITORIAL_EASE, gsap } from '@/lib/animations';
import { SECTION_IDS } from '@/lib/constants';

const HEADLINE_LINES = ['It started with', 'a simple need.'] as const;

const SUN_MOTES = [
  { left: '14%', top: '26%', size: 4, driftX: 16, driftY: -34, duration: 9.5, delay: 0.2, opacity: 0.34 },
  { left: '68%', top: '18%', size: 5, driftX: -14, driftY: -40, duration: 11.2, delay: 1.1, opacity: 0.28 },
  { left: '84%', top: '34%', size: 3, driftX: -12, driftY: -28, duration: 8.4, delay: 2.3, opacity: 0.38 },
  { left: '38%', top: '42%', size: 3.5, driftX: 18, driftY: -32, duration: 10.6, delay: 0.8, opacity: 0.25 },
  { left: '54%', top: '62%', size: 4.5, driftX: -16, driftY: -44, duration: 12.1, delay: 1.7, opacity: 0.3 },
  { left: '24%', top: '58%', size: 3, driftX: 12, driftY: -26, duration: 8.9, delay: 3.0, opacity: 0.26 },
  { left: '76%', top: '52%', size: 4, driftX: -10, driftY: -30, duration: 9.8, delay: 0.5, opacity: 0.32 },
] as const;

export function OurStory() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const glowParallaxRef = useRef<HTMLDivElement | null>(null);
  const watermarkParallaxRef = useRef<HTMLDivElement | null>(null);
  const watermarkFloatRef = useRef<HTMLDivElement | null>(null);
  const headlineParallaxRef = useRef<HTMLDivElement | null>(null);
  const bodyParallaxRef = useRef<HTMLDivElement | null>(null);
  const quoteParallaxRef = useRef<HTMLDivElement | null>(null);
  const mediaParallaxRef = useRef<HTMLDivElement | null>(null);
  const mediaRevealRef = useRef<HTMLDivElement | null>(null);
  const curvesParallaxRef = useRef<SVGSVGElement | null>(null);
  const archLineRef = useRef<SVGPathElement | null>(null);

  const reducedMotion = useReducedMotion();
  const { isSceneMode, isActive, direction, goToScene } = useSceneState(SECTION_IDS.ourStory);

  // Continuous scroll-linked fallback when not using SceneScroller
  useEffect(() => {
    const section = sectionRef.current;
    const watermark = watermarkParallaxRef.current;
    const mediaParallax = mediaParallaxRef.current;
    const mediaReveal = mediaRevealRef.current;
    const archLine = archLineRef.current;

    if (!section || reducedMotion || isSceneMode) {
      return;
    }

    const ctx = gsap.context(() => {
      if (watermark) {
        createParallaxTween(watermark, section, -14);
      }

      if (mediaParallax) {
        createParallaxTween(mediaParallax, section, -5);
      }

      if (mediaReveal) {
        gsap.fromTo(
          mediaReveal,
          {
            clipPath: 'inset(10% 0% 0% 8% round 40px 0px 0px 0px)',
            scale: 1.05,
            opacity: 0.72,
          },
          {
            clipPath: 'inset(0% 0% 0% 0% round 0px 0px 0px 0px)',
            scale: 1,
            opacity: 1,
            duration: 1.15,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: section,
              start: 'top 74%',
              once: true,
            },
          },
        );
      }

      if (archLine) {
        const length = archLine.getTotalLength();
        gsap.set(archLine, { strokeDasharray: length, strokeDashoffset: length });
        gsap.to(archLine, {
          strokeDashoffset: 0,
          duration: 1.4,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: section,
            start: 'top 76%',
            once: true,
          },
        });
      }
    }, section);

    return () => ctx.revert();
  }, [isSceneMode, reducedMotion]);

  // Replayable cinematic GSAP entrance (watermark, desktop photo mask, arch stroke) driven by active slide
  useEffect(() => {
    const section = sectionRef.current;
    const watermark = watermarkFloatRef.current;
    const mediaReveal = mediaRevealRef.current;
    const archLine = archLineRef.current;

    if (!section || !isSceneMode || reducedMotion) {
      return;
    }

    const ctx = gsap.context(() => {
      if (!isActive) {
        if (mediaReveal) {
          gsap.set(mediaReveal, {
            clipPath: 'inset(12% 0% 0% 10% round 48px 0px 0px 0px)',
            scale: 1.07,
            opacity: 0.55,
          });
        }
        if (watermark) {
          gsap.set(watermark, { y: direction > 0 ? 34 : -34, scale: 0.94, opacity: 0.02 });
        }
        if (archLine) {
          const length = archLine.getTotalLength();
          gsap.set(archLine, { strokeDasharray: length, strokeDashoffset: length });
        }
        return;
      }

      const tl = gsap.timeline({ delay: 0.1 });

      if (watermark) {
        tl.to(
          watermark,
          {
            y: 0,
            scale: 1,
            opacity: 0.095,
            duration: 1.25,
            ease: 'power3.out',
            onComplete: () => {
              gsap.to(watermark, {
                y: 12,
                x: -6,
                rotation: 2.2,
                duration: 8.5,
                repeat: -1,
                yoyo: true,
                ease: 'sine.inOut',
              });
            },
          },
          0,
        );
      }

      if (mediaReveal) {
        tl.to(
          mediaReveal,
          {
            clipPath: 'inset(0% 0% 0% 0% round 0px 0px 0px 0px)',
            scale: 1.02,
            opacity: 1,
            duration: 1.22,
            ease: 'power3.out',
          },
          0.08,
        );
      }

      if (archLine) {
        tl.to(archLine, { strokeDashoffset: 0, duration: 1.45, ease: 'power2.out' }, 0.28);
      }
    }, section);

    return () => ctx.revert();
  }, [direction, isActive, isSceneMode, reducedMotion]);

  // 60fps interactive multi-layer pointer & touch parallax (desktop mouse + gentle mobile finger drift)
  useEffect(() => {
    const section = sectionRef.current;
    if (!section || reducedMotion || !isActive) {
      return;
    }

    const createLayer = (el: Element | null, xAmp: number, yAmp: number, duration = 0.85) => {
      if (!el) return null;
      return {
        xTo: gsap.quickTo(el, 'x', { duration, ease: 'power3.out' }),
        yTo: gsap.quickTo(el, 'y', { duration, ease: 'power3.out' }),
        xAmp,
        yAmp,
      };
    };

    const layers = [
      createLayer(glowParallaxRef.current, -28, -22, 1.15),
      createLayer(watermarkParallaxRef.current, -22, -16, 1.05),
      createLayer(headlineParallaxRef.current, 10, 6, 0.72),
      createLayer(bodyParallaxRef.current, 5, 3, 0.82),
      createLayer(quoteParallaxRef.current, 8, 4.5, 0.78),
      createLayer(mediaParallaxRef.current, 14, 7, 0.95),
      createLayer(curvesParallaxRef.current, -10, 0, 1.0),
    ].filter((item): item is NonNullable<typeof item> => item !== null);

    const applyTarget = (nx: number, ny: number) => {
      for (const layer of layers) {
        layer.xTo(nx * layer.xAmp);
        layer.yTo(ny * layer.yAmp);
      }
    };

    const handlePointerMove = (event: PointerEvent) => {
      const rect = section.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const nx = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
      const ny = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
      const strength = event.pointerType === 'touch' ? 0.65 : 1;
      applyTarget(nx * strength, ny * strength);
    };

    const handlePointerLeave = () => {
      applyTarget(0, 0);
    };

    section.addEventListener('pointermove', handlePointerMove, { passive: true });
    section.addEventListener('pointerleave', handlePointerLeave, { passive: true });
    section.addEventListener('pointerup', handlePointerLeave, { passive: true });
    section.addEventListener('pointercancel', handlePointerLeave, { passive: true });

    return () => {
      section.removeEventListener('pointermove', handlePointerMove);
      section.removeEventListener('pointerleave', handlePointerLeave);
      section.removeEventListener('pointerup', handlePointerLeave);
      section.removeEventListener('pointercancel', handlePointerLeave);
      applyTarget(0, 0);
    };
  }, [isActive, reducedMotion]);

  const handleScrollToVision = () => {
    if (goToScene) {
      goToScene(SECTION_IDS.aboutUs);
      return;
    }
    const target = document.getElementById(SECTION_IDS.aboutUs);
    if (target) {
      target.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
    }
  };

  const revealTextProps = (delay: number, yOffset = 20) =>
    reducedMotion
      ? {}
      : isSceneMode
        ? {
            initial: { opacity: 0, y: yOffset, filter: 'blur(4px)' },
            animate: isActive
              ? { opacity: 1, y: 0, filter: 'blur(0px)' }
              : { opacity: 0, y: yOffset, filter: 'blur(4px)' },
            transition: {
              duration: isActive ? 0.85 : 0.25,
              delay: isActive ? delay : 0,
              ease: EDITORIAL_EASE,
            },
          }
        : {
            initial: { opacity: 0, y: yOffset, filter: 'blur(4px)' },
            whileInView: { opacity: 1, y: 0, filter: 'blur(0px)' },
            viewport: { once: true, amount: 0.2 },
            transition: { duration: 0.8, delay, ease: EDITORIAL_EASE },
          };

  return (
    <section
      ref={sectionRef}
      id={SECTION_IDS.ourStory}
      aria-labelledby="our-story-heading"
      className="relative isolate flex min-h-[100dvh] w-full flex-col justify-between overflow-x-clip bg-[#FCE7C9] text-espresso-brown lg:h-full lg:overflow-hidden lg:bg-warm-ivory"
    >
      {/* Seamless warm cream backdrop matching the exact mobile S-curve tone; sunlit gradient on desktop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-20 bg-[#FCE7C9] lg:bg-[linear-gradient(180deg,#E5B57E_0%,#EED0A7_12%,#F5E9D0_38%,#F5E9D0_100%)]"
      />

      {/* Living sunlit ambient glow with interactive parallax & gentle breathing pulse */}
      <div
        ref={glowParallaxRef}
        aria-hidden="true"
        className="pointer-events-none absolute -top-[12%] right-[-20%] -z-10 h-[58%] w-[100%] will-change-transform lg:top-[-14%] lg:left-[6%] lg:right-auto lg:h-[82%] lg:w-[72%]"
      >
        <motion.div
          animate={
            reducedMotion || !isActive
              ? undefined
              : {
                  opacity: [0.46, 0.78, 0.46],
                  scale: [1, 1.08, 1],
                  x: [0, -14, 0],
                  y: [0, 10, 0],
                }
          }
          transition={
            reducedMotion
              ? undefined
              : { duration: 8.2, repeat: Infinity, ease: 'easeInOut' }
          }
          className="h-full w-full bg-[radial-gradient(ellipse_at_center,rgba(255,214,153,0.48)_0%,rgba(255,214,153,0)_68%)] lg:bg-[radial-gradient(ellipse_at_center,rgba(255,249,239,0.72)_0%,rgba(255,249,239,0)_70%)]"
        />
      </div>

      {/* Whisper-soft drifting golden sunlight dust motes connecting seamlessly to the Hero atmosphere */}
      {!reducedMotion && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 overflow-hidden"
        >
          {SUN_MOTES.map((mote, index) => (
            <motion.span
              key={index}
              style={{
                left: mote.left,
                top: mote.top,
                width: mote.size,
                height: mote.size,
              }}
              initial={{ opacity: 0, x: 0, y: 10 }}
              animate={
                isActive
                  ? {
                      opacity: [0, mote.opacity, mote.opacity * 0.6, 0],
                      x: [0, mote.driftX * 0.6, mote.driftX],
                      y: [12, mote.driftY * 0.5, mote.driftY],
                    }
                  : { opacity: 0 }
              }
              transition={{
                duration: mote.duration,
                delay: mote.delay,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
              className="absolute rounded-full bg-[radial-gradient(circle,#FFF9EF_0%,rgba(245,201,132,0.7)_55%,rgba(245,201,132,0)_100%)] will-change-transform"
            />
          ))}
        </div>
      )}

      {/* Oversized embossed KIA Café watermark logo with layered parallax & slow ambient float */}
      <div
        ref={watermarkParallaxRef}
        aria-hidden="true"
        className="pointer-events-none absolute top-[10%] right-[-16%] -z-10 w-[min(82vw,440px)] will-change-transform select-none sm:top-[8%] sm:right-[-8%] sm:w-[min(64vw,480px)] lg:top-[-2%] lg:right-auto lg:left-[16%] lg:w-[min(56vw,780px)]"
      >
        <div ref={watermarkFloatRef} className="w-full opacity-[0.095] will-change-transform">
          <img
            src={kiaLogo}
            alt=""
            className="block h-auto w-full object-contain -rotate-[6deg] [filter:brightness(0.72)_sepia(0.45)_contrast(1.15)]"
            draggable={false}
          />
        </div>
      </div>

      {/* Delicate sweeping Espresso Brown arch accent along the upper-right frame (desktop) */}
      <svg
        aria-hidden="true"
        viewBox="0 0 600 220"
        fill="none"
        className="pointer-events-none absolute top-0 right-[8%] z-20 hidden w-[36vw] max-w-[520px] lg:block"
      >
        <path
          ref={archLineRef}
          d="M28 214 C 138 66, 336 22, 592 8"
          stroke="#2D160E"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
      </svg>

      {/* Main editorial stage: faithful left-aligned stack on mobile matching mockup, asymmetric split on desktop */}
      <div className="relative z-10 mx-auto flex min-h-[100dvh] w-full max-w-[1680px] flex-1 flex-col justify-between pt-[max(clamp(6.8rem,15.5dvh,9.5rem),calc(env(safe-area-inset-top)_+_5.5rem))] lg:h-full lg:justify-center lg:pt-[clamp(7.5rem,17dvh,10.5rem)] lg:pb-16">
        {/* Top / Left column — layered animated editorial storytelling */}
        <div className="relative z-30 flex w-full flex-1 flex-col items-start justify-center px-5 pb-[clamp(0.15rem,0.9dvh,0.75rem)] text-left sm:px-10 md:px-14 lg:w-[46%] lg:max-w-[650px] lg:flex-none lg:pb-0 lg:pr-4 lg:pl-14 xl:pl-24">
          {/* Expressive Inter Black headline with parallax depth & weighted masked reveal */}
          <div ref={headlineParallaxRef} className="w-full will-change-transform">
            <h2
              id="our-story-heading"
              className="font-display text-[clamp(2rem,min(10.8vw,5.8dvh),3.95rem)] font-black leading-[0.90] tracking-[-0.05em] text-[#2D160E] [font-feature-settings:'cv02','cv03','cv04','cv11'] sm:text-[clamp(2.85rem,min(7.4vw,5.9dvh),4.5rem)] lg:text-[clamp(3.55rem,5.2vw,5.4rem)] lg:leading-[0.92]"
            >
              {HEADLINE_LINES.map((line, index) => (
                <span key={line} className="block overflow-hidden pb-[0.06em]">
                  <motion.span
                    {...(reducedMotion
                      ? {}
                      : isSceneMode
                        ? {
                            initial: { y: '112%', rotate: 1.6, scale: 1.03, opacity: 0 },
                            animate: isActive
                              ? { y: '0%', rotate: 0, scale: 1, opacity: 1 }
                              : { y: '112%', rotate: 1.6, scale: 1.03, opacity: 0 },
                            transition: {
                              duration: isActive ? 0.92 : 0.22,
                              delay: isActive ? 0.2 + index * 0.13 : 0,
                              ease: EDITORIAL_EASE,
                            },
                          }
                        : {
                            initial: { y: '112%', rotate: 1.6, scale: 1.03, opacity: 0 },
                            whileInView: { y: '0%', rotate: 0, scale: 1, opacity: 1 },
                            viewport: { once: true, amount: 0.25 },
                            transition: {
                              duration: 0.9,
                              delay: index * 0.13,
                              ease: EDITORIAL_EASE,
                            },
                          })}
                    className="block origin-bottom-left will-change-transform"
                  >
                    {line}
                  </motion.span>
                </span>
              ))}
            </h2>
          </div>

          {/* Narrative copy — optical blur-to-sharp entrance & gentle parallax layer */}
          <div
            ref={bodyParallaxRef}
            className="mt-[clamp(0.45rem,1.55dvh,1.3rem)] max-w-[23.5rem] space-y-[clamp(0.36rem,1.2dvh,1rem)] font-body text-[clamp(0.77rem,min(3.55vw,1.98dvh),1.03rem)] font-normal leading-[1.34] tracking-[-0.012em] text-[#3B2118] will-change-transform sm:max-w-[32rem] sm:leading-[1.44] lg:mt-8 lg:space-y-6 lg:text-[1.11rem] lg:leading-[1.58]"
          >
            <motion.p {...revealTextProps(0.46, 20)}>
              As a university student, finding convenient, affordable and reliable breakfast options
              wasn&apos;t always easy.
            </motion.p>

            <motion.p {...revealTextProps(0.6, 20)}>
              Students often had to settle for junk food or roadside food vendors, where food
              quality and hygiene could be uncertain.
            </motion.p>
          </div>

          {/* Concluding brand vision callout with self-drawing vertical accent bar & slide-in copy */}
          <div ref={quoteParallaxRef} className="w-full will-change-transform">
            <blockquote className="relative mt-[clamp(0.46rem,1.6dvh,1.4rem)] max-w-[24rem] pl-4 font-body text-[clamp(0.76rem,min(3.45vw,1.93dvh),1.01rem)] leading-[1.36] tracking-[-0.012em] text-[#3B2118] sm:max-w-[33rem] sm:pl-5 sm:leading-[1.45] lg:mt-9 lg:text-[1.07rem] lg:leading-[1.58]">
              <motion.span
                aria-hidden="true"
                {...(reducedMotion
                  ? {}
                  : {
                      initial: { scaleY: 0 },
                      animate: isActive ? { scaleY: 1 } : { scaleY: 0 },
                      transition: {
                        duration: isActive ? 0.78 : 0.2,
                        delay: isActive ? 0.68 : 0,
                        ease: EDITORIAL_EASE,
                      },
                    })}
                className="absolute inset-y-0 left-0 w-[4px] origin-top rounded-full bg-[#9B5C2E] lg:w-[3.5px] lg:bg-[#70452F]"
              />
              <motion.span
                className="block"
                {...(reducedMotion
                  ? {}
                  : {
                      initial: { opacity: 0, x: -16, filter: 'blur(3px)' },
                      animate: isActive
                        ? { opacity: 1, x: 0, filter: 'blur(0px)' }
                        : { opacity: 0, x: -16, filter: 'blur(3px)' },
                      transition: {
                        duration: isActive ? 0.82 : 0.22,
                        delay: isActive ? 0.74 : 0,
                        ease: EDITORIAL_EASE,
                      },
                    })}
              >
                <strong className="font-bold tracking-[-0.016em] text-[#2D160E]">
                  KIA Café was born to offer a better breakfast experience,
                </strong>{' '}
                built on convenience, affordability, quality and a welcoming environment.
              </motion.span>
            </blockquote>
          </div>

          {/* Desktop-only tactile Our Vision pill link with gentle arrow pulse */}
          <motion.div
            {...(reducedMotion
              ? {}
              : {
                  initial: { opacity: 0, y: 16, scale: 0.94 },
                  animate: isActive
                    ? { opacity: 1, y: 0, scale: 1 }
                    : { opacity: 0, y: 16, scale: 0.94 },
                  transition: {
                    duration: isActive ? 0.75 : 0.2,
                    delay: isActive ? 0.88 : 0,
                    ease: EDITORIAL_EASE,
                  },
                })}
            className="mt-9 hidden lg:block lg:mt-10"
          >
            <button
              type="button"
              onClick={handleScrollToVision}
              className="group inline-flex cursor-pointer items-center gap-3 rounded-full bg-[linear-gradient(180deg,#B47443_0%,#94572B_100%)] px-7 py-3.5 font-body text-[0.95rem] font-semibold tracking-[0.012em] text-cream-white shadow-[0_14px_28px_-12px_rgba(45,22,14,0.5),inset_0_1px_0_rgba(255,249,239,0.28)] transition-all duration-300 hover:brightness-105 active:scale-[0.97] focus-visible:outline-espresso-brown"
            >
              <span>Our Vision</span>
              <motion.span
                aria-hidden="true"
                animate={reducedMotion || !isActive ? undefined : { x: [0, 4, 0] }}
                transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut', delay: 1.4 }}
                className="inline-flex"
              >
                <ArrowRight className="h-4 w-4 transition-transform duration-300 ease-out group-hover:translate-x-1" />
              </motion.span>
            </button>
          </motion.div>
        </div>

        {/* Mobile / Tablet full-bleed S-curve café photograph with Our Vision locked inside the exact dip pocket */}
        <motion.div
          {...(reducedMotion
            ? {}
            : {
                initial: { opacity: 0, y: 28 },
                animate: isActive ? { opacity: 1, y: 0 } : { opacity: 0, y: 28 },
                transition: {
                  duration: isActive ? 0.95 : 0.24,
                  delay: isActive ? 0.16 : 0,
                  ease: EDITORIAL_EASE,
                },
              })}
          className="relative z-20 mt-auto w-full shrink-0 lg:hidden"
        >
          <div className="relative mx-auto w-full overflow-hidden">
            {/* Real interactive Our Vision button pinned precisely to the mockup's S-curve dip coordinates */}
            <motion.button
              type="button"
              onClick={handleScrollToVision}
              {...(reducedMotion
                ? {}
                : {
                    initial: { opacity: 0, y: 12, scale: 0.92 },
                    animate: isActive
                      ? { opacity: 1, y: 0, scale: 1 }
                      : { opacity: 0, y: 12, scale: 0.92 },
                    transition: {
                      duration: isActive ? 0.72 : 0.2,
                      delay: isActive ? 0.86 : 0,
                      ease: EDITORIAL_EASE,
                    },
                  })}
              className="group absolute top-[3.6%] left-[6.4%] z-30 inline-flex h-[12.2%] cursor-pointer items-center gap-2 rounded-full bg-[linear-gradient(180deg,#B47443_0%,#94572B_100%)] px-[clamp(1.05rem,5.2vw,1.95rem)] font-body text-[clamp(0.82rem,3.85vw,1.08rem)] font-semibold tracking-[0.015em] text-cream-white shadow-[0_12px_24px_-10px_rgba(45,22,14,0.52),inset_0_1px_0_rgba(255,249,239,0.28)] transition-all duration-300 hover:brightness-105 active:scale-[0.97] focus-visible:outline-espresso-brown sm:gap-3"
            >
              <span className="whitespace-nowrap">Our Vision</span>
              <motion.span
                aria-hidden="true"
                animate={reducedMotion || !isActive ? undefined : { x: [0, 3.5, 0] }}
                transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut', delay: 1.4 }}
                className="inline-flex shrink-0"
              >
                <ArrowRight className="h-[1em] w-[1em] transition-transform duration-300 ease-out group-hover:translate-x-1" />
              </motion.span>
            </motion.button>

            <motion.img
              src={ourStoryCafeMobile}
              alt="Two university students smiling and sharing morning coffee at The Kids in Africa Café"
              initial={reducedMotion ? undefined : { scale: 1.045 }}
              animate={
                reducedMotion
                  ? undefined
                  : isActive
                    ? { scale: [1.0, 1.022, 1.0] }
                    : { scale: 1.045 }
              }
              transition={
                reducedMotion
                  ? undefined
                  : isActive
                    ? { duration: 12, repeat: Infinity, ease: 'easeInOut', delay: 0.4 }
                    : { duration: 0.25 }
              }
              className="block h-auto w-full origin-bottom select-none will-change-transform [filter:contrast(1.07)_saturate(1.14)_brightness(1.02)_drop-shadow(0_-6px_18px_rgba(112,69,47,0.1))]"
              draggable={false}
            />
          </div>
        </motion.div>

        {/* Desktop full-bleed warm café breakfast photograph with interactive parallax & studio color grade */}
        <div className="relative z-10 hidden lg:pointer-events-none lg:absolute lg:right-0 lg:-bottom-[2%] lg:block lg:w-[63%] lg:max-w-[1060px] xl:w-[61%]">
          <div ref={mediaParallaxRef} className="relative w-full will-change-transform">
            <div ref={mediaRevealRef} className="relative w-full will-change-transform">
              <img
                src={ourStoryCafe}
                alt="Two university students smiling and sharing morning coffee at The Kids in Africa Café"
                className="block h-auto w-full object-cover object-bottom select-none [filter:contrast(1.07)_saturate(1.14)_brightness(1.02)_drop-shadow(-10px_-4px_26px_rgba(112,69,47,0.11))]"
                draggable={false}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Smooth Sand Beige curved arc echoing the reference composition along the bottom (desktop only) */}
      <svg
        ref={curvesParallaxRef}
        aria-hidden="true"
        viewBox="0 0 1440 120"
        preserveAspectRatio="none"
        className="pointer-events-none absolute bottom-0 -left-4 z-20 hidden h-[96px] w-[calc(100%+32px)] will-change-transform lg:block"
      >
        <path d="M405 120 C 520 18, 695 14, 835 120 Z" fill="#D9BD91" fillOpacity="0.6" />
        <path d="M1110 120 C 1250 106, 1365 64, 1440 8 V120 Z" fill="#3B2118" />
      </svg>
    </section>
  );
}
