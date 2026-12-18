import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarDays, Camera, Plus } from 'lucide-react';
import { AppLayout } from '../components/layout/AppLayout';
import { Button } from '../components/common/Button';
import { Card } from '../components/common/Card';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { MeetingFormModal } from '../components/gallery/MeetingFormModal';
import { useAuth } from '../context/AuthContext';
import { assetUrl } from '../api/client';
import { galleryApi } from '../api/galleryApi';
import { ArchiveMeeting } from '../types';
import '../styles/GalleryPage.css';

export const fmtDate = (d: string) => new Date(d + 'T00:00:00').toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });

/** Every past meeting as a card, newest first. */
export const ArchivesPage: React.FC = () => {
  const { isOfficer } = useAuth();
  const navigate = useNavigate();
  const [items, setItems] = useState<ArchiveMeeting[]>([]);
  const [page, setPage] = useState(0);
  const [last, setLast] = useState(true);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const load = useCallback(async (target: number, append: boolean) => {
    try {
      const res = await galleryApi.meetings(target, 12);
      setItems((prev) => (append ? [...prev, ...res.items] : res.items));
      setPage(res.page);
      setLast(res.last);
      setTotal(res.total);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load the meetings.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(0, false);
  }, [load]);

  return (
    <AppLayout title="Meeting Archives">
      <div className="gallery-page">
        <header className="gallery-head">
          <div>
            <span className="excom-kicker">Meeting archives</span>
            <h1>Every meeting, remembered</h1>
            <p>{total > 0 ? `${total} meeting${total === 1 ? '' : 's'} on record.` : 'Open a meeting to see its theme and photographs.'}</p>
          </div>
          {isOfficer && (
            <Button variant="gold" onClick={() => setCreating(true)}>
              <Plus size={18} /> New meeting
            </Button>
          )}
        </header>

        {error && <ErrorMessage message={error} />}
        {loading ? (
          <LoadingSpinner />
        ) : items.length === 0 ? (
          <Card>
            <p>{isOfficer ? 'No meetings archived yet. Create the first one; photographs are optional.' : 'No meetings have been archived yet.'}</p>
          </Card>
        ) : (
          <>
            <ul className="meeting-cards">
              {items.map((m) => (
                <li key={m.id}>
                  <button type="button" className="meeting-card" onClick={() => navigate(`/archives/${m.id}`)}>
                    <span className="meeting-card-cover">
                      {m.coverUrl ? (
                        <img src={assetUrl(m.coverUrl)} alt="" loading="lazy" decoding="async" />
                      ) : (
                        <span className="meeting-card-placeholder" aria-hidden="true">{m.meetingNumber ? `#${m.meetingNumber}` : <CalendarDays size={40} />}</span>
                      )}
                    </span>
                    <span className="meeting-card-body">
                      <strong>{m.title}</strong>
                      {m.theme && <span className="meeting-card-theme">{m.theme}</span>}
                      <span className="meeting-card-meta">
                        <span>{fmtDate(m.meetingDate)}</span>
                        <span><Camera size={14} aria-hidden="true" /> {m.photoCount}</span>
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            {!last && (
              <div className="gallery-more">
                <Button variant="secondary" onClick={() => load(page + 1, true)}>Show earlier meetings</Button>
              </div>
            )}
          </>
        )}
      </div>
      <MeetingFormModal isOpen={creating} onClose={() => setCreating(false)} onSaved={(m) => navigate(`/archives/${m.id}`)} />
    </AppLayout>
  );
};
