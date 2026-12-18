import React, { useCallback, useEffect, useState } from 'react';
import { ImagePlus } from 'lucide-react';
import { AppLayout } from '../components/layout/AppLayout';
import { Button } from '../components/common/Button';
import { Card } from '../components/common/Card';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { Modal } from '../components/common/Modal';
import { PhotoGrid } from '../components/gallery/PhotoGrid';
import { Lightbox } from '../components/gallery/Lightbox';
import { UploadModal } from '../components/gallery/UploadModal';
import { EditImageModal } from '../components/gallery/EditImageModal';
import { useAuth } from '../context/AuthContext';
import { galleryApi } from '../api/galleryApi';
import { GalleryFilters, GalleryImage } from '../types';
import '../styles/GalleryPage.css';

const PAGE = 24;

/** Photographs from the club's meetings and events, with filters and a full-screen viewer. */
export const GalleryPage: React.FC = () => {
  const { isOfficer } = useAuth();
  const [filters, setFilters] = useState<GalleryFilters>({ events: [], meetings: [] });
  const [meetingId, setMeetingId] = useState('');
  const [event, setEvent] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const [images, setImages] = useState<GalleryImage[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [last, setLast] = useState(true);
  const [loading, setLoading] = useState(true);
  const [more, setMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [viewing, setViewing] = useState<number | null>(null);
  const [uploading, setUploading] = useState(false);
  const [editing, setEditing] = useState<GalleryImage | null>(null);
  const [deleting, setDeleting] = useState<GalleryImage | null>(null);

  const load = useCallback(
    async (target: number, append: boolean) => {
      append ? setMore(true) : setLoading(true);
      try {
        const res = await galleryApi.images({ meetingId, event, from, to, page: target, size: PAGE });
        setImages((prev) => (append ? [...prev, ...res.items] : res.items));
        setTotal(res.total);
        setPage(res.page);
        setLast(res.last);
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Could not load the photographs.');
      } finally {
        setLoading(false);
        setMore(false);
      }
    },
    [meetingId, event, from, to],
  );

  useEffect(() => {
    load(0, false);
  }, [load]);

  const loadFilters = useCallback(() => galleryApi.filters().then(setFilters).catch(() => undefined), []);
  useEffect(() => {
    loadFilters();
  }, [loadFilters]);

  const remove = async () => {
    if (!deleting) return;
    try {
      await galleryApi.deleteImage(deleting.id);
      setDeleting(null);
      setViewing(null);
      setNotice('Photograph deleted.');
      load(0, false);
      loadFilters();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete the photograph.');
      setDeleting(null);
    }
  };

  const filtered = meetingId || event || from || to;

  return (
    <AppLayout title="Gallery">
      <div className="gallery-page">
        <header className="gallery-head">
          <div>
            <span className="excom-kicker">Gallery</span>
            <h1>Club moments</h1>
            <p>Photographs from our meetings and events. {total > 0 && `${total} photograph${total === 1 ? '' : 's'}${filtered ? ' match your filters' : ''}.`}</p>
          </div>
          {isOfficer && (
            <Button variant="gold" onClick={() => setUploading(true)}>
              <ImagePlus size={18} /> Upload photographs
            </Button>
          )}
        </header>

        <Card flat className="gallery-filters">
          <label>
            Meeting
            <select value={meetingId} onChange={(e) => setMeetingId(e.target.value)}>
              <option value="">All meetings</option>
              {filters.meetings.map((m) => (<option key={m.id} value={m.id}>{m.title}</option>))}
            </select>
          </label>
          <label>
            Event
            <select value={event} onChange={(e) => setEvent(e.target.value)}>
              <option value="">All events</option>
              {filters.events.map((n) => (<option key={n} value={n}>{n}</option>))}
            </select>
          </label>
          <label>From<input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
          <label>To<input type="date" value={to} onChange={(e) => setTo(e.target.value)} /></label>
          {filtered && (
            <Button variant="secondary" onClick={() => { setMeetingId(''); setEvent(''); setFrom(''); setTo(''); }}>
              Clear filters
            </Button>
          )}
        </Card>

        {error && <ErrorMessage message={error} />}
        {notice && <div role="status" className="gallery-notice">{notice}</div>}

        {loading ? (
          <LoadingSpinner />
        ) : images.length === 0 ? (
          <Card>
            <p>{filtered ? 'No photographs match these filters.' : isOfficer ? 'No photographs yet. Upload the first ones to start the gallery.' : 'No photographs have been added yet.'}</p>
          </Card>
        ) : (
          <>
            <PhotoGrid images={images} onOpen={setViewing} />
            {!last && (
              <div className="gallery-more">
                <Button variant="secondary" disabled={more} onClick={() => load(page + 1, true)}>
                  {more ? 'Loading…' : 'Show more photographs'}
                </Button>
              </div>
            )}
          </>
        )}
      </div>

      {viewing !== null && (
        <Lightbox
          images={images}
          index={viewing}
          onIndex={setViewing}
          onClose={() => setViewing(null)}
          canEdit={isOfficer}
          onEdit={(img) => { setViewing(null); setEditing(img); }}
          onDelete={(img) => { setViewing(null); setDeleting(img); }}
        />
      )}
      <UploadModal
        isOpen={uploading}
        onClose={() => setUploading(false)}
        meetings={filters.meetings}
        onUploaded={(n) => { setNotice(`${n} photograph${n === 1 ? '' : 's'} uploaded.`); load(0, false); loadFilters(); }}
      />
      <EditImageModal image={editing} meetings={filters.meetings} onClose={() => setEditing(null)} onSaved={() => { setNotice('Photograph updated.'); load(0, false); loadFilters(); }} />
      <Modal isOpen={deleting !== null} onClose={() => setDeleting(null)} title="Delete this photograph?">
        <p style={{ marginBottom: 18 }}>It will be removed from the gallery and from its meeting. This cannot be undone.</p>
        <div className="gallery-form-actions">
          <Button variant="danger" onClick={remove}>Delete photograph</Button>
          <Button variant="secondary" onClick={() => setDeleting(null)}>Keep it</Button>
        </div>
      </Modal>
    </AppLayout>
  );
};
