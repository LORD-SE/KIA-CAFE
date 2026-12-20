import { useEffect, useState } from 'react';

const QUERY = '(orientation: landscape)';

function getInitialLandscape(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) {
    return true;
  }
  return window.matchMedia(QUERY).matches;
}

/**
 * Tracks viewport orientation so heavy portrait/landscape studio assets are
 * never downloaded or kept decoded in GPU memory at the same time.
 */
export function useIsLandscape(): boolean {
  const [isLandscape, setIsLandscape] = useState<boolean>(getInitialLandscape);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) {
      return;
    }
    const mq = window.matchMedia(QUERY);
    const onChange = (event: MediaQueryListEvent) => setIsLandscape(event.matches);
    setIsLandscape(mq.matches);

    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', onChange);
      return () => mq.removeEventListener('change', onChange);
    }
    mq.addListener(onChange);
    return () => mq.removeListener(onChange);
  }, []);

  return isLandscape;
}
