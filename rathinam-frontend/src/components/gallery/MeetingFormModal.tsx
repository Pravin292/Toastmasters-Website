import React, { useEffect, useState } from 'react';
import { Modal } from '../common/Modal';
import { Button } from '../common/Button';
import { ErrorMessage } from '../common/ErrorMessage';
import { galleryApi } from '../../api/galleryApi';
import { ArchiveMeeting } from '../../types';

interface Props {
  isOpen: boolean;
  meeting?: ArchiveMeeting | null;
  onClose: () => void;
  onSaved: (m: ArchiveMeeting) => void;
}

/** Create a meeting (no photograph needed) or edit an existing one. */
export const MeetingFormModal: React.FC<Props> = ({ isOpen, meeting, onClose, onSaved }) => {
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');
  const [number, setNumber] = useState('');
  const [theme, setTheme] = useState('');
  const [description, setDescription] = useState('');
  const [cover, setCover] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setTitle(meeting?.title ?? '');
    setDate(meeting?.meetingDate ?? '');
    setNumber(meeting?.meetingNumber != null ? String(meeting.meetingNumber) : '');
    setTheme(meeting?.theme ?? '');
    setDescription(meeting?.description ?? '');
    setCover(null);
    setError(null);
  }, [isOpen, meeting]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const data = { title, meetingDate: date, meetingNumber: number ? Number(number) : null, theme, description };
      let saved = meeting ? await galleryApi.updateMeeting(meeting.id, data) : await galleryApi.createMeeting(data);
      if (cover) saved = await galleryApi.uploadCover(saved.id, cover);
      onSaved(saved);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the meeting.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={meeting ? 'Edit meeting' : 'New meeting'}>
      <form onSubmit={save} className="gallery-form">
        {error && <ErrorMessage message={error} />}
        <label>Title<input value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={200} placeholder="Club Meeting #45" /></label>
        <label>Date<input type="date" value={date} onChange={(e) => setDate(e.target.value)} required /></label>
        <label>Meeting number (optional)<input type="number" min={1} value={number} onChange={(e) => setNumber(e.target.value)} /></label>
        <label>Theme<input value={theme} onChange={(e) => setTheme(e.target.value)} maxLength={255} placeholder="Leadership Through Communication" /></label>
        <label>Description (optional)<textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} maxLength={4000} /></label>
        <label>
          Cover photograph (optional)
          <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setCover(e.target.files?.[0] ?? null)} />
        </label>
        <div className="gallery-form-actions">
          <Button type="submit" variant="gold" disabled={busy}>{busy ? 'Saving…' : meeting ? 'Save changes' : 'Create meeting'}</Button>
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
        </div>
      </form>
    </Modal>
  );
};
