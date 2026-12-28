'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

const DEFAULT_SCROLL_DURATION = 650;

/** Time in milliseconds the observer needs to report the section reached once a scroll has ended. */
const SETTLE_DURATION = 50;

/** easeInOutCubic — smooth acceleration and deceleration for scroll animations */
function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function isOnScreen(element: HTMLElement): boolean {
  const { top, bottom } = element.getBoundingClientRect();
  return Math.round(bottom) > 0 && Math.round(top) < window.innerHeight;
}

/**
 * Options for the useScrollSpy hook.
 */
export type UseScrollSpyOptions = {
  /**
   * The element `id`s to observe, in document order. When the active one is removed
   * from the list, the first one becomes active until the observer reports another.
   */
  ids: readonly string[];
  /**
   * IntersectionObserver root margin used to define the "active zone".
   * Shrinking the top/bottom margins makes the active section change
   * closer to the center of the viewport.
   *
   * @default '-45% 0px -45% 0px'
   */
  rootMargin?: string;
  /**
   * Custom scroll handler. When provided, `scrollTo` delegates the actual
   * scrolling to this callback instead of running the built-in animation.
   * Useful when the scroll container is not `window` (e.g. an overflow div).
   *
   * @param element - The target section element to scroll to
   */
  onScroll?: (element: HTMLElement) => void;
  /**
   * Duration in milliseconds for the built-in RAF scroll animation.
   * Also controls the observer lock duration (via `lockFor`) even when
   * `onScroll` is provided. Must be a finite number ≥ 0; negative or
   * invalid values are treated as 0 (immediate jump, no animation). The
   * lock lasts 50 ms longer, so that the observer can report the section reached;
   * for a jump, including the one made for reduced motion, it lasts only these 50 ms.
   *
   * @default 650
   */
  scrollDuration?: number;
};

/**
 * Return value of the useScrollSpy hook.
 */
export type UseScrollSpyReturn = {
  /**
   * The `id` of the section currently intersecting the active zone, or of the one
   * requested with `scrollTo` while it is on screen and the user has not scrolled since
   */
  activeId: string;
  /** Manually override the active section (e.g. immediately after clicking a dot) */
  setActiveId: (id: string) => void;
  /**
   * Temporarily prevents the observer from updating `activeId`.
   * Call this before a programmatic scroll so the dot does not flicker
   * back to whatever section enters the viewport during the animation.
   *
   * When the lock ends, `activeId` moves to the section in the active zone if the
   * locked one has left the screen. Otherwise it stays, because a short section may
   * never reach the zone, and follows the zone again from the next scroll.
   *
   * @param ms - Duration in milliseconds to hold the lock (default: 700)
   */
  lockFor: (ms?: number) => void;
  /**
   * Scrolls to the section with the given `id`, updates `activeId`
   * immediately, and locks the observer for the duration of the animation
   * to prevent flickering.
   *
   * Uses a `requestAnimationFrame`-based easeInOutCubic animation by default.
   * Jumps immediately when `prefers-reduced-motion: reduce` is set or when
   * `scrollDuration` is 0. Pass `onScroll` to `useScrollSpy` to use a custom
   * scroll container; the handler must then respect reduced motion itself, and
   * the lock always lasts `scrollDuration` plus 50 ms.
   *
   * @param id - The `id` of the target section element
   */
  scrollTo: (id: string) => void;
};

/**
 * useScrollSpy - Tracks which page section is currently visible
 *
 * Uses the Intersection Observer API to watch a list of section elements
 * and expose the `id` of the one currently within the "active zone" of
 * the viewport.
 *
 * Sections may be mounted, replaced or removed at any time, by any component.
 * Limit: they are looked up when nodes are added to or removed from the document, so an
 * `id` attribute changed on an existing element is not noticed, nor is a section
 * inside a shadow root.
 *
 * Designed to pair with `DotNav`:
 * ```tsx
 * const { activeId, scrollTo } = useScrollSpy({ ids: SECTION_IDS });
 *
 * <DotNav sections={sections} activeId={activeId} onSelect={scrollTo} />
 * ```
 *
 * For a custom scroll container:
 * ```tsx
 * const { activeId, scrollTo } = useScrollSpy({
 *   ids: SECTION_IDS,
 *   onScroll: (el) => container.scrollTo({ top: el.offsetTop }),
 * });
 * ```
 *
 * @example
 * ```ts
 * const { activeId } = useScrollSpy({
 *   ids: ['hero', 'about', 'skills'],
 *   rootMargin: '-45% 0px -45% 0px',
 * });
 * ```
 */
export function useScrollSpy({
  ids,
  rootMargin = '-45% 0px -45% 0px',
  onScroll,
  scrollDuration = DEFAULT_SCROLL_DURATION,
}: UseScrollSpyOptions): UseScrollSpyReturn {
  const [activeId, setActiveId] = useState<string>(ids[0] ?? '');
  const activeIdRef = useRef(activeId);
  const visibleIdRef = useRef('');
  const isLockedRef = useRef(false);
  const lockTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stopWaitingRef = useRef<(() => void) | null>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    activeIdRef.current = activeId;
  }, [activeId]);

  // Serialize ids so callers don't need to memoize the array themselves
  const idsKey = ids.join(',');
  const [trackedIdsKey, setTrackedIdsKey] = useState(idsKey);
  if (trackedIdsKey !== idsKey) {
    setTrackedIdsKey(idsKey);
    if (!ids.includes(activeId)) setActiveId(ids[0] ?? '');
  }

  useEffect(() => {
    const observed = new Map<string, HTMLElement>();
    visibleIdRef.current = '';

    const observer = new IntersectionObserver(
      (entries) => {
        for (const { isIntersecting, target } of entries) {
          if (!isIntersecting) continue;
          visibleIdRef.current = target.id;
          if (isLockedRef.current) continue;
          stopWaitingRef.current?.();
          setActiveId(target.id);
        }
      },
      { rootMargin, threshold: 0 }
    );

    const observeSections = () => {
      for (const id of ids) {
        const element = document.getElementById(id);
        const previous = observed.get(id);
        if (element === (previous ?? null)) continue;
        if (previous) observer.unobserve(previous);
        if (element) {
          observer.observe(element);
          observed.set(id, element);
        } else {
          observed.delete(id);
        }
      }
    };
    observeSections();
    const mutations = new MutationObserver(observeSections);
    mutations.observe(document.body, { childList: true, subtree: true });

    return () => {
      mutations.disconnect();
      observer.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idsKey, rootMargin]);

  // Clean up any pending lock timer, scroll listener and animation frame on unmount
  useEffect(() => {
    return () => {
      if (lockTimerRef.current) {
        clearTimeout(lockTimerRef.current);
      }
      stopWaitingRef.current?.();
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, []);

  const lockFor = useCallback((ms = 700) => {
    isLockedRef.current = true;
    stopWaitingRef.current?.();
    if (lockTimerRef.current) clearTimeout(lockTimerRef.current);
    lockTimerRef.current = setTimeout(() => {
      isLockedRef.current = false;
      if (!visibleIdRef.current || visibleIdRef.current === activeIdRef.current) return;

      const requested = document.getElementById(activeIdRef.current);
      if (!requested || !isOnScreen(requested)) {
        setActiveId(visibleIdRef.current);
        return;
      }

      // The requested section is on screen but outside the active zone. The observer will not
      // report the section in the zone again, so the next scroll that moves them applies it.
      const followZone = (event: Event) => {
        if (!(event.target as Node).contains(requested)) return;
        stopWaitingRef.current?.();
        setActiveId(visibleIdRef.current);
      };
      document.addEventListener('scroll', followZone, { capture: true, passive: true });
      stopWaitingRef.current = () => {
        document.removeEventListener('scroll', followZone, { capture: true });
        stopWaitingRef.current = null;
      };
    }, ms);
  }, []);

  const scrollTo = useCallback(
    (id: string) => {
      const el = document.getElementById(id);
      if (!el) return;

      // The built-in scroll jumps when the user prefers reduced motion. A custom one may not.
      const jumps = !onScroll && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      // Sanitize: negative / non-finite values are treated as 0 (immediate jump)
      const duration = !jumps && Number.isFinite(scrollDuration) && scrollDuration > 0 ? scrollDuration : 0;

      setActiveId(id);
      lockFor(duration + SETTLE_DURATION);

      // Cancel any in-flight animation before branching, so superseded calls
      // are always cleaned up regardless of the scroll strategy.
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }

      if (onScroll) {
        onScroll(el);
        return;
      }

      const target = el.getBoundingClientRect().top + window.scrollY;

      if (duration === 0) {
        window.scrollTo(window.scrollX, target);
        return;
      }

      // RAF-based easeInOutCubic animation — cross-browser reliable.
      const start = window.scrollY;
      const distance = target - start;
      const startTime = performance.now();

      const step = (currentTime: number) => {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const eased = easeInOutCubic(progress);
        // Preserve horizontal scroll position while animating vertically.
        window.scrollTo(window.scrollX, start + distance * eased);
        if (progress < 1) {
          rafRef.current = requestAnimationFrame(step);
        } else {
          rafRef.current = null;
        }
      };

      rafRef.current = requestAnimationFrame(step);
    },
    [lockFor, onScroll, scrollDuration]
  );

  return { activeId, setActiveId, lockFor, scrollTo };
}
