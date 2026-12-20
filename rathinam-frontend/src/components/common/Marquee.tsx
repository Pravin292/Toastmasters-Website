import React, { useLayoutEffect, useRef } from 'react';
import { gsap, prefersReducedMotion } from '../../motion/motion';

/** A slow, endless line of type. It eases to a stop under the pointer and stays still for anyone who prefers less motion. */
export const Marquee: React.FC<{ items: string[] }> = ({ items }) => {
  const track = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = track.current;
    if (!el || prefersReducedMotion()) return;
    const tween = gsap.to(el, { xPercent: -50, duration: 38, ease: 'none', repeat: -1 });
    const slow = () => gsap.to(tween, { timeScale: 0, duration: 0.6 });
    const resume = () => gsap.to(tween, { timeScale: 1, duration: 0.6 });
    el.parentElement?.addEventListener('pointerenter', slow);
    el.parentElement?.addEventListener('pointerleave', resume);
    return () => {
      el.parentElement?.removeEventListener('pointerenter', slow);
      el.parentElement?.removeEventListener('pointerleave', resume);
      tween.kill();
    };
  }, []);

  const line = (hidden: boolean) => (
    <div className="marquee-line" aria-hidden={hidden || undefined}>
      {items.map((t, i) => (
        <span key={i}>{t}</span>
      ))}
    </div>
  );

  return (
    <div className="marquee" role="presentation">
      <div className="marquee-track" ref={track}>
        {line(false)}
        {line(true)}
      </div>
    </div>
  );
};
