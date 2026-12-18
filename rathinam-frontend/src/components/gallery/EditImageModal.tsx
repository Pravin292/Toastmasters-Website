import React, { useEffect, useState } from 'react';
import { Modal } from '../common/Modal';
import { Button } from '../common/Button';
import { ErrorMessage } from '../common/ErrorMessage';
import { galleryApi } from '../../api/galleryApi';
import { ArchiveMeeting, GalleryImage } from '../../types';

interface Props {
  image: GalleryImage | null;
  meetings: ArchiveMeeting[];
  onClose: () => void;
  onSaved: () => void;
}

export const EditImageModal: React.FC<Props> = ({ image, meetings, onClose, onSaved }) => {
  const [caption, setCaption] = useState('');
  const [description, setDescription] = useState('');
  const [eventName, setEventName] = useState('');
  const [takenOn, setTakenOn] = useState('');
  const [meetingId, setMeetingId] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!image) return;
    setCaption(image.caption ?? '');
    setDescription(image.description ?? '');
    setEventName(image.eventName ?? '');
    setTakenOn(image.takenOn);
    setMeetingId(image.meetingId ?? '');
    setError(null);
  }, [image]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!image) return;
    setBusy(true);
    try {
      await galleryApi.updateImage(image.id, { caption, description, eventName, takenOn, meetingId: meetingId || null });
      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal isOpen={image !== null} onClose={onClose} title="Edit photograph">
      <form onSubmit={save} className="gallery-form">
        {error && <ErrorMessage message={error} />}
        <label>Caption<input value={caption} onChange={(e) => setCaption(e.target.value)} maxLength={300} /></label>
        <label>Description<textarea value={description} onChange={(e) => setDescription(e.target.value)} maxLength={4000} rows={3} /></label>
        <label>Event name<input value={eventName} onChange={(e) => setEventName(e.target.value)} maxLength={200} /></label>
        <label>
          Meeting
          <select value={meetingId} onChange={(e) => setMeetingId(e.target.value)}>
            <option value="">No meeting</option>
            {meetings.map((m) => (<option key={m.id} value={m.id}>{m.title}</option>))}
          </select>
        </label>
        <label>Date taken<input type="date" value={takenOn} onChange={(e) => setTakenOn(e.target.value)} required /></label>
        <div className="gallery-form-actions">
          <Button type="submit" variant="gold" disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</Button>
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
        </div>
      </form>
    </Modal>
  );
};
