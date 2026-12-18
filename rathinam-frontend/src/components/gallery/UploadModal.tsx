import React, { useEffect, useMemo, useState } from 'react';
import { UploadCloud } from 'lucide-react';
import { Modal } from '../common/Modal';
import { Button } from '../common/Button';
import { ErrorMessage } from '../common/ErrorMessage';
import { galleryApi } from '../../api/galleryApi';
import { ArchiveMeeting } from '../../types';

const ACCEPT = 'image/jpeg,image/png,image/webp';
const MAX_MB = 10;

interface UploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUploaded: (count: number) => void;
  meetings: ArchiveMeeting[];
  /** Fix the meeting (when uploading from a meeting's own page). */
  meetingId?: string;
}

/** Choose several photographs, add the details they share, and upload them together. */
export const UploadModal: React.FC<UploadModalProps> = ({ isOpen, onClose, onUploaded, meetings, meetingId }) => {
  const [files, setFiles] = useState<File[]>([]);
  const [meeting, setMeeting] = useState(meetingId ?? '');
  const [eventName, setEventName] = useState('');
  const [caption, setCaption] = useState('');
  const [description, setDescription] = useState('');
  const [takenOn, setTakenOn] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const previews = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files]);
  useEffect(() => () => previews.forEach((u) => URL.revokeObjectURL(u)), [previews]);
  useEffect(() => {
    if (isOpen) {
      setFiles([]);
      setError(null);
      setMeeting(meetingId ?? '');
    }
  }, [isOpen, meetingId]);

  const choose = (list: FileList | null) => {
    if (!list) return;
    const picked = Array.from(list);
    const bad = picked.find((f) => !ACCEPT.split(',').includes(f.type));
    if (bad) return setError(`${bad.name} is not a JPG, PNG or WEBP image.`);
    const big = picked.find((f) => f.size > MAX_MB * 1024 * 1024);
    if (big) return setError(`${big.name} is larger than ${MAX_MB} MB.`);
    setError(null);
    setFiles(picked);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (files.length === 0) return setError('Choose at least one photograph.');
    setBusy(true);
    setError(null);
    try {
      const done = await galleryApi.upload(files, { meetingId: meeting || undefined, eventName, caption, description, takenOn });
      onUploaded(done.length);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The upload failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Upload photographs">
      <form onSubmit={submit} className="gallery-form">
        {error && <ErrorMessage message={error} />}
        <label className="gallery-drop">
          <UploadCloud size={28} aria-hidden="true" />
          <span>{files.length ? `${files.length} photograph${files.length > 1 ? 's' : ''} chosen` : 'Choose photographs (JPG, PNG or WEBP, up to 10 MB each)'}</span>
          <input type="file" accept={ACCEPT} multiple onChange={(e) => choose(e.target.files)} aria-label="Photographs" />
        </label>
        {previews.length > 0 && (
          <div className="gallery-previews" aria-hidden="true">
            {previews.slice(0, 12).map((u) => (
              <img key={u} src={u} alt="" />
            ))}
            {previews.length > 12 && <span>+{previews.length - 12}</span>}
          </div>
        )}
        {!meetingId && (
          <label>
            Meeting
            <select value={meeting} onChange={(e) => setMeeting(e.target.value)}>
              <option value="">No meeting</option>
              {meetings.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.title}
                </option>
              ))}
            </select>
          </label>
        )}
        <label>
          Event name
          <input value={eventName} onChange={(e) => setEventName(e.target.value)} maxLength={200} placeholder="Defaults to the meeting title" />
        </label>
        <label>
          Caption
          <input value={caption} onChange={(e) => setCaption(e.target.value)} maxLength={300} />
        </label>
        <label>
          Description
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} maxLength={4000} rows={3} />
        </label>
        <label>
          Date taken
          <input type="date" value={takenOn} onChange={(e) => setTakenOn(e.target.value)} />
        </label>
        <div className="gallery-form-actions">
          <Button type="submit" variant="gold" disabled={busy}>
            {busy ? 'Uploading…' : 'Upload'}
          </Button>
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
        </div>
      </form>
    </Modal>
  );
};
