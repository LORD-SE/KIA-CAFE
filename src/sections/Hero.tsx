import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { RotateCcw } from 'lucide-react';
import kiaKioskCutout from '@/assets/images/kia-kiosk-cutout.webp';
import puddleSettledLayer from '@/assets/images/puddle-settled-layer.webp';
import { HeroAtmosphereCanvas } from '@/components/HeroAtmosphereCanvas';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { createParallaxTween, gsap } from '@/lib/animations';
import { BRAND_META, SECTION_IDS } from '@/lib/constants';

export function Hero() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const shadowLayerRef = useRef<HTMLDivElement | null>(null);
  const sunPulseRef = useRef<HTMLDivElement | null>(null);
  const floorRef = useRef<HTMLDivElement | null>(null);
  const shockwaveRef = useRef<HTMLDivElement | null>(null);
  const lineOneWrapRef = useRef<HTMLSpanElement | null>(null);
  const lineTwoWrapRef = useRef<HTMLSpanElement | null>(null);
  const brandLeftRef = useRef<HTMLDivElement | null>(null);
  const brandRightRef = useRef<HTMLDivElement | null>(null);
  const brandMobileRef = useRef<HTMLDivElement | null>(null);
  const kioskRef = useRef<HTMLDivElement | null>(null);
  const contactShadowRef = useRef<HTMLDivElement | null>(null);
  const reflectionRef = useRef<HTMLDivElement | null>(null);
  const puddleLayerRef = useRef<HTMLDivElement | null>(null);

  const reducedMotion = useReducedMotion();
  const [isSettled, setIsSettled] = useState<boolean>(() => reducedMotion);
  const [runKey, setRunKey] = useState<number>(0);

  // Subtle sunlit wall scroll parallax
  useEffect(() => {
    const section = sectionRef.current;
    const shadowLayer = shadowLayerRef.current;
    if (!section || !shadowLayer) {
      return;
    }

    const ctx = gsap.context(() => {
      createParallaxTween(shadowLayer, section, -7);
    }, section);

    return () => ctx.revert();
  }, []);

  // Gentle breathing morning sunlight glow across the wall
  useEffect(() => {
    const sunPulse = sunPulseRef.current;
    if (!sunPulse || reducedMotion) {
      return;
    }

    const ctx = gsap.context(() => {
      gsap.to(sunPulse, {
        opacity: 0.72,
        scale: 1.06,
        duration: 6.8,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
      });
    }, sectionRef);

    return () => ctx.revert();
  }, [reducedMotion]);

  // Unified master choreography:
  // 1. Fade in "Good Morning / Africa"
  // 2. Heavy kiosk drops & physically crushes it down into the floor
  // 3. Kiosk settles permanently stationary with floor reflection
  // 4. Razor-sharp "The Kids In / Africa Café" scales smoothly up into place
  useEffect(() => {
    const stage = stageRef.current;
    const floor = floorRef.current;
    const shockwave = shockwaveRef.current;
    const lineOneWrap = lineOneWrapRef.current;
    const lineTwoWrap = lineTwoWrapRef.current;
    const brandLeft = brandLeftRef.current;
    const brandRight = brandRightRef.current;
    const brandMobile = brandMobileRef.current;
    const kiosk = kioskRef.current;
    const contactShadow = contactShadowRef.current;
    const reflection = reflectionRef.current;
    const puddleLayer = puddleLayerRef.current;

    if (
      !stage ||
      !floor ||
      !shockwave ||
      !lineOneWrap ||
      !lineTwoWrap ||
      !brandLeft ||
      !brandRight ||
      !brandMobile ||
      !kiosk ||
      !contactShadow ||
      !reflection ||
      !puddleLayer
    ) {
      return;
    }

    if (reducedMotion) {
      setIsSettled(true);
      gsap.set(stage, { x: 0, y: 0 });
      gsap.set(floor, { opacity: 1 });
      gsap.set(shockwave, { opacity: 0, scale: 1 });
      gsap.set([lineOneWrap, lineTwoWrap], { opacity: 0 });
      gsap.set([brandLeft, brandRight, brandMobile], { opacity: 1, scale: 1, y: 0 });
      gsap.set(kiosk, { y: 0, rotation: 0, scaleX: 1, scaleY: 1, filter: 'blur(0px)' });
      gsap.set(contactShadow, { opacity: 0.62, scaleX: 1, scaleY: 1 });
      gsap.set(reflection, { opacity: 0.24, scaleY: -1 });
      gsap.set(puddleLayer, { opacity: 0.78, scaleX: 1, scaleY: 1 });
      return;
    }

    setIsSettled(false);

    const ctx = gsap.context(() => {
      gsap.set(stage, { x: 0, y: 0 });
      gsap.set(floor, { opacity: 0 });
      gsap.set(shockwave, { opacity: 0, scaleX: 0.35, scaleY: 0.45 });
      gsap.set([lineOneWrap, lineTwoWrap], {
        opacity: 0,
        y: 26,
        scaleX: 1,
        scaleY: 1,
        filter: 'blur(0px)',
        transformOrigin: '50% 100%',
      });
      gsap.set(brandLeft, {
        opacity: 0,
        scale: 0.78,
        y: 16,
        transformOrigin: '100% 50%',
      });
      gsap.set(brandRight, {
        opacity: 0,
        scale: 0.78,
        y: 16,
        transformOrigin: '0% 50%',
      });
      gsap.set(brandMobile, {
        opacity: 0,
        scale: 0.8,
        y: 14,
        transformOrigin: '50% 50%',
      });
      gsap.set(kiosk, {
        y: '-120vh',
        rotation: -1.4,
        scaleX: 0.98,
        scaleY: 1.04,
        filter: 'blur(1.2px)',
        transformOrigin: '50% 97%',
      });
      gsap.set(contactShadow, { opacity: 0, scaleX: 0.2, scaleY: 0.45 });
      gsap.set(reflection, { opacity: 0, scaleY: -0.94, transformOrigin: '50% 0%' });
      gsap.set(puddleLayer, {
        opacity: 0,
        scaleX: 0.62,
        scaleY: 0.72,
        transformOrigin: '50% 55%',
      });

      const tl = gsap.timeline({
        onComplete: () => {
          setIsSettled(true);
        },
      });

      // === ACT 1: Calm, unhurried fade-in of "Good Morning / Africa" ===
      tl.to(
        lineOneWrap,
        {
          opacity: 1,
          y: 0,
          duration: 1.35,
          ease: 'power2.out',
        },
        0.35,
      ).to(
        lineTwoWrap,
        {
          opacity: 1,
          y: 0,
          duration: 1.35,
          ease: 'power2.out',
        },
        0.72,
      );

      // Generous breathable hold before the kiosk falls
      const dropStart = 3.15;

      // === ACT 2: Floor fades in calmly & heavy kiosk slams down the center at full speed ===
      tl.to(floor, { opacity: 1, duration: 0.85, ease: 'power2.out' }, dropStart - 0.12);

      tl.to(
        kiosk,
        {
          y: 0,
          rotation: 0,
          scaleX: 1,
          scaleY: 1,
          filter: 'blur(0px)',
          duration: 0.52,
          ease: 'power4.in',
        },
        dropStart,
      );

      tl.to(
        contactShadow,
        {
          opacity: 0.7,
          scaleX: 1.08,
          scaleY: 1,
          duration: 0.52,
          ease: 'power4.in',
        },
        dropStart,
      );

      // Physical crush synchronized with the fast drop: line 1 hits first and compresses down into line 2
      tl.to(
        lineOneWrap,
        {
          scaleY: 0.14,
          scaleX: 1.15,
          y: '1.15em',
          duration: 0.14,
          ease: 'power4.in',
        },
        dropStart + 0.36,
      ).to(
        lineOneWrap,
        {
          opacity: 0,
          filter: 'blur(1.5px)',
          duration: 0.13,
          ease: 'power2.in',
        },
        dropStart + 0.48,
      );

      // Line 2 flattens hard into the sunlit floor directly under the stall base
      tl.to(
        lineTwoWrap,
        {
          scaleY: 0.08,
          scaleX: 1.24,
          y: '0.68em',
          duration: 0.12,
          ease: 'power4.in',
        },
        dropStart + 0.42,
      ).to(
        lineTwoWrap,
        {
          opacity: 0,
          filter: 'blur(2px)',
          duration: 0.14,
          ease: 'power2.in',
        },
        dropStart + 0.51,
      );

      // === IMPACT (t = dropStart + 0.52s) ===
      const impact = dropStart + 0.52;

      // Damped camera shake
      tl.to(stage, { y: 10, x: -3.5, duration: 0.075, ease: 'power2.out' }, impact)
        .to(stage, { y: -5.5, x: 2.5, duration: 0.095, ease: 'power2.inOut' })
        .to(stage, { y: 2.5, x: -1.2, duration: 0.11, ease: 'power2.inOut' })
        .to(stage, { y: -0.8, x: 0.5, duration: 0.12, ease: 'power2.inOut' })
        .to(stage, { y: 0, x: 0, duration: 0.2, ease: 'power3.out' });

      // Crisp architectural compression & grounded rebound — then 100% stationary
      tl.to(
        kiosk,
        {
          scaleX: 1.045,
          scaleY: 0.94,
          duration: 0.13,
          ease: 'power2.out',
        },
        impact,
      )
        .to(kiosk, {
          scaleX: 0.99,
          scaleY: 1.012,
          duration: 0.24,
          ease: 'power2.inOut',
        })
        .to(kiosk, {
          scaleX: 1,
          scaleY: 1,
          duration: 0.36,
          ease: 'power3.out',
        });

      // Subtle warm impact ripple along the floor
      tl.to(
        shockwave,
        {
          opacity: 0.46,
          scaleX: 0.78,
          scaleY: 0.7,
          duration: 0.14,
          ease: 'power2.out',
        },
        impact,
      ).to(
        shockwave,
        {
          opacity: 0,
          scaleX: 2.1,
          scaleY: 1.15,
          duration: 0.95,
          ease: 'power2.out',
        },
        impact + 0.14,
      );

      // Subtle dark ooze under the kiosk feet (barely hinting at melted text)
      tl.to(
        puddleLayer,
        {
          opacity: 0.78,
          scaleX: 1,
          scaleY: 1,
          duration: 1.45,
          ease: 'power2.out',
        },
        impact + 0.12,
      );

      tl.to(
        contactShadow,
        {
          opacity: 0.62,
          scaleX: 1,
          duration: 0.85,
          ease: 'power2.out',
        },
        impact + 0.18,
      );

      tl.to(
        reflection,
        {
          opacity: 0.24,
          scaleY: -1,
          duration: 1.25,
          ease: 'power2.out',
        },
        impact + 0.32,
      );

      // === ACT 3: Smooth, unhurried scale-up reveal of "The Kids In / Africa Café" ===
      const brandStart = impact + 0.85;

      tl.to(
        brandLeft,
        {
          opacity: 1,
          scale: 1,
          y: 0,
          duration: 1.05,
          ease: 'power3.out',
        },
        brandStart,
      )
        .to(
          brandRight,
          {
            opacity: 1,
            scale: 1,
            y: 0,
            duration: 1.05,
            ease: 'power3.out',
          },
          brandStart + 0.26,
        )
        .to(
          brandMobile,
          {
            opacity: 1,
            scale: 1,
            y: 0,
            duration: 1.1,
            ease: 'power3.out',
          },
          brandStart + 0.08,
        );
    }, sectionRef);

    return () => ctx.revert();
  }, [runKey, reducedMotion]);

  const handleReplay = useCallback(() => {
    setRunKey((prev) => prev + 1);
  }, []);

  return (
    <section
      ref={sectionRef}
      id={SECTION_IDS.hero}
      aria-label={BRAND_META.fullName}
      className="relative flex h-[100dvh] min-h-[100dvh] w-full items-center justify-center overflow-hidden bg-[#E5B682]"
    >
      {/* Sunlit plaster wall & window-mullion shadow layer */}
      <div
        ref={shadowLayerRef}
        aria-hidden="true"
        className="pointer-events-none absolute -inset-y-[10%] inset-x-0"
      >
        <svg
          className="h-full w-full"
          viewBox="0 0 1672 941"
          preserveAspectRatio="xMidYMid slice"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <linearGradient id="kiaWallBase" x1="0%" y1="0%" x2="100%" y2="85%">
              <stop offset="0%" stopColor="#D4A270" />
              <stop offset="32%" stopColor="#E6B884" />
              <stop offset="68%" stopColor="#E7BC8A" />
              <stop offset="100%" stopColor="#DDA977" />
            </linearGradient>

            <linearGradient id="kiaSunBeam" x1="15%" y1="15%" x2="95%" y2="85%">
              <stop offset="0%" stopColor="#FCE0BA" stopOpacity="0.95" />
              <stop offset="48%" stopColor="#FDE5C2" stopOpacity="1" />
              <stop offset="100%" stopColor="#FAD5A5" stopOpacity="0.88" />
            </linearGradient>

            <radialGradient id="kiaWarmGlow" cx="62%" cy="46%" r="58%">
              <stop offset="0%" stopColor="#FFE9C7" stopOpacity="0.62" />
              <stop offset="55%" stopColor="#F9CFA0" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#D4A270" stopOpacity="0" />
            </radialGradient>

            <radialGradient id="kiaCornerVignette" cx="8%" cy="18%" r="52%">
              <stop offset="0%" stopColor="#CA9460" stopOpacity="0.6" />
              <stop offset="100%" stopColor="#CA9460" stopOpacity="0" />
            </radialGradient>

            <filter id="kiaSoftShadow" x="-15%" y="-15%" width="130%" height="130%">
              <feGaussianBlur stdDeviation="20" />
            </filter>

            <filter id="kiaHeavyShadow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="34" />
            </filter>

            <filter id="kiaPlasterGrain" x="0%" y="0%" width="100%" height="100%">
              <feTurbulence
                type="fractalNoise"
                baseFrequency="0.8"
                numOctaves="2"
                stitchTiles="stitch"
              />
              <feColorMatrix type="saturate" values="0" />
            </filter>

            <clipPath id="kiaCanvasClip">
              <rect x="0" y="0" width="1672" height="941" />
            </clipPath>
          </defs>

          <g clipPath="url(#kiaCanvasClip)">
            <rect x="0" y="0" width="1672" height="941" fill="url(#kiaWallBase)" />

            <g filter="url(#kiaSoftShadow)">
              <polygon
                points="-40,560 980,85 1110,10 1740,-40 1740,1000 -40,1000"
                fill="url(#kiaSunBeam)"
              />
              <polygon
                points="680,-40 1050,-40 940,150 610,190"
                fill="#DEAE7C"
                opacity="0.72"
              />
            </g>

            <rect x="0" y="0" width="1672" height="941" fill="url(#kiaWarmGlow)" />

            <g fill="#DCAB79" filter="url(#kiaSoftShadow)">
              <polygon points="-80,455 1120,-60 1165,20 -80,535" opacity="0.62" />
              <polygon points="-80,695 1740,-50 1765,40 -80,785" opacity="0.5" />
              <polygon points="-80,930 1740,175 1765,260 -80,1020" opacity="0.54" />
              <polygon points="180,1020 1740,415 1765,500 280,1050" opacity="0.48" />
              <polygon points="620,1040 1740,635 1765,715 730,1060" opacity="0.46" />
              <polygon points="1030,1060 1740,820 1765,895 1140,1070" opacity="0.42" />

              <polygon points="1245,-40 1300,-40 1165,1000 1095,1000" opacity="0.76" />
              <polygon points="1450,-40 1515,-40 1385,1000 1310,1000" opacity="0.78" />
              <polygon points="1645,-40 1720,-40 1595,1000 1515,1000" opacity="0.7" />
            </g>

            <g filter="url(#kiaHeavyShadow)" fill="#CE9966">
              <ellipse
                cx="140"
                cy="145"
                rx="460"
                ry="260"
                transform="rotate(-22 140 145)"
                opacity="0.58"
              />
              <ellipse
                cx="640"
                cy="20"
                rx="220"
                ry="95"
                transform="rotate(-14 640 20)"
                opacity="0.34"
              />
              <ellipse
                cx="1580"
                cy="900"
                rx="340"
                ry="200"
                transform="rotate(-18 1580 900)"
                opacity="0.34"
              />
              <ellipse cx="60" cy="940" rx="310" ry="180" opacity="0.32" />
            </g>

            <rect x="0" y="0" width="1672" height="941" fill="url(#kiaCornerVignette)" />

            <g filter="url(#kiaSoftShadow)" fill="#FFEED2" opacity="0.35">
              <polygon points="1310,80 1425,40 1390,220 1275,260" />
              <polygon points="1265,335 1380,295 1345,495 1230,535" />
              <polygon points="1490,255 1610,210 1575,410 1455,455" />
            </g>

            <rect
              x="0"
              y="0"
              width="1672"
              height="941"
              filter="url(#kiaPlasterGrain)"
              opacity="0.032"
              className="hidden mix-blend-multiply sm:block"
            />
          </g>
        </svg>
      </div>

      {/* Gentle breathing morning sunbeam overlay */}
      <div
        ref={sunPulseRef}
        aria-hidden="true"
        className="pointer-events-none absolute -top-[18%] right-[-8%] h-[78vh] w-[62vw] rounded-full bg-[radial-gradient(circle,rgba(255,244,220,0.42)_0%,rgba(253,224,180,0.16)_46%,rgba(253,224,180,0)_74%)] opacity-45 blur-[40px]"
      />

      {/* Camera-shake stage */}
      <div
        ref={stageRef}
        className="relative flex h-[100dvh] min-h-[100dvh] w-full flex-col items-center justify-center px-4 pt-[max(6.5rem,calc(env(safe-area-inset-top)_+_5.2rem))] pb-12 sm:px-8 sm:pt-[max(7.5rem,calc(env(safe-area-inset-top)_+_5.8rem))] sm:pb-16 md:px-12 md:pt-28"
      >
        {/* Warm sunlit reflective studio floor horizon */}
        <div
          ref={floorRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[23vh] opacity-0 bg-[linear-gradient(180deg,rgba(247,213,171,0)_0%,rgba(250,222,184,0.48)_10%,rgba(246,209,161,0.82)_38%,rgba(229,181,126,0.95)_100%)]"
        >
          <div className="h-px w-full bg-cream-white/45" />
        </div>

        {/* Act 1 Intro Headline — smooth fade-in, then physically crushed by the falling stall */}
        <div
          aria-hidden="true"
          className="relative z-20 mx-auto flex w-full max-w-[1440px] flex-col items-center justify-center text-center"
        >
          <p className="flex flex-col items-center font-display text-[clamp(2rem,min(10vw,9.5dvh),4.5rem)] font-black leading-[0.94] tracking-[-0.045em] text-espresso-brown select-none sm:text-[clamp(3.6rem,min(9.6vw,12dvh),6rem)] md:text-[clamp(4.2rem,min(8.1vw,14dvh),8.5rem)] md:leading-[0.92] lg:text-[clamp(5.2rem,min(8.25vw,15dvh),9.25rem)]">
            <span
              ref={lineOneWrapRef}
              className="block whitespace-nowrap opacity-0 will-change-transform"
            >
              Good Morning
            </span>
            <span
              ref={lineTwoWrapRef}
              className="block whitespace-nowrap opacity-0 will-change-transform"
            >
              Africa
            </span>
          </p>
        </div>

        {/* Accessible single semantic h1 */}
        <h1 className="sr-only">The Kids In Africa Café</h1>

        {/* Act 3 Desktop / Widescreen: Razor-sharp editorial framing on left & right of kiosk */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-25 hidden items-center px-5 pt-20 md:grid md:grid-cols-[1fr_min(40vw,60dvh,590px)_1fr] md:px-8 lg:px-14"
        >
          {/* Left lockup — crisp right-aligned inward tension toward the kiosk */}
          <div
            ref={brandLeftRef}
            className="-mt-[2vh] flex flex-col items-end pr-4 text-right opacity-0 will-change-transform lg:pr-12"
          >
            <span className="font-display text-[clamp(2.2rem,4.7vw,5.4rem)] font-black leading-[0.88] tracking-[-0.05em] text-espresso-brown select-none">
              <span className="mb-1.5 block text-[0.34em] font-black uppercase tracking-[0.26em] text-roasted-cocoa">
                The
              </span>
              <span className="block whitespace-nowrap">Kids</span>
              <span className="block whitespace-nowrap">In</span>
            </span>
          </div>

          <div />

          {/* Right lockup — crisp left-aligned outward momentum from the kiosk */}
          <div
            ref={brandRightRef}
            className="-mt-[2vh] flex flex-col items-start pl-4 text-left opacity-0 will-change-transform lg:pl-12"
          >
            <span className="font-display text-[clamp(2.2rem,4.7vw,5.4rem)] font-black leading-[0.88] tracking-[-0.05em] text-espresso-brown select-none">
              <span className="mb-1.5 block text-[0.34em] font-black uppercase tracking-[0.26em] text-roasted-cocoa">
                &nbsp;
              </span>
              <span className="block whitespace-nowrap">Africa</span>
              <span className="block whitespace-nowrap">Café</span>
            </span>
          </div>
        </div>

        {/* Act 3 Mobile / Narrow Viewports: Razor-sharp stacked lockup above the kiosk */}
        <div
          ref={brandMobileRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-[max(clamp(6.5rem,17.5dvh,10.5rem),calc(env(safe-area-inset-top)_+_5.4rem))] z-25 flex flex-col items-center justify-center px-5 text-center opacity-0 will-change-transform md:hidden"
        >
          <span className="mb-1 font-display text-[clamp(0.72rem,min(2.8vw,1.6dvh),0.9rem)] font-black uppercase tracking-[0.32em] text-roasted-cocoa">
            The
          </span>
          <span className="block font-display text-[clamp(1.95rem,min(10.2vw,5.4dvh),3.85rem)] font-black leading-[0.9] tracking-[-0.048em] text-espresso-brown select-none">
            <span className="block whitespace-nowrap">Kids In</span>
            <span className="block whitespace-nowrap">Africa Café</span>
          </span>
        </div>

        {/* Centered Kiosk Anchor Stage */}
        <div className="pointer-events-none absolute inset-x-0 bottom-[clamp(2.5rem,9dvh,6rem)] z-30 flex flex-col items-center justify-end md:bottom-[9.5dvh]">
          <div className="relative flex w-[min(78vw,46dvh,370px)] flex-col items-center justify-end sm:w-[min(62vw,52dvh,470px)] md:w-[min(40vw,60dvh,590px)]">

            {/* Subtle warm shockwave ripple along the floor on impact */}
            <div
              ref={shockwaveRef}
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-[4%] left-1/2 z-10 h-[16%] w-[125%] -translate-x-1/2 rounded-[50%] border border-cream-white/75 opacity-0 blur-[3px]"
            />

            {/* Subtle low-profile dark glossy ooze right beneath the kiosk feet */}
            <div
              ref={puddleLayerRef}
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-[9%] left-[45.5%] z-10 w-[148%] -translate-x-1/2 opacity-0 [mask-image:linear-gradient(to_bottom,transparent_0%,black_28%,black_100%)]"
            >
              <img
                src={puddleSettledLayer}
                alt=""
                decoding="async"
                className="block h-auto w-full object-contain select-none"
                draggable={false}
              />
            </div>

            {/* Directional warm shadow cast leftward by the morning window sunbeam */}
            <div
              ref={contactShadowRef}
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-[2.5%] left-[44%] z-15 h-[9.5%] w-[96%] -translate-x-1/2 rounded-[50%] bg-[radial-gradient(ellipse_at_center,rgba(36,14,4,0.68)_0%,rgba(68,30,10,0.42)_48%,rgba(120,62,24,0)_78%)] blur-[18px] opacity-0"
            />

            {/* Subtle inverted studio floor reflection */}
            <div
              ref={reflectionRef}
              aria-hidden="true"
              className="pointer-events-none absolute top-[95.5%] left-1/2 z-0 w-[94%] -translate-x-1/2 opacity-0 blur-[1.8px] [mask-image:linear-gradient(to_top,rgba(0,0,0,0.72),transparent_54%)]"
            >
              <img
                src={kiaKioskCutout}
                alt=""
                decoding="async"
                className="block h-auto w-full object-contain select-none [filter:sepia(0.18)_saturate(1.06)_brightness(1.02)]"
                draggable={false}
              />
            </div>

            {/* Exact KIA Café Kiosk / Stall — settles permanently centered & stationary */}
            <div ref={kioskRef} className="relative z-25 w-full will-change-transform">
              <img
                src={kiaKioskCutout}
                alt="The Kids in Africa Café kiosk"
                decoding="async"
                fetchPriority="high"
                className="block h-auto w-full object-contain select-none [filter:brightness(1.02)_contrast(0.98)_saturate(1.04)_sepia(0.08)_drop-shadow(0_16px_26px_rgba(52,20,6,0.22))_drop-shadow(-14px_10px_22px_rgba(94,46,18,0.16))]"
                draggable={false}
              />
            </div>
          </div>
        </div>

        {/* Gentle sunlit dust motes drifting across the stationary scene */}
        <HeroAtmosphereCanvas />

        {/* Quiet Replay button after settled state */}
        {isSettled && !reducedMotion && (
          <motion.button
            type="button"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            onClick={handleReplay}
            className="absolute right-[max(1.25rem,env(safe-area-inset-right))] bottom-[max(1.25rem,env(safe-area-inset-bottom))] z-50 inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-espresso-brown/20 bg-cream-white/75 px-3.5 py-2 font-body text-xs font-medium text-espresso-brown backdrop-blur-sm transition-colors hover:bg-sand-beige sm:right-[max(2rem,env(safe-area-inset-right))] sm:bottom-[max(1.5rem,env(safe-area-inset-bottom))]"
            aria-label="Replay hero animation"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Replay</span>
          </motion.button>
        )}
      </div>
    </section>
  );
}
