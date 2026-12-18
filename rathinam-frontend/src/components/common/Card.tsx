import React, { useRef } from 'react';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  /** Turn the 3D tilt off (for very large panels that should stay still). */
  flat?: boolean;
}

const MAX_TILT = 4.5; // degrees

/**
 * A panel that leans toward the pointer in 3D, with a soft light that follows the cursor across it.
 * Touch screens and people who prefer less motion get a still panel.
 */
export const Card: React.FC<CardProps> = ({ children, className = '', style, flat = false }) => {
  const ref = useRef<HTMLDivElement>(null);
  const frame = useRef(0);

  const lean = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el || flat || e.pointerType !== 'mouse') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const { clientX, clientY } = e;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      const r = el.getBoundingClientRect();
      const px = (clientX - r.left) / r.width;
      const py = (clientY - r.top) / r.height;
      el.style.transform = `perspective(1100px) rotateX(${((0.5 - py) * MAX_TILT).toFixed(2)}deg) rotateY(${((px - 0.5) * MAX_TILT * 1.4).toFixed(2)}deg) translateZ(0)`;
      el.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
      el.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
      el.classList.add('is-tilting');
    });
  };

  const rest = () => {
    const el = ref.current;
    if (!el) return;
    cancelAnimationFrame(frame.current);
    el.style.transform = '';
    el.classList.remove('is-tilting');
  };

  return (
    <div ref={ref} className={`card ${className}`} style={style} onPointerMove={lean} onPointerLeave={rest}>
      {children}
    </div>
  );
};
