import type { ReactNode } from 'react';
import { Container } from '../ui/Layout';

/**
 * The opening of an inner page: the page's name in small type, a serif headline, and a short introduction.
 * "aside" holds an image or a fact panel beside the copy on wide screens.
 */
export function PageHero({ name, title, text, children, aside, id }: { name: string; title: string; text?: ReactNode; children?: ReactNode; aside?: ReactNode; id?: string }) {
  return (
    <header className="page-hero" data-has-aside={aside ? '' : undefined}>
      <Container className="page-hero__grid">
        <div className="page-hero__copy">
          <p className="page-hero__name">{name}</p>
          <h1 id={id} className="page-hero__title">{title}</h1>
          {text && <div className="page-hero__text">{text}</div>}
          {children && <div className="page-hero__actions">{children}</div>}
        </div>
        {aside && <div className="page-hero__aside">{aside}</div>}
      </Container>
    </header>
  );
}

/** A section heading with an optional short lead; left-aligned, sized for reading rather than shouting. */
export function SectionHead({ title, lead, id, children }: { title: string; lead?: ReactNode; id?: string; children?: ReactNode }) {
  return (
    <div className="section-head">
      <h2 id={id} className="section-head__title">{title}</h2>
      {lead && <p className="section-head__lead">{lead}</p>}
      {children}
    </div>
  );
}

/** What a page says when the club has not published something yet: plain, with a next step. */
export function Pending({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="pending" role="note">
      <p className="pending__title">{title}</p>
      {children && <div className="pending__text">{children}</div>}
      {action && <div className="pending__action">{action}</div>}
    </div>
  );
}
