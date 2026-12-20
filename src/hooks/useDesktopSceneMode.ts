import { useEffect, useState } from 'react';
import { useReducedMotion } from './useReducedMotion';

const DESKTOP_SCENE_QUERY = '(min-width: 1024px) and (pointer: fine)';

/**
 * Returns true when the viewport supports locked, full-screen cinematic scene transitions
 * (desktop width + fine pointer + no reduced-motion preference).
 * Touch devices and narrower viewports fall back gracefully to natural vertical scrolling.
 */
export function useDesktopSceneMode(): boolean {
  const reducedMotion = useReducedMotion();
  const [matches, setMatches] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) {
      return false;
    }
    return window.matchMedia(DESKTOP_SCENE_QUERY).matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) {
      return;
    }

    const mediaQuery = window.matchMedia(DESKTOP_SCENE_QUERY);
    const handleChange = (event: MediaQueryListEvent) => {
      setMatches(event.matches);
    };

    setMatches(mediaQuery.matches);
    mediaQuery.addEventListener('change', handleChange);

    return () => {
      mediaQuery.removeEventListener('change', handleChange);
    };
  }, []);

  return matches && !reducedMotion;
}
