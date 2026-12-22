import type { Faq } from '../../lib/settings';

/** Questions and answers as native disclosure widgets: keyboard and screen-reader friendly with no script. */
export function FaqList({ items }: { items: Faq[] }) {
  return (
    <div className="faq">
      {items.map((f) => (
        <details key={f.q} className="faq__item">
          <summary className="faq__q">{f.q}</summary>
          <div className="faq__a">{f.a.split(/\n\s*\n/).map((p, i) => <p key={i}>{p}</p>)}</div>
        </details>
      ))}
    </div>
  );
}
