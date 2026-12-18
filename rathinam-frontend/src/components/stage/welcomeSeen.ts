import { hasWebGL } from './webgl';

export const SEEN_KEY = 'tm-welcome-seen';

/** The welcome plays once per browser session, and never for people who prefer less motion. */
export function shouldShowWelcome(): boolean {
  try {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !hasWebGL()) return false;
    return sessionStorage.getItem(SEEN_KEY) !== '1';
  } catch {
    return true;
  }
}
