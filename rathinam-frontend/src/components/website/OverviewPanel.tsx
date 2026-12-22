import React, { useEffect, useState } from 'react';
import { siteApi, SiteOverview } from '../../api/siteApi';
import { LoadingSpinner } from '../common/LoadingSpinner';
import { ErrorMessage } from '../common/ErrorMessage';
import { errorText, PUBLIC_SITE } from './shared';

export type WebsiteTab = 'overview' | 'meetings' | 'albums' | 'council' | 'guests' | 'contacts' | 'settings';

/** Everything here is counted from the records, never estimated. */
export const OverviewPanel: React.FC<{ go: (t: WebsiteTab) => void }> = ({ go }) => {
  const [data, setData] = useState<SiteOverview | null>(null);
  const [error, setError] = useState('');
  useEffect(() => { siteApi.overview().then(setData).catch((e) => setError(errorText(e))); }, []);
  if (error) return <ErrorMessage message={error} />;
  if (!data) return <LoadingSpinner />;
  const tiles: { label: string; value: string | number; note?: string; tab: WebsiteTab; tone: string }[] = [
    { label: 'New guest registrations', value: data.guestPending, note: `${data.guestTotal} in total`, tab: 'guests', tone: 'tone-maroon' },
    { label: 'New messages', value: data.contactPending, note: `${data.contactTotal} in total`, tab: 'contacts', tone: 'tone-blue' },
    { label: 'Meetings on the website', value: data.publishedMeetings, note: `${data.upcomingMeetings} upcoming`, tab: 'meetings', tone: 'tone-sky' },
    { label: 'Albums on the website', value: data.publishedAlbums, note: `${data.albums} albums, ${data.photos} photographs`, tab: 'albums', tone: 'tone-yellow' },
    { label: 'Current council', value: data.currentTerm ?? 'Not set', note: `${data.councilPublished} profiles published`, tab: 'council', tone: 'tone-blue' },
    { label: 'Settings awaiting verification', value: data.settingsAwaitingVerification, note: 'Contact details, schedule, copy', tab: 'settings', tone: 'tone-maroon' },
  ];
  return (
    <div className="ws-stack">
      <ul className="ws-tiles" aria-label="Website at a glance">
        {tiles.map((t) => (
          <li key={t.label}>
            <button type="button" className={`ws-tile ${t.tone}`} onClick={() => go(t.tab)}>
              <span>{t.label}</span>
              <strong>{t.value}</strong>
              {t.note && <small>{t.note}</small>}
            </button>
          </li>
        ))}
      </ul>
      <p className="ws-help">
        Nothing appears on the public website until it is published here. Facts such as the club email, meeting time or charter date stay hidden until you
        enter them in Settings and mark them verified. <a href={PUBLIC_SITE} target="_blank" rel="noopener noreferrer">Open the public website</a>
      </p>
    </div>
  );
};
