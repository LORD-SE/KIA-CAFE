import { useCallback, useEffect, useRef } from 'react';
import Lenis from 'lenis';
import { ScrollTrigger, syncLenisWithScrollTrigger } from '@/lib/animations';
import { useReducedMotion } from './useReducedMotion';

export function useLenis() {
  const lenisRef = useRef<Lenis | null>(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (reducedMotion) {
      lenisRef.current = null;
      ScrollTrigger.refresh();
      return;
    }

    const lenis = new Lenis({
      duration: 1.15,
      easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.5,
    });

    lenisRef.current = lenis;
    const teardownSync = syncLenisWithScrollTrigger(lenis);
    ScrollTrigger.refresh();

    return () => {
      teardownSync();
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [reducedMotion]);

  const scrollTo = useCallback(
    (target: string | number | HTMLElement) => {
      if (lenisRef.current) {
        lenisRef.current.scrollTo(target, { offset: -24 });
        return;
      }

      if (typeof target === 'string') {
        const element = document.querySelector(target);
        element?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
      } else if (typeof target === 'number') {
        window.scrollTo({ top: target, behavior: reducedMotion ? 'auto' : 'smooth' });
      } else {
        target.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
      }
    },
    [reducedMotion],
  );

  return { lenisRef, scrollTo };
}
