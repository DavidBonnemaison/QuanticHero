import { useEffect, useState } from 'react';
import { useGameStore } from '../store';

function getOsReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  try {
    return Boolean(window.matchMedia('(prefers-reduced-motion: reduce)')?.matches);
  } catch {
    return false;
  }
}

/**
 * React hook returning true when either the in-app `reducedEffects` toggle
 * or the OS `prefers-reduced-motion: reduce` media query is active.
 */
export function useReducedMotion(): boolean {
  const storeReduced = useGameStore((state) => state.reducedEffects);
  const [osReduced, setOsReduced] = useState<boolean>(getOsReducedMotion);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    let mql: MediaQueryList | null = null;
    try {
      mql = window.matchMedia('(prefers-reduced-motion: reduce)');
    } catch {
      return;
    }
    if (!mql) return;

    const sync = (event?: MediaQueryListEvent) => {
      setOsReduced(event ? event.matches : (mql?.matches ?? false));
    };
    sync();
    if (typeof mql.addEventListener === 'function') {
      mql.addEventListener('change', sync);
      return () => mql?.removeEventListener('change', sync);
    }
    if (typeof mql.addListener === 'function') {
      mql.addListener(sync);
      return () => mql?.removeListener(sync);
    }
  }, []);

  return Boolean(storeReduced || osReduced);
}

export default useReducedMotion;
