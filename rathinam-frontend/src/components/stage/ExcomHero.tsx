import React, { useLayoutEffect, useRef } from 'react';
import { gsap, prefersReducedMotion } from '../../motion/motion';
import { VantaNet } from './VantaNet';
import '../../styles/hero.css';

interface ExcomHeroProps {
  /** Small label above the headline. */
  kicker: string;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  /** Buttons or figures shown under the text. */
  children?: React.ReactNode;
  /** A short quote shown beside the photo, if any. */
  quote?: React.ReactNode;
}

/** The club's executive committee on a flat Loyal Blue panel. The photo is a cut-out and sits on the bottom edge. */
export const ExcomHero: React.FC<ExcomHeroProps> = ({ kicker, title, subtitle, children, quote }) => {
  const root = useRef<HTMLElement>(null);

  // The text rises in line by line and the photograph settles up from the bottom edge.
  useLayoutEffect(() => {
    if (prefersReducedMotion() || !root.current) return;
    const ctx = gsap.context(() => {
      gsap.from('.excom-copy > *', { y: 28, opacity: 0, duration: 0.8, ease: 'power3.out', stagger: 0.09, delay: 0.05, clearProps: 'transform,opacity' });
      gsap.from('.excom-people', { y: 40, opacity: 0, duration: 1, ease: 'power3.out', delay: 0.15, clearProps: 'transform,opacity' });
    }, root);
    return () => ctx.revert();
  }, []);

  return (
  <section className="excom-hero" ref={root}>
    <VantaNet background={0x004165} color={0x2aa0e0} />
    <div className="excom-copy">
      <span className="excom-kicker">{kicker}</span>
      <h1 className="excom-title">{title}</h1>
      {subtitle && <p className="excom-sub">{subtitle}</p>}
      {children && <div className="excom-actions">{children}</div>}
      {quote && <span className="excom-quote">{quote}</span>}
    </div>

    <div className="excom-stage">
      <img className="excom-people" src="/assets/excomm-persons-clean.png" alt="The Rathinam Toastmasters Club executive committee" />
    </div>
  </section>
  );
};
