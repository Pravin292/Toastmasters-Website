import { useSyncExternalStore } from 'react';
import { motionOverride } from '../lib/capabilities';

const query = '(prefers-reduced-motion: reduce)';

function subscribe(cb: () => void) {
  const mql = window.matchMedia(query);
  mql.addEventListener('change', cb);
  return () => mql.removeEventListener('change', cb);
}

export function prefersReducedMotion() {
  const forced = motionOverride();
  if (forced !== null) return forced;
  return window.matchMedia(query).matches;
}

/** True when the visitor asked for less motion (or ?motion=reduce is in the URL, for review). */
export function useReducedMotion() {
  return useSyncExternalStore(subscribe, prefersReducedMotion, () => false);
}
