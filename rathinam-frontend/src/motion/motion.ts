import gsap from 'gsap';
import Lenis from 'lenis';

export const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let lenis: Lenis | null = null;
let tick: ((time: number) => void) | null = null;

/**
 * Smooth scrolling. Lenis is driven by GSAP's own ticker, so scrolling, ScrollTrigger and every tween
 * share one animation frame loop instead of competing for frames.
 */
export function startSmoothScroll() {
  if (lenis || prefersReducedMotion()) return;
  lenis = new Lenis({ duration: 1.05, easing: (t) => 1 - Math.pow(1 - t, 3), smoothWheel: true });
  tick = (time: number) => lenis?.raf(time * 1000);
  gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0);
}

export function stopSmoothScroll() {
  if (tick) gsap.ticker.remove(tick);
  lenis?.destroy();
  lenis = null;
  tick = null;
}

/** Scroll to the top when the page changes. */
export function scrollToTop() {
  if (lenis) lenis.scrollTo(0, { immediate: true });
  else window.scrollTo(0, 0);
}

/** Pause and resume page scrolling (used while a modal is open). */
export const pauseScroll = () => lenis?.stop();
export const resumeScroll = () => lenis?.start();

export { gsap };
