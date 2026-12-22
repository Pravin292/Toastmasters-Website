import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CalendarDays, Clock, MapPin } from 'lucide-react';
import { Container } from '../../components/ui/Layout';
import { Button } from '../../components/ui/Button';
import { Pending } from '../../components/site/PageHero';
import { Photo } from '../../components/site/Photo';
import { Lightbox } from '../../components/site/Lightbox';
import { useApi } from '../../lib/useApi';
import { usePageMeta } from '../../lib/seo';
import { formatDate, formatTime, paragraphs } from '../../lib/format';
import { mediaUrl, type PublicMeetingDetail } from '../../lib/api';
import { NotFoundPage } from '../NotFoundPage';
import '../../sections/meetings.css';

export function MeetingDetailPage() {
  const { slug = '' } = useParams();
  const state = useApi<PublicMeetingDetail>(`/public/meetings/${encodeURIComponent(slug)}`);
  const d = state.status === 'ready' ? state.data : null;
  const [open, setOpen] = useState<number | null>(null);
  usePageMeta(
    d ? `${d.meeting.theme ?? d.meeting.title}` : 'Meeting',
    d ? `${d.meeting.title} of Rathinam Toastmasters Club, ${formatDate(d.meeting.startsAt)}.${d.meeting.theme ? ` Theme: ${d.meeting.theme}.` : ''}` : undefined,
    d?.meeting.coverUrl ? mediaUrl(d.meeting.coverUrl) : null,
  );

  if (state.status === 'error' && state.error.status === 404) return <NotFoundPage what="meeting" />;
  const m = d?.meeting;

  return (
    <main id="main" className="meeting-detail" tabIndex={-1}>
      <Container>
        <Link to={{ pathname: '/', hash: '#meetings' }} className="back-link"><ArrowLeft size={16} aria-hidden="true" /> All meetings</Link>
        {state.status === 'loading' && <div className="skeleton" style={{ height: '20rem', marginTop: '2rem' }} aria-busy="true" />}
        {state.status === 'error' && <Pending title="This meeting could not be loaded.">{state.error.message}</Pending>}
        {m && d && (
          <>
            <header className="meeting-detail__head">
              <p className="meeting-detail__kicker">
                {m.title}
                {m.upcoming && <span className="tag">Upcoming</span>}
                {m.type === 'SPECIAL' && <span className="tag tag--quiet">Special</span>}
              </p>
              <h1 className="meeting-detail__title">{m.theme ?? 'Theme to be announced'}</h1>
              <ul className="meeting-detail__facts" role="list">
                <li><CalendarDays size={17} aria-hidden="true" /> {formatDate(m.startsAt, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</li>
                <li><Clock size={17} aria-hidden="true" /> {formatTime(m.startsAt)}{m.endsAt ? ` to ${formatTime(m.endsAt)}` : ''}</li>
                {m.venue && <li><MapPin size={17} aria-hidden="true" /> {m.venue}</li>}
              </ul>
              {m.upcoming && (
                <div className="meeting-detail__actions">
                  <Button to={`/?meeting=${encodeURIComponent(m.slug)}#join`} size="lg">Register as a guest</Button>
                </div>
              )}
            </header>

            <div className="meeting-detail__grid">
              <div className="meeting-detail__main">
                {m.description && <Section title="About this meeting" text={m.description} />}
                {d.highlights && <Section title="Highlights" text={d.highlights} />}
                {d.announcements && <Section title="Announcements" text={d.announcements} />}
                {!m.description && !d.highlights && !d.announcements && (
                  <p className="meeting-detail__empty">{m.upcoming ? 'The programme for this meeting will be shared closer to the day.' : 'No summary has been published for this meeting.'}</p>
                )}
              </div>
              {d.specialGuests && (
                <aside className="meeting-detail__aside">
                  <h2 className="meeting-detail__label">Special guests</h2>
                  <p>{d.specialGuests}</p>
                </aside>
              )}
            </div>

            {d.photos.length > 0 && (
              <section className="meeting-detail__photos" aria-labelledby="meeting-photos">
                <div className="meeting-detail__photos-head">
                  <h2 id="meeting-photos" className="meeting-detail__label">Photographs</h2>
                  {m.albumSlug && <Link to={`/gallery/${m.albumSlug}`} className="text-link">Open the album</Link>}
                </div>
                <ul className="thumbs" role="list">
                  {d.photos.slice(0, 8).map((p, i) => (
                    <li key={p.id}>
                      <button type="button" className="thumbs__btn" onClick={() => setOpen(i)} aria-label={`View photograph ${i + 1}${p.caption ? `: ${p.caption}` : ''}`}>
                        <Photo src={p.url} alt="" ratio="1 / 1" />
                      </button>
                    </li>
                  ))}
                </ul>
                {open !== null && <Lightbox photos={d.photos} index={open} title={m.theme ?? m.title} onClose={() => setOpen(null)} onIndex={setOpen} />}
              </section>
            )}
          </>
        )}
      </Container>
    </main>
  );
}

function Section({ title, text }: { title: string; text: string }) {
  return (
    <section className="meeting-detail__section">
      <h2 className="meeting-detail__label">{title}</h2>
      <div className="meeting-detail__text">{paragraphs(text).map((p) => <p key={p}>{p}</p>)}</div>
    </section>
  );
}
