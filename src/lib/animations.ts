import gsap from 'gsap';
import { Observer } from 'gsap/Observer';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type Lenis from 'lenis';
import type { Variants } from 'motion/react';

gsap.registerPlugin(Observer, ScrollTrigger);

export { gsap, Observer, ScrollTrigger };

/**
 * Shared Motion easing curve tuned for calm, editorial hospitality transitions.
 */
export const EDITORIAL_EASE = [0.22, 1, 0.36, 1] as const;

/**
 * Default ScrollTrigger timing config for section-level reveals.
 */
export const DEFAULT_SCROLL_TRIGGER: ScrollTrigger.Vars = {
  start: 'top 82%',
  once: true,
};

/**
 * Check whether the user prefers reduced motion in the current browser context.
 */
export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Connect a Lenis smooth-scroll instance to GSAP ScrollTrigger and ticker.
 * Returns a teardown callback to cleanly remove listeners on unmount.
 */
export function syncLenisWithScrollTrigger(lenis: Lenis): () => void {
  const handleScroll = () => {
    ScrollTrigger.update();
  };

  const updateTicker = (time: number) => {
    lenis.raf(time * 1000);
  };

  lenis.on('scroll', handleScroll);
  gsap.ticker.add(updateTicker);
  gsap.ticker.lagSmoothing(0);

  return () => {
    lenis.off('scroll', handleScroll);
    gsap.ticker.remove(updateTicker);
    gsap.ticker.lagSmoothing(500, 33);
  };
}

/**
 * Create a GSAP parallax tween tied to ScrollTrigger.
 * No-ops when reduced motion is enabled.
 */
export function createParallaxTween(
  target: gsap.TweenTarget,
  trigger: gsap.DOMTarget,
  yPercent = -12,
): gsap.core.Tween | null {
  if (prefersReducedMotion()) {
    return null;
  }

  return gsap.to(target, {
    yPercent,
    ease: 'none',
    scrollTrigger: {
      trigger,
      start: 'top bottom',
      end: 'bottom top',
      scrub: true,
    },
  });
}

/**
 * Reusable Motion variants for section entrances, staggered text, and image reveals.
 */
export const sectionFadeVariants: Variants = {
  hidden: { opacity: 0, y: 24 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.7, ease: EDITORIAL_EASE },
  },
};

export const staggerContainerVariants: Variants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.05,
    },
  },
};

export const textRevealVariants: Variants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.65, ease: EDITORIAL_EASE },
  },
};

export const imageRevealVariants: Variants = {
  hidden: { opacity: 0, scale: 1.04 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: { duration: 0.9, ease: EDITORIAL_EASE },
  },
};
