import { useLayoutEffect, RefObject } from 'react';
import { gsap, prefersReducedMotion } from './motion';

/**
 * Fades the direct children of a container up into place, one after another.
 * Only transform and opacity change, so it runs on the compositor and never forces layout.
 */
export function useReveal(ref: RefObject<HTMLElement>, key: string) {
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.from(Array.from(el.children), {
        y: 18,
        opacity: 0,
        duration: 0.55,
        ease: 'power3.out',
        stagger: 0.07,
        clearProps: 'transform,opacity',
      });
    }, el);
    return () => ctx.revert();
  }, [key]);
}
