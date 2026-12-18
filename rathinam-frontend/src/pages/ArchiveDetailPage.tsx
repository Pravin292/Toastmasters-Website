import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CalendarDays, ImagePlus, Pencil, Trash2 } from 'lucide-react';
import { AppLayout } from '../components/layout/AppLayout';
import { Button } from '../components/common/Button';
import { Card } from '../components/common/Card';
import { Modal } from '../components/common/Modal';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { PhotoGrid } from '../components/gallery/PhotoGrid';
import { Lightbox } from '../components/gallery/Lightbox';
import { UploadModal } from '../components/gallery/UploadModal';
import { EditImageModal } from '../components/gallery/EditImageModal';
import { MeetingFormModal } from '../components/gallery/MeetingFormModal';
import { useAuth } from '../context/AuthContext';
import { assetUrl } from '../api/client';
import { galleryApi } from '../api/galleryApi';
import { ArchiveMeetingDetail, GalleryImage } from '../types';
import { fmtDate } from './ArchivesPage';
import '../styles/GalleryPage.css';

/** One meeting: its details, cover and every photograph. */
export const ArchiveDetailPage: React.FC = () => {
  const { id = '' } = useParams();
  const { isOfficer } = useAuth();
  const navigate = useNavigate();
  const [detail, setDetail] = useState<ArchiveMeetingDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [viewing, setViewing] = useState<number | null>(null);
  const [uploading, setUploading] = useState(false);
  const [editingMeeting, setEditingMeeting] = useState(false);
  const [deletingMeeting, setDeletingMeeting] = useState(false);
  const [editingImage, setEditingImage] = useState<GalleryImage | null>(null);
  const [deletingImage, setDeletingImage] = useState<GalleryImage | null>(null);

  const load = useCallback(async () => {
    try {
      setDetail(await galleryApi.meeting(id));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load this meeting.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const guard = async (fn: () => Promise<unknown>, success: string) => {
    try {
      await fn();
      setNotice(success);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'That did not work.');
    }
  };

  if (loading) return <AppLayout title="Meeting"><LoadingSpinner /></AppLayout>;
  if (!detail) {
    return (
      <AppLayout title="Meeting">
        <ErrorMessage message={error ?? 'This meeting could not be found.'} />
        <Link to="/archives">Back to all meetings</Link>
      </AppLayout>
    );
  }
  const { meeting, images } = detail;

  return (
    <AppLayout title={meeting.title}>
      <div className="gallery-page">
        <Link to="/archives" className="gallery-back"><ArrowLeft size={16} /> All meetings</Link>

        <section className="meeting-hero">
          <div className="meeting-hero-cover">
            {meeting.coverUrl ? <img src={assetUrl(meeting.coverUrl)} alt="" /> : <span aria-hidden="true">{meeting.meetingNumber ? `#${meeting.meetingNumber}` : <CalendarDays size={56} />}</span>}
          </div>
          <div className="meeting-hero-text">
            <span className="excom-kicker">{fmtDate(meeting.meetingDate)}</span>
            <h1>{meeting.title}</h1>
            {meeting.theme && <p className="meeting-hero-theme">{meeting.theme}</p>}
            {meeting.description && <p>{meeting.description}</p>}
            {isOfficer && (
              <div className="gallery-form-actions">
                <Button variant="gold" onClick={() => setUploading(true)}><ImagePlus size={18} /> Add photographs</Button>
                <Button variant="secondary" onClick={() => setEditingMeeting(true)}><Pencil size={16} /> Edit meeting</Button>
                <Button variant="danger" onClick={() => setDeletingMeeting(true)}><Trash2 size={16} /> Delete meeting</Button>
              </div>
            )}
          </div>
        </section>

        {error && <ErrorMessage message={error} />}
        {notice && <div role="status" className="gallery-notice">{notice}</div>}

        {images.length === 0 ? (
          <Card><p>{isOfficer ? 'No photographs for this meeting yet. Add some whenever you have them.' : 'No photographs have been added to this meeting yet.'}</p></Card>
        ) : (
          <PhotoGrid images={images} onOpen={setViewing} />
        )}
      </div>

      {viewing !== null && (
        <Lightbox
          images={images}
          index={viewing}
          onIndex={setViewing}
          onClose={() => setViewing(null)}
          canEdit={isOfficer}
          onMakeCover={(img) => guard(() => galleryApi.chooseCover(meeting.id, img.id), 'Cover updated.')}
          onEdit={(img) => { setViewing(null); setEditingImage(img); }}
          onDelete={(img) => { setViewing(null); setDeletingImage(img); }}
        />
      )}
      <UploadModal isOpen={uploading} onClose={() => setUploading(false)} meetings={[meeting]} meetingId={meeting.id} onUploaded={(n) => { setNotice(`${n} photograph${n === 1 ? '' : 's'} added.`); load(); }} />
      <EditImageModal image={editingImage} meetings={[meeting]} onClose={() => setEditingImage(null)} onSaved={() => { setNotice('Photograph updated.'); load(); }} />
      <MeetingFormModal isOpen={editingMeeting} meeting={meeting} onClose={() => setEditingMeeting(false)} onSaved={() => { setNotice('Meeting updated.'); load(); }} />
      <Modal isOpen={deletingImage !== null} onClose={() => setDeletingImage(null)} title="Delete this photograph?">
        <p style={{ marginBottom: 18 }}>It will be removed from this meeting and the gallery. This cannot be undone.</p>
        <div className="gallery-form-actions">
          <Button variant="danger" onClick={async () => { const t = deletingImage; setDeletingImage(null); setViewing(null); if (t) await guard(() => galleryApi.deleteImage(t.id), 'Photograph deleted.'); }}>Delete photograph</Button>
          <Button variant="secondary" onClick={() => setDeletingImage(null)}>Keep it</Button>
        </div>
      </Modal>
      <Modal isOpen={deletingMeeting} onClose={() => setDeletingMeeting(false)} title="Delete this meeting?">
        <p style={{ marginBottom: 18 }}>The meeting record is removed. Its photographs stay in the gallery, without a meeting.</p>
        <div className="gallery-form-actions">
          <Button variant="danger" onClick={async () => { try { await galleryApi.deleteMeeting(meeting.id); navigate('/archives'); } catch (err) { setError(err instanceof Error ? err.message : 'Could not delete.'); setDeletingMeeting(false); } }}>Delete meeting</Button>
          <Button variant="secondary" onClick={() => setDeletingMeeting(false)}>Keep it</Button>
        </div>
      </Modal>
    </AppLayout>
  );
};
