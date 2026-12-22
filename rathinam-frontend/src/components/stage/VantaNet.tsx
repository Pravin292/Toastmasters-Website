import React, { useEffect, useRef } from 'react';
import { hasWebGL } from './webgl';
import { prefersReducedMotion } from '../../motion/motion';

interface VantaNetProps {
  /** Background colour of the canvas, as a 0xRRGGBB number. */
  background: number;
  /** Line colour, as a 0xRRGGBB number. */
  color: number;
}

/**
 * A quiet moving net behind a hero. It loads on demand, never starts on phones, when the visitor prefers
 * reduced motion or when there is no WebGL, renders at reduced resolution, and Vanta itself stops drawing while the
 * element is off screen. It is destroyed when the page is left.
 */
export const VantaNet: React.FC<VantaNetProps> = ({ background, color }) => {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion() || window.innerWidth < 860 || !hasWebGL()) return;
    let effect: { destroy: () => void } | null = null;
    let cancelled = false;

    const start = async () => {
      const [THREE, vanta] = await Promise.all([import('three'), import('vanta/dist/vanta.net.min')]);
      if (cancelled || !el.isConnected) return;
      // Vanta ships as a UMD bundle; depending on the bundler its function sits one or two `default`s down.
      const mod: any = vanta;
      const NET = typeof mod.default === 'function' ? mod.default : mod.default?.default ?? mod.NET ?? window.VANTA?.NET;
      effect = NET({
        el,
        THREE,
        mouseControls: false,
        touchControls: false,
        gyroControls: false,
        backgroundColor: background,
        color,
        points: 6,
        maxDistance: 20,
        spacing: 20,
        showDots: false,
        // Vanta draws at devicePixelRatio / scale, so 1.5 keeps the net crisp enough without a full retina canvas.
        scale: 1.5,
        scaleMobile: 1.5,
      });
    };

    // Wait for the browser to be idle so the page itself paints first.
    const idle = (window as any).requestIdleCallback ?? ((cb: () => void) => setTimeout(cb, 250));
    const handle = idle(() => start().catch((e) => console.warn("The hero background could not start:", e)));

    return () => {
      cancelled = true;
      (window as any).cancelIdleCallback?.(handle);
      effect?.destroy();
    };
  }, [background, color]);

  return <div ref={ref} className="vanta-net" aria-hidden="true" />;
};
