import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { Container } from '../components/ui/Layout';
import { Reveal } from '../components/site/Reveal';
import { Photo } from '../components/site/Photo';
import { useApi } from '../lib/useApi';
import { formatDate, paragraphs } from '../lib/format';
import type { PastCouncil, PublicCouncil } from '../lib/api';
import { LEADERSHIP, OFFICER_ROLES } from '../content/copy';
import { useAutoAdvance } from '../lib/useAutoAdvance';
import { SectionIntro } from './SectionIntro';
import './council.css';

interface Person { key: string; position: string; title: string; name: string; photoUrl: string | null; bio: string | null; message: string | null; linkedinUrl: string | null }

const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();

/**
 * The leadership team. When officers have published the current council in the member platform, that is shown
 * (with photographs and biographies); until then, the office bearers the club supplied, with photograph placeholders.
 */
export function LeadershipSection() {
  const current = useApi<PublicCouncil | null>('/public/council');
  const past = useApi<PastCouncil[]>('/public/council/past');
  const council = current.status === 'ready' && current.data && current.data.members.length > 0 ? current.data : null;
  const people: Person[] = council
    ? council.members.map((m) => ({ key: m.id, position: m.position, title: m.positionTitle, name: m.fullName, photoUrl: m.photoUrl, bio: m.bio, message: m.message, linkedinUrl: m.linkedinUrl }))
    : LEADERSHIP.map((m) => ({ key: m.position, position: m.position, title: m.title, name: m.name, photoUrl: null, bio: null, message: null, linkedinUrl: null }));
  const term = council?.term;

  return (
    <section id="leadership" className="page-section leadership" aria-labelledby="leadership-title">
      <Container>
        <SectionIntro
          id="leadership-title"
          name="Leadership Team"
          title="The people behind our progress."
          lead={
            <p>
              The executive council leads the club, supports its members and shapes the Rathinam Toastmasters experience.
              {term && <> Toastmasters term {term.label}{term.startsOn && term.endsOn ? `, ${formatDate(term.startsOn, { month: 'long', year: 'numeric' })} to ${formatDate(term.endsOn, { month: 'long', year: 'numeric' })}` : ''}.</>}
            </p>
          }
        />
        <Reveal>
          <Spotlight people={people} />
        </Reveal>

        {council?.presidentMessage && (
          <Reveal className="split president-message">
            <h3 className="president-message__title">A message from our President</h3>
            <div>
              <blockquote className="president-message__quote">
                {paragraphs(council.presidentMessage).map((p) => <p key={p}>{p}</p>)}
              </blockquote>
              <p className="president-message__by">{council.members.find((m) => m.position === 'PRESIDENT')?.fullName}, President</p>
            </div>
          </Reveal>
        )}

        {past.status === 'ready' && past.data.length > 0 && (
          <Reveal className="archive-wrap">
            <h3 className="president-message__title">Previous executive councils</h3>
            <div className="archive">
              {past.data.map((c) => (
                <details key={c.term.label} className="archive__term">
                  <summary className="archive__summary">
                    <span className="archive__label">{c.term.label}</span>
                    <span className="archive__president">{c.members.find((m) => m.position === 'PRESIDENT')?.fullName ?? `${c.members.length} office bearers`}</span>
                  </summary>
                  <ul className="archive__list" role="list">
                    {c.members.map((m) => (
                      <li key={m.id} className="archive__person">
                        <Photo src={m.photoUrl} alt={m.fullName} ratio="1 / 1" />
                        <span><span className="archive__name">{m.fullName}</span><span className="archive__role">{m.positionTitle}</span></span>
                      </li>
                    ))}
                  </ul>
                </details>
              ))}
            </div>
          </Reveal>
        )}
      </Container>
    </section>
  );
}

/** How long each member's whole profile stays on stage. */
const PROFILE_MS = 5500;

/**
 * One office bearer at a time, as an editorial two-column profile: on the left their role, their name, what that
 * officer does in a Toastmasters club and a few of its duties; on the right their photograph. Every 5.5 seconds the
 * whole profile moves on together: the text slides out to the left as the next member's slides in from the right,
 * and the photograph drifts across with it, settling slowly while it is on stage. After the last member it starts
 * again. Every profile sits in the same grid cell, so the section never changes height. The dots underneath show
 * who is on stage and jump to anyone; the automatic rotation carries on from there (one timer, restarted).
 */
function Spotlight({ people }: { people: Person[] }) {
  const n = people.length;
  const auto = useAutoAdvance(n, PROFILE_MS);
  const member = auto.index;
  const [leaving, setLeaving] = useState<number | null>(null);
  const [dir, setDir] = useState<'next' | 'back'>('next');
  const last = useRef(member);
  useEffect(() => {
    if (last.current === member) return;
    // Forward (and the automatic wrap from last to first) slides right to left; choosing an earlier member reverses it.
    const wrapped = last.current === n - 1 && member === 0;
    setDir(member > last.current || wrapped ? 'next' : 'back');
    setLeaving(last.current);
    last.current = member;
    const t = window.setTimeout(() => setLeaving(null), 1200);
    return () => window.clearTimeout(t);
  }, [member]);
  if (!n) return null;

  return (
    <div className="officer" {...auto.bind} role="group" aria-roledescription="carousel" aria-label="Leadership team">
      <div className="officer__stage" data-dir={dir}>
        {people.map((p, i) => {
          const role = OFFICER_ROLES[p.position];
          const state = i === member ? 'on' : i === leaving ? 'off' : undefined;
          return (
            <article key={p.key} className="officer__profile" data-state={state} aria-hidden={i === member ? undefined : true}>
              <div className="officer__text">
                <p className="officer__count">{String(i + 1).padStart(2, '0')} / {String(n).padStart(2, '0')}</p>
                <h3 className="officer__role">{p.title}</h3>
                <p className="officer__name">{p.name}</p>
                {role && <p className="officer__summary">{role.summary}</p>}
                {role && (
                  <ul className="officer__duties">
                    {role.points.map((d) => <li key={d}>{d}</li>)}
                  </ul>
                )}
                {p.bio && <p className="officer__bio">{p.bio}</p>}
                {p.linkedinUrl && (
                  <a className="text-link officer__link" href={p.linkedinUrl} target="_blank" rel="noopener noreferrer" aria-label={`${p.name} on LinkedIn`} tabIndex={i === member ? undefined : -1}>
                    LinkedIn <ArrowUpRight size={15} aria-hidden="true" />
                  </a>
                )}
              </div>
              <figure className="officer__photo">
                {p.photoUrl ? (
                  <Photo src={p.photoUrl} alt={`${p.name}, ${p.title}`} ratio="4 / 5" eager={i === member} />
                ) : (
                  <span className="officer__placeholder" role="img" aria-label={`Photograph of ${p.name} to be added`}>
                    <span aria-hidden="true">{initials(p.name)}</span>
                  </span>
                )}
              </figure>
            </article>
          );
        })}
      </div>
      <div className="officer__dots" role="group" aria-label="Choose an office bearer">
        {people.map((p, i) => (
          <button
            key={p.key}
            type="button"
            className="officer__dot"
            aria-label={`${p.title}, ${p.name}`}
            aria-current={i === member ? 'true' : undefined}
            onClick={() => auto.go(i)}
          />
        ))}
      </div>
    </div>
  );
}
