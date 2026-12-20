import React, { useEffect, useRef } from 'react';
import { gsap, prefersReducedMotion } from '../../motion/motion';

interface CountUpProps {
  value: number;
  suffix?: string;
}

/** A number that counts up to its value once, when it first appears. */
export const CountUp: React.FC<CountUpProps> = ({ value, suffix = '' }) => {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (prefersReducedMotion() || value === 0) {
      el.textContent = `${value}${suffix}`;
      return;
    }
    const counter = { n: 0 };
    const tween = gsap.to(counter, {
      n: value,
      duration: 1.1,
      ease: 'power2.out',
      onUpdate: () => {
        el.textContent = `${Math.round(counter.n)}${suffix}`;
      },
    });
    return () => {
      tween.kill();
    };
  }, [value, suffix]);

  return <span ref={ref}>{`${value}${suffix}`}</span>;
};
