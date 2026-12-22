import { useEffect, useRef, type ReactNode } from 'react';

/**
 * Plays the heading's entrance once, the first time it comes into view: the section name draws its rule outward from
 * the centre, then the title's words rise out of their line one after another, then the lead settles.
 * Visitors who prefer reduced motion see the finished heading straight away (see .section-intro in site.css).
 */
function useEnter<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!('IntersectionObserver' in window)) {
      el.dataset.shown = '';
      return;
    }
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          el.dataset.shown = '';
          io.disconnect();
        }
      },
      { rootMargin: '0px 0px -12% 0px', threshold: 0.2 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return ref;
}

/** The title, one masked span per word so each can rise in turn (screen readers read the plain title). */
function Words({ text }: { text: string }) {
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {text.split(' ').map((w, i) => (
          <span key={i} className="heading-word">
            <span style={{ transitionDelay: `${160 + i * 70}ms` }}>{w}</span>
          </span>
        ))}
      </span>
    </>
  );
}

/**
 * The opening of a section on the one-page site: its name (matching the navigation) and a large title, centred on
 * their own. Only the heading is centred: an optional lead (and anything passed as children) follows in the section's
 * normal, left-aligned layout. Sections with two columns put their lead in their own layout instead.
 */
export function SectionIntro({ id, name, title, lead, children }: { id: string; name: string; title: string; lead?: ReactNode; children?: ReactNode }) {
  const ref = useEnter<HTMLElement>();
  return (
    <>
      <header ref={ref} className="section-intro">
        <p className="section-intro__name"><span>{name}</span></p>
        <h2 id={id} className="section-intro__title"><Words text={title} /></h2>
      </header>
      {(lead || children) && (
        <div className="section-lead">
          {lead}
          {children && <div className="section-lead__extra">{children}</div>}
        </div>
      )}
    </>
  );
}

/** A heading inside a section (for example "Skills that stay with you"): centred, with the same entrance, one size down. */
export function SubHeading({ children, id }: { children: string; id?: string }) {
  const ref = useEnter<HTMLHeadingElement>();
  return (
    <h3 ref={ref} id={id} className="sub-heading">
      <Words text={children} />
    </h3>
  );
}
