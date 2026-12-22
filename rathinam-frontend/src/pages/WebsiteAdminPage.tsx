import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AppLayout } from '../components/layout/AppLayout';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { useAuth } from '../context/AuthContext';
import { OverviewPanel, WebsiteTab } from '../components/website/OverviewPanel';
import { MeetingsPanel } from '../components/website/MeetingsPanel';
import { AlbumsPanel } from '../components/website/AlbumsPanel';
import { CouncilPanel } from '../components/website/CouncilPanel';
import { EnquiriesPanel } from '../components/website/EnquiriesPanel';
import { SettingsPanel } from '../components/website/SettingsPanel';
import { PUBLIC_SITE } from '../components/website/shared';
import '../styles/AdminPage.css';
import '../styles/GalleryPage.css';
import '../styles/WebsiteAdmin.css';

const TABS: { id: WebsiteTab; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'guests', label: 'Guest registrations' },
  { id: 'contacts', label: 'Messages' },
  { id: 'meetings', label: 'Meetings' },
  { id: 'albums', label: 'Albums' },
  { id: 'council', label: 'Executive Council' },
  { id: 'settings', label: 'Settings' },
];

/** The public website's content management, for officers. One login with the rest of the platform. */
export const WebsiteAdminPage: React.FC = () => {
  const { isOfficer } = useAuth();
  const [params, setParams] = useSearchParams();
  const tab = (TABS.some((t) => t.id === params.get('tab')) ? params.get('tab') : 'overview') as WebsiteTab;
  const [, force] = useState(0);
  const go = (t: WebsiteTab) => { setParams(t === 'overview' ? {} : { tab: t }); force((n) => n + 1); };

  if (!isOfficer) {
    return (
      <AppLayout title="Website">
        <ErrorMessage message="Only club officers and administrators can manage the public website." />
      </AppLayout>
    );
  }

  return (
    <AppLayout title="Website">
      <div className="admin-page">
        <header className="admin-head">
          <div>
            <span className="excom-kicker">Public website</span>
            <h1>Manage the website</h1>
            <p>Publish meetings and albums, introduce the council, answer guests and keep the club’s details up to date.{' '}
              <a className="ws-link" href={PUBLIC_SITE} target="_blank" rel="noopener noreferrer">View the website</a>
            </p>
          </div>
        </header>
        <div className="ws-tabs" role="tablist" aria-label="Website sections">
          {TABS.map((t) => (
            <button key={t.id} type="button" role="tab" id={`ws-tab-${t.id}`} aria-selected={tab === t.id} aria-controls="ws-panel" className="ws-tab" onClick={() => go(t.id)}>
              {t.label}
            </button>
          ))}
        </div>
        <div id="ws-panel" role="tabpanel" aria-labelledby={`ws-tab-${tab}`}>
          {tab === 'overview' && <OverviewPanel go={go} />}
          {tab === 'guests' && <EnquiriesPanel key="guests" kind="guests" />}
          {tab === 'contacts' && <EnquiriesPanel key="contacts" kind="contacts" />}
          {tab === 'meetings' && <MeetingsPanel />}
          {tab === 'albums' && <AlbumsPanel />}
          {tab === 'council' && <CouncilPanel />}
          {tab === 'settings' && <SettingsPanel />}
        </div>
      </div>
    </AppLayout>
  );
};
