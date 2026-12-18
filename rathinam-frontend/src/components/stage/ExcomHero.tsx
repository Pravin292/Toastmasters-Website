import React from 'react';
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

/**
 * The club's executive committee. The photo is a cut-out, so it stands in front of a yellow sun and a maroon ring.
 * Everything here is still: nothing follows the pointer or moves on hover.
 */
export const ExcomHero: React.FC<ExcomHeroProps> = ({ kicker, title, subtitle, children, quote }) => (
  <section className="excom-hero">
    <div className="excom-copy">
      <span className="excom-kicker">{kicker}</span>
      <h1 className="excom-title">{title}</h1>
      {subtitle && <p className="excom-sub">{subtitle}</p>}
      {children && <div className="excom-actions">{children}</div>}
    </div>

    <div className="excom-stage">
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
