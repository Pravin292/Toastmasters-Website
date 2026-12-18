import React, { useRef } from 'react';
import '../../styles/hero.css';

interface ExcomHeroProps {
  /** Small label above the headline. */
  kicker: string;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  /** Buttons or figures shown under the text. */
  children?: React.ReactNode;
  /** A short quote shown under the photo, if any. */
  quote?: React.ReactNode;
}

/**
 * The club's executive committee standing out of the page. The photo is a cut-out, so it can sit in front of a
 * yellow sun and a maroon ring, and every layer shifts by a different amount as the pointer moves: real parallax depth.
 */
export const ExcomHero: React.FC<ExcomHeroProps> = ({ kicker, title, subtitle, children, quote }) => {
  const stage = useRef<HTMLDivElement>(null);
  const frame = useRef(0);

  const move = (e: React.PointerEvent<HTMLElement>) => {
    const el = stage.current;
    if (!el || e.pointerType !== 'mouse') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const { clientX, clientY } = e;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      const r = el.getBoundingClientRect();
      const x = (clientX - r.left) / r.width - 0.5;
      const y = (clientY - r.top) / r.height - 0.5;
      el.style.setProperty('--ry', `${(x * 14).toFixed(2)}deg`);
      el.style.setProperty('--rx', `${(-y * 8).toFixed(2)}deg`);
      el.style.setProperty('--px', x.toFixed(3));
      el.style.setProperty('--py', y.toFixed(3));
    });
  };

  const rest = () => {
    const el = stage.current;
    if (!el) return;
    cancelAnimationFrame(frame.current);
    ['--ry', '--rx', '--px', '--py'].forEach((p) => el.style.removeProperty(p));
  };

  return (
    <section className="excom-hero" onPointerMove={move} onPointerLeave={rest}>
      <div className="excom-copy">
        <span className="excom-kicker">{kicker}</span>
        <h1 className="excom-title">{title}</h1>
        {subtitle && <p className="excom-sub">{subtitle}</p>}
        {children && <div className="excom-actions">{children}</div>}
      </div>

      <div className="excom-stage" ref={stage} aria-hidden="false">
        <div className="excom-layer excom-sun" />
        <div className="excom-layer excom-ring" />
        <div className="excom-layer excom-ring excom-ring-2" />
        <div className="excom-layer excom-globe" />
        <img className="excom-layer excom-people" src="/assets/excomm-persons-clean.png" alt="The Rathinam Toastmasters Club executive committee" />
        <div className="excom-layer excom-floor" />
        {quote && <div className="excom-quote">{quote}</div>}
      </div>
    </section>
  );
};
