import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { gsap, Observer } from '@/lib/animations';
import type { SectionId } from '@/lib/constants';
import { cn } from '@/lib/utils';

export interface SceneDefinition {
  id: SectionId;
  label: string;
  /** Optional dark-surface hint so the subtle right-edge indicator preserves contrast */
  tone?: 'light' | 'dark';
}

interface SceneRegistryEntry {
  panelEl: HTMLElement | null;
  scrollEl: HTMLElement | null;
}

interface SceneScrollContextValue {
  scenes: readonly SceneDefinition[];
  activeIndex: number;
  activeId: SectionId;
  visitedIds: ReadonlySet<SectionId>;
  direction: 1 | -1;
  isSceneMode: boolean;
  isTransitioning: boolean;
  goToScene: (target: SectionId | number | string) => void;
  nextScene: () => void;
  prevScene: () => void;
  registerScene: (id: SectionId, entry: SceneRegistryEntry | null) => void;
}

const SceneScrollContext = createContext<SceneScrollContextValue | null>(null);

const EXIT_DURATION = 0.36;
const ENTER_DURATION = 0.56;
const WHEEL_THRESHOLD = 18;
const TOUCH_THRESHOLD = 42;
const POST_SETTLE_COOLDOWN_MS = 380;

export interface SceneScrollerProviderProps {
  scenes: readonly SceneDefinition[];
  children: ReactNode;
}

export function SceneScrollerProvider({ scenes, children }: SceneScrollerProviderProps) {
  const reducedMotion = useReducedMotion();
  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [visitedIds, setVisitedIds] = useState<Set<SectionId>>(
    () => new Set(scenes.length > 0 ? [scenes[0].id] : []),
  );

  const registryRef = useRef<Map<SectionId, SceneRegistryEntry>>(new Map());
  const activeIndexRef = useRef(0);
  const isAnimatingRef = useRef(false);
  const cooldownUntilRef = useRef(0);
  const lastWheelAbsRef = useRef(0);
  const touchStartYRef = useRef<number | null>(null);
  const touchStartXRef = useRef<number | null>(null);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);

  const applyPanelRestState = useCallback((panelEl: HTMLElement | null, isActive: boolean) => {
    if (!panelEl) {
      return;
    }
    gsap.set(panelEl, {
      y: 0,
      scale: 1,
      zIndex: isActive ? 20 : 0,
      autoAlpha: isActive ? 1 : 0,
      pointerEvents: isActive ? 'auto' : 'none',
    });
  }, []);

  const registerScene = useCallback(
    (id: SectionId, entry: SceneRegistryEntry | null) => {
      if (!entry) {
        registryRef.current.delete(id);
        return;
      }

      registryRef.current.set(id, entry);

      // Immediately isolate newly mounted (e.g., lazy-loaded) slides so zero overlap can occur
      if (!isAnimatingRef.current) {
        const index = scenes.findIndex((scene) => scene.id === id);
        if (index >= 0) {
          applyPanelRestState(entry.panelEl, index === activeIndexRef.current);
        }
      }
    },
    [applyPanelRestState, scenes],
  );

  const markVisited = useCallback((id: SectionId) => {
    setVisitedIds((prev) => {
      if (prev.has(id)) {
        return prev;
      }
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  }, []);

  // Resolve target index from SectionId, '#hash', or number
  const resolveIndex = useCallback(
    (target: SectionId | number | string): number => {
      if (typeof target === 'number') {
        return Math.max(0, Math.min(scenes.length - 1, target));
      }
      const cleanId = target.startsWith('#') ? target.slice(1) : target;
      const found = scenes.findIndex((scene) => scene.id === cleanId);
      return found >= 0 ? found : -1;
    },
    [scenes],
  );

  // Check whether an active slide has remaining internal overflow before flipping to next/prev slide
  const canAdvanceFromInnerScroll = useCallback(
    (dir: 1 | -1): boolean => {
      const currentScene = scenes[activeIndexRef.current];
      const entry = currentScene ? registryRef.current.get(currentScene.id) : undefined;
      const scroller = entry?.scrollEl;
      if (!scroller) {
        return true;
      }

      const maxScroll = scroller.scrollHeight - scroller.clientHeight;
      if (maxScroll <= 6) {
        return true;
      }

      if (dir === 1) {
        return scroller.scrollTop >= maxScroll - 6;
      }
      return scroller.scrollTop <= 6;
    },
    [scenes],
  );

  // Core non-overlapping full-screen slide transition (one slide visible at a time, never stacked)
  const goToScene = useCallback(
    (target: SectionId | number | string) => {
      const nextIndex = resolveIndex(target);
      if (nextIndex < 0) {
        return;
      }

      const targetScene = scenes[nextIndex];
      if (!targetScene) {
        return;
      }

      const fromIndex = activeIndexRef.current;
      if (nextIndex === fromIndex || isAnimatingRef.current) {
        return;
      }

      const fromScene = scenes[fromIndex];
      const fromEntry = fromScene ? registryRef.current.get(fromScene.id) : undefined;
      const toEntry = registryRef.current.get(targetScene.id);

      const moveDir: 1 | -1 = nextIndex > fromIndex ? 1 : -1;
      activeIndexRef.current = nextIndex;
      setDirection(moveDir);
      setActiveIndex(nextIndex);
      markVisited(targetScene.id);

      // Keep URL hash cleanly synced without native anchor jumps
      if (typeof window !== 'undefined' && window.history?.replaceState) {
        window.history.replaceState(null, '', `#${targetScene.id}`);
      }

      // Reset incoming slide scroll position cleanly to its top
      if (toEntry?.scrollEl) {
        toEntry.scrollEl.scrollTop = 0;
      }

      // Instant clean cut for reduced-motion preference or unmounted fallback
      if (reducedMotion || !toEntry?.panelEl) {
        scenes.forEach((scene, index) => {
          const entry = registryRef.current.get(scene.id);
          applyPanelRestState(entry?.panelEl ?? null, index === nextIndex);
        });
        return;
      }

      isAnimatingRef.current = true;
      setIsTransitioning(true);
      timelineRef.current?.kill();

      // Hide all non-participating slides strictly out of sight
      scenes.forEach((scene, index) => {
        if (index !== fromIndex && index !== nextIndex) {
          const entry = registryRef.current.get(scene.id);
          applyPanelRestState(entry?.panelEl ?? null, false);
        }
      });

      const exitOffset = moveDir === 1 ? -42 : 42;
      const enterOffset = moveDir === 1 ? 46 : -46;

      // Guarantee the incoming slide stays completely hidden until outgoing slide clears
      gsap.set(toEntry.panelEl, {
        autoAlpha: 0,
        y: enterOffset,
        scale: 0.985,
        zIndex: 20,
        pointerEvents: 'none',
      });

      const tl = gsap.timeline({
        onComplete: () => {
          scenes.forEach((scene, index) => {
            const entry = registryRef.current.get(scene.id);
            applyPanelRestState(entry?.panelEl ?? null, index === nextIndex);
          });
          isAnimatingRef.current = false;
          setIsTransitioning(false);
          cooldownUntilRef.current = performance.now() + POST_SETTLE_COOLDOWN_MS;
          timelineRef.current = null;
        },
      });

      timelineRef.current = tl;

      // Phase 1: Outgoing slide cleanly exits alone (never overlapping with next slide)
      if (fromEntry?.panelEl) {
        gsap.set(fromEntry.panelEl, { zIndex: 20, pointerEvents: 'none' });
        tl.to(fromEntry.panelEl, {
          autoAlpha: 0,
          y: exitOffset,
          scale: 0.985,
          duration: EXIT_DURATION,
          ease: 'power2.in',
        });
        tl.set(fromEntry.panelEl, { zIndex: 0, y: 0, scale: 1 });
      }

      // Phase 2: Incoming slide smoothly enters alone into the full 100dvh frame
      tl.to(toEntry.panelEl, {
        autoAlpha: 1,
        y: 0,
        scale: 1,
        duration: ENTER_DURATION,
        ease: 'power3.out',
      });
    },
    [applyPanelRestState, markVisited, reducedMotion, resolveIndex, scenes],
  );

  const nextScene = useCallback(() => {
    if (activeIndexRef.current < scenes.length - 1) {
      goToScene(activeIndexRef.current + 1);
    }
  }, [goToScene, scenes.length]);

  const prevScene = useCallback(() => {
    if (activeIndexRef.current > 0) {
      goToScene(activeIndexRef.current - 1);
    }
  }, [goToScene]);

  // Respect initial URL hash on mount (e.g., reloading on #our-story)
  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }

    const initialHash = window.location.hash;
    const initialIdx = initialHash ? resolveIndex(initialHash) : 0;
    const safeIdx = initialIdx >= 0 ? initialIdx : 0;

    activeIndexRef.current = safeIdx;
    setActiveIndex(safeIdx);
    markVisited(scenes[safeIdx].id);

    scenes.forEach((scene, index) => {
      const entry = registryRef.current.get(scene.id);
      applyPanelRestState(entry?.panelEl ?? null, index === safeIdx);
    });
    // Run once on initial mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Lock viewport & handle mouse wheel, touch swipe, and keyboard across desktop + mobile
  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }

    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevHtmlHeight = document.documentElement.style.height;
    const prevHtmlOverscroll = document.documentElement.style.overscrollBehavior;
    const prevBodyOverflow = document.body.style.overflow;
    const prevBodyHeight = document.body.style.height;
    const prevBodyOverscroll = document.body.style.overscrollBehavior;

    document.documentElement.style.overflow = 'hidden';
    document.documentElement.style.height = '100%';
    document.documentElement.style.overscrollBehavior = 'none';
    document.body.style.overflow = 'hidden';
    document.body.style.height = '100%';
    document.body.style.overscrollBehavior = 'none';

    const triggerDirection = (dir: 1 | -1) => {
      if (isAnimatingRef.current || performance.now() < cooldownUntilRef.current) {
        return;
      }
      if (!canAdvanceFromInnerScroll(dir)) {
        return;
      }
      if (dir === 1) {
        nextScene();
      } else {
        prevScene();
      }
    };

    // Mouse wheel / trackpad gesture control via GSAP Observer
    const observer = Observer.create({
      target: window,
      type: 'wheel',
      wheelSpeed: 1,
      tolerance: WHEEL_THRESHOLD,
      preventDefault: false,
      onChangeY: (self) => {
        const delta = self.deltaY;
        const absDelta = Math.abs(delta);
        const now = performance.now();

        if (isAnimatingRef.current || now < cooldownUntilRef.current) {
          lastWheelAbsRef.current = absDelta;
          return;
        }

        // Only fire on a fresh deliberate scroll impulse to block momentum tail double-skips
        const isFreshImpulse =
          absDelta >= WHEEL_THRESHOLD && absDelta >= lastWheelAbsRef.current * 0.55;
        lastWheelAbsRef.current = absDelta;

        if (!isFreshImpulse) {
          return;
        }

        const dir: 1 | -1 = delta > 0 ? 1 : -1;
        triggerDirection(dir);
      },
    });

    // Block native window wheel scroll so no bounce or partial slide ever appears
    const handleWheelPrevent = (event: WheelEvent) => {
      const dir: 1 | -1 = event.deltaY > 0 ? 1 : -1;
      if (canAdvanceFromInnerScroll(dir)) {
        event.preventDefault();
      }
    };
    window.addEventListener('wheel', handleWheelPrevent, { passive: false });

    // Mobile & touch swipe gestures — exactly one slide per deliberate vertical swipe
    const handleTouchStart = (event: TouchEvent) => {
      if (event.touches.length !== 1) {
        touchStartYRef.current = null;
        touchStartXRef.current = null;
        return;
      }
      touchStartYRef.current = event.touches[0].clientY;
      touchStartXRef.current = event.touches[0].clientX;
    };

    const handleTouchMove = (event: TouchEvent) => {
      if (touchStartYRef.current === null || event.touches.length !== 1) {
        return;
      }
      const dy = touchStartYRef.current - event.touches[0].clientY;
      const dir: 1 | -1 = dy > 0 ? 1 : -1;
      // Prevent rubber-band pull or outer continuous scroll when at slide boundary
      if (canAdvanceFromInnerScroll(dir)) {
        event.preventDefault();
      }
    };

    const handleTouchEnd = (event: TouchEvent) => {
      if (touchStartYRef.current === null || touchStartXRef.current === null) {
        return;
      }
      const endTouch = event.changedTouches[0];
      if (!endTouch) {
        touchStartYRef.current = null;
        touchStartXRef.current = null;
        return;
      }

      const dy = touchStartYRef.current - endTouch.clientY;
      const dx = touchStartXRef.current - endTouch.clientX;
      touchStartYRef.current = null;
      touchStartXRef.current = null;

      // Require clear, mostly vertical swipe to avoid accidental taps or side gestures
      if (Math.abs(dy) < TOUCH_THRESHOLD || Math.abs(dy) < Math.abs(dx) * 1.25) {
        return;
      }

      const dir: 1 | -1 = dy > 0 ? 1 : -1;
      triggerDirection(dir);
    };

    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: false });
    window.addEventListener('touchend', handleTouchEnd, { passive: true });

    // Accessible keyboard presentation navigation
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }

      const target = event.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable) {
        return;
      }

      if (event.key === 'ArrowDown' || event.key === 'PageDown') {
        if (canAdvanceFromInnerScroll(1)) {
          event.preventDefault();
          triggerDirection(1);
        }
      } else if (event.key === 'ArrowUp' || event.key === 'PageUp') {
        if (canAdvanceFromInnerScroll(-1)) {
          event.preventDefault();
          triggerDirection(-1);
        }
      } else if (event.key === ' ' && tag !== 'button' && tag !== 'a') {
        const dir: 1 | -1 = event.shiftKey ? -1 : 1;
        if (canAdvanceFromInnerScroll(dir)) {
          event.preventDefault();
          triggerDirection(dir);
        }
      } else if (event.key === 'Home') {
        event.preventDefault();
        goToScene(0);
      } else if (event.key === 'End') {
        event.preventDefault();
        goToScene(scenes.length - 1);
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      observer.kill();
      window.removeEventListener('wheel', handleWheelPrevent);
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleTouchEnd);
      window.removeEventListener('keydown', handleKeyDown);
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.documentElement.style.height = prevHtmlHeight;
      document.documentElement.style.overscrollBehavior = prevHtmlOverscroll;
      document.body.style.overflow = prevBodyOverflow;
      document.body.style.height = prevBodyHeight;
      document.body.style.overscrollBehavior = prevBodyOverscroll;
      timelineRef.current?.kill();
      timelineRef.current = null;
    };
  }, [canAdvanceFromInnerScroll, goToScene, nextScene, prevScene, scenes.length]);

  const activeId = scenes[activeIndex]?.id ?? scenes[0]?.id;

  const value = useMemo<SceneScrollContextValue>(
    () => ({
      scenes,
      activeIndex,
      activeId,
      visitedIds,
      direction,
      isSceneMode: true,
      isTransitioning,
      goToScene,
      nextScene,
      prevScene,
      registerScene,
    }),
    [
      scenes,
      activeIndex,
      activeId,
      visitedIds,
      direction,
      isTransitioning,
      goToScene,
      nextScene,
      prevScene,
      registerScene,
    ],
  );

  return (
    <SceneScrollContext.Provider value={value}>
      <div className="fixed inset-0 h-[100dvh] w-full overflow-hidden bg-warm-ivory overscroll-none">
        {children}
      </div>
    </SceneScrollContext.Provider>
  );
}

/**
 * Full-screen slide container occupying exactly 100dvh so only ONE section is ever visible.
 */
export interface ScenePanelProps {
  id: SectionId;
  className?: string;
  children: ReactNode;
}

export function ScenePanel({ id, className, children }: ScenePanelProps) {
  const ctx = useSceneScrollOptional();
  const registerScene = ctx?.registerScene;
  const isActive = ctx ? ctx.activeId === id : true;

  const panelRef = useRef<HTMLDivElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!registerScene) {
      return;
    }
    registerScene(id, {
      panelEl: panelRef.current,
      scrollEl: scrollRef.current,
    });
    return () => {
      registerScene(id, null);
    };
  }, [id, registerScene]);

  return (
    <div
      ref={panelRef}
      data-scene-id={id}
      data-scene-active={isActive ? 'true' : 'false'}
      aria-hidden={!isActive ? true : undefined}
      className={cn(
        'absolute inset-0 h-[100dvh] w-full overflow-hidden',
        isActive && 'will-change-[transform,opacity]',
        className,
      )}
    >
      <div
        ref={scrollRef}
        data-scene-scroll-container="true"
        className="relative h-full w-full overflow-y-auto overflow-x-hidden overscroll-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {children}
      </div>
    </div>
  );
}

/**
 * Minimal hairline right-edge slide progress rail adapting contrast per scene tone.
 */
export function SceneProgressIndicator() {
  const ctx = useSceneScrollOptional();
  if (!ctx || ctx.scenes.length < 2) {
    return null;
  }

  const activeScene = ctx.scenes[ctx.activeIndex];
  const isDark = activeScene?.tone === 'dark';

  return (
    <nav
      aria-label="Slide progress"
      className="pointer-events-none fixed top-1/2 right-4 z-45 hidden -translate-y-1/2 flex-col items-end gap-2.5 sm:flex lg:right-6 xl:right-8"
    >
      {ctx.scenes.map((scene, index) => {
        const isCurrent = index === ctx.activeIndex;
        return (
          <button
            key={scene.id}
            type="button"
            onClick={() => ctx.goToScene(index)}
            aria-label={`Jump to ${scene.label}`}
            aria-current={isCurrent ? 'step' : undefined}
            className="group pointer-events-auto flex cursor-pointer items-center justify-end py-1 pl-3"
          >
            <span
              className={cn(
                'block h-[2px] rounded-full transition-all duration-300 ease-out',
                isCurrent
                  ? cn('w-7', isDark ? 'bg-cream-white' : 'bg-espresso-brown')
                  : cn(
                      'w-2.5 group-hover:w-4',
                      isDark
                        ? 'bg-cream-white/38 group-hover:bg-cream-white/75'
                        : 'bg-espresso-brown/28 group-hover:bg-espresso-brown/65',
                    ),
              )}
            />
          </button>
        );
      })}
    </nav>
  );
}

function useSceneScrollOptional(): SceneScrollContextValue | null {
  return useContext(SceneScrollContext);
}

export function useSceneScroll(): SceneScrollContextValue {
  const ctx = useContext(SceneScrollContext);
  if (!ctx) {
    throw new Error('useSceneScroll must be used within a SceneScrollerProvider');
  }
  return ctx;
}

/**
 * Reusable hook for individual sections to trigger bespoke entrance choreography
 * cleanly when entering as the active full-screen slide.
 */
export function useSceneState(id: SectionId) {
  const ctx = useContext(SceneScrollContext);
  const isSceneMode = ctx?.isSceneMode ?? false;
  const isActive = ctx ? ctx.activeId === id : true;
  const isVisited = ctx ? ctx.visitedIds.has(id) : true;
  const direction = ctx?.direction ?? 1;

  return {
    isSceneMode,
    isActive,
    isVisited,
    direction,
    goToScene: ctx?.goToScene,
  };
}
