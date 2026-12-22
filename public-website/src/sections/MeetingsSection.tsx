import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, Clock, Hourglass, MapPin, Search } from 'lucide-react';
import { Container } from '../components/ui/Layout';
import { Button } from '../components/ui/Button';
import { Reveal } from '../components/site/Reveal';
import { Photo } from '../components/site/Photo';
import { api, ApiError, type Page, type PublicMeeting } from '../lib/api';
import { useApi } from '../lib/useApi';
import { useSetting } from '../lib/settings';
import { formatDate, formatTime } from '../lib/format';
import { OFFICIAL } from '../content/copy';
import { SectionIntro } from './SectionIntro';
import './meetings.css';

const FILTERS = [
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'past', label: 'Past' },
  { id: 'special', label: 'Special meetings' },
  { id: 'all', label: 'All' },
] as const;
type Filter = (typeof FILTERS)[number]['id'];
const PAGE_SIZE = 6;

/** Meetings: the regular schedule, the next meeting, and every meeting the club has published. */
export function MeetingsSection() {
  const frequency = useSetting('meetings.frequency') ?? OFFICIAL.schedule.frequency;
  const time = useSetting('meetings.time') ?? OFFICIAL.schedule.time;
  const venue = useSetting('meetings.venue') ?? OFFICIAL.schedule.location;
  const next = useApi<PublicMeeting | null>('/public/meetings/next');
  const m = next.status === 'ready' ? next.data : null;

  return (
    <section id="meetings" className="page-section meetings-section" aria-labelledby="meetings-title">
      <Container>
        <SectionIntro id="meetings-title" name="Meetings" title="Every meeting is an opportunity to grow." />
        <Reveal className="split meetings-section__intro">
          <div className="section-lead meetings-section__lead">
            <p>From prepared speeches to spontaneous conversations, every meeting creates opportunities to learn, practise and improve. Guests are welcome.</p>
            <p className="meetings-section__more">
              Each meeting follows an agenda. Members deliver prepared speeches from their Pathways projects, and others
              take on Table Topics: a question they have not seen before, answered on the spot in a minute or two. Every
              speech is evaluated by a fellow member, with specific, constructive feedback on what worked and what to try
              next. Members also take on the roles that run the meeting, from Toastmaster of the Day to timer, building
              leadership alongside communication.
            </p>
          </div>
          <dl className="schedule-facts">
            <div><dt><CalendarDays size={18} aria-hidden="true" /> When</dt><dd>{frequency}</dd></div>
            <div><dt><Clock size={18} aria-hidden="true" /> Time</dt><dd>{time}</dd></div>
            <div><dt><Hourglass size={18} aria-hidden="true" /> Duration</dt><dd>{OFFICIAL.schedule.duration}</dd></div>
            <div><dt><MapPin size={18} aria-hidden="true" /> Where</dt><dd>{venue}</dd></div>
          </dl>
        </Reveal>

        {m && (
          <Reveal className="next-meeting">
            <p className="next-meeting__label">Next meeting</p>
            <div className="next-meeting__body">
              <time className="next-meeting__date" dateTime={m.startsAt}>{formatDate(m.startsAt, { weekday: 'long', day: 'numeric', month: 'long' })}, {formatTime(m.startsAt)}</time>
              <h3 className="next-meeting__theme">{m.theme ?? m.title}</h3>
              {m.venue && <p className="next-meeting__venue">{m.venue}</p>}
            </div>
            <div className="next-meeting__actions">
              <Button to={`/meetings/${m.slug}`} variant="secondary">Meeting details</Button>
            </div>
          </Reveal>
        )}


        <MeetingArchive />
      </Container>
    </section>
  );
}

/** Published meetings with filters, search and "Load more". Hidden entirely until the club publishes its first meeting. */
function MeetingArchive() {
  const [filter, setFilter] = useState<Filter>('upcoming');
  const [query, setQuery] = useState('');
  const [q, setQ] = useState('');
  const [items, setItems] = useState<PublicMeeting[]>([]);
  const [page, setPage] = useState(0);
  const [last, setLast] = useState(true);
  const [total, setTotal] = useState(0);
  const [status, setStatus] = useState<'loading' | 'ready' | 'more' | 'error'>('loading');
  const [error, setError] = useState('');
  const any = useApi<Page<PublicMeeting>>('/public/meetings?filter=all&size=1');
  const hasAny = any.status === 'ready' && any.data.total > 0;

  const base = useMemo(() => `/public/meetings?filter=${filter}&size=${PAGE_SIZE}${q ? `&q=${encodeURIComponent(q)}` : ''}`, [filter, q]);
  useEffect(() => {
    if (!hasAny) return;
    const ctrl = new AbortController();
    setStatus('loading');
    api.get<Page<PublicMeeting>>(`${base}&page=0`, ctrl.signal)
      .then((p) => { setItems(p.items); setPage(0); setLast(p.last); setTotal(p.total); setStatus('ready'); })
      .catch((e) => { if (!ctrl.signal.aborted) { setError(e instanceof ApiError ? e.message : 'Something went wrong.'); setStatus('error'); } });
    return () => ctrl.abort();
  }, [base, hasAny]);

  if (!hasAny) return null;
  const more = () => {
    setStatus('more');
    api.get<Page<PublicMeeting>>(`${base}&page=${page + 1}`)
      .then((p) => { setItems((x) => [...x, ...p.items]); setPage(p.page); setLast(p.last); setStatus('ready'); })
      .catch((e) => { setError(e instanceof ApiError ? e.message : 'Something went wrong.'); setStatus('error'); });
  };

  return (
    <div className="meeting-archive">
      <h3 className="meeting-archive__title">Meeting themes</h3>
      <div className="archive-tools">
        <div className="filters" role="group" aria-label="Show">
          {FILTERS.map((f) => (
            <button key={f.id} type="button" className="filters__btn" aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}>{f.label}</button>
          ))}
        </div>
        <form className="search" role="search" onSubmit={(e) => { e.preventDefault(); setQ(query.trim()); }}>
          <label className="sr-only" htmlFor="meeting-search">Search meetings by theme or number</label>
          <Search size={18} aria-hidden="true" className="search__icon" />
          <input id="meeting-search" className="search__input" type="search" placeholder="Theme or meeting number" value={query} onChange={(e) => setQuery(e.target.value)} />
          <button type="submit" className="btn btn--sm btn--secondary">Search</button>
        </form>
      </div>
      <p className="archive-count" aria-live="polite">{status === 'ready' || status === 'more' ? (total === 1 ? '1 meeting' : `${total} meetings`) : ''}</p>
      {status === 'error' && <p className="form__status" data-kind="error">{error}</p>}
      {(status === 'ready' || status === 'more') && items.length === 0 && (
        <p className="archive-empty">{q ? 'No meetings match that search.' : filter === 'upcoming' ? 'The next meeting has not been published yet. The club meets every Thursday.' : 'No meetings to show here yet.'}</p>
      )}
      {items.length > 0 && (
        <ol className="meeting-list" role="list">
          {items.map((mt) => (
            <li key={mt.slug} className="meeting-row" data-upcoming={mt.upcoming || undefined}>
              <time className="meeting-row__date" dateTime={mt.startsAt}>
                <span className="meeting-row__day">{formatDate(mt.startsAt, { day: 'numeric' })}</span>
                <span className="meeting-row__month">{formatDate(mt.startsAt, { month: 'short', year: 'numeric' })}</span>
              </time>
              <div className="meeting-row__body">
                <p className="meeting-row__kicker">
                  {mt.title}
                  {mt.upcoming && <span className="tag">Upcoming</span>}
                  {mt.type === 'SPECIAL' && <span className="tag tag--quiet">Special</span>}
                </p>
                <h4 className="meeting-row__theme"><Link to={`/meetings/${mt.slug}`} className="meeting-row__link">{mt.theme ?? 'Theme to be announced'}</Link></h4>
                <p className="meeting-row__meta">{formatTime(mt.startsAt)}{mt.venue ? `, ${mt.venue}` : ''}</p>
              </div>
              <div className="meeting-row__cover">{mt.coverUrl && <Photo src={mt.coverUrl} alt="" ratio="4 / 3" />}</div>
            </li>
          ))}
        </ol>
      )}
      {!last && (status === 'ready' || status === 'more') && (
        <div className="archive-more"><Button variant="secondary" onClick={more} disabled={status === 'more'}>{status === 'more' ? 'Loading…' : 'Load more meetings'}</Button></div>
      )}
    </div>
  );
}
