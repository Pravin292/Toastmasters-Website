import React, { useEffect, useState } from 'react';
import { siteApi, MeetingPublication } from '../../api/siteApi';
import { Button } from '../common/Button';
import { Modal } from '../common/Modal';
import { LoadingSpinner } from '../common/LoadingSpinner';
import { ErrorMessage } from '../common/ErrorMessage';
import { Notice, PublicBadge, errorText, fmtDate, PUBLIC_SITE } from './shared';

/**
 * Meetings are created and run in the dashboard's Meetings screen. Here an officer decides which of them appear on the
 * public website, and adds the public summary (highlights, announcements, special guests).
 */
export const MeetingsPanel: React.FC = () => {
  const [items, setItems] = useState<MeetingPublication[] | null>(null);
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');
  const [editing, setEditing] = useState<MeetingPublication | null>(null);
  const load = () => siteApi.meetings().then((p) => setItems(p.items)).catch((e) => setError(errorText(e)));
  useEffect(() => { load(); }, []);

  return (
    <section className="admin-card" aria-labelledby="ws-meetings">
      <div className="admin-card-head">
        <h2 id="ws-meetings">Meetings on the website</h2>
        <a className="ws-link" href="/meetings">Create or edit meetings</a>
      </div>
      <p className="ws-help">Publishing shows the meeting's date, time, theme, type, venue and description. The online meeting link is never shown publicly.</p>
      {error && <ErrorMessage message={error} />}
      {ok && <Notice kind="ok">{ok}</Notice>}
      {!items ? <LoadingSpinner /> : items.length === 0 ? (
        <p className="admin-empty">No meetings yet. Create one in Meetings first.</p>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead><tr><th>Meeting</th><th>Date</th><th>Status</th><th>Website</th><th className="admin-right">Actions</th></tr></thead>
            <tbody>
              {items.map((m) => (
                <tr key={m.id}>
                  <td><strong>{m.type === 'SPECIAL' ? 'Special meeting' : 'Meeting'} {m.number ?? ''}</strong><br /><small>{m.theme ?? 'No theme yet'}</small></td>
                  <td>{fmtDate(m.startsAt, true)}</td>
                  <td>{m.status.replace('_', ' ').toLowerCase()}</td>
                  <td><PublicBadge on={m.published} /></td>
                  <td className="admin-right">
                    <span className="admin-row-actions">
                      {m.published && m.slug && <a className="ws-link" href={`${PUBLIC_SITE}/meetings/${m.slug}`} target="_blank" rel="noopener noreferrer">View</a>}
                      <Button variant="secondary" onClick={() => setEditing(m)}>{m.published ? 'Edit' : 'Publish'}</Button>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {editing && (
        <MeetingModal
          meeting={editing}
          onClose={() => setEditing(null)}
          onSaved={(msg) => { setEditing(null); setOk(msg); load(); }}
        />
      )}
    </section>
  );
};

const MeetingModal: React.FC<{ meeting: MeetingPublication; onClose: () => void; onSaved: (msg: string) => void }> = ({ meeting, onClose, onSaved }) => {
  const [published, setPublished] = useState(meeting.published || !meeting.slug);
  const [highlights, setHighlights] = useState(meeting.highlights ?? '');
  const [announcements, setAnnouncements] = useState(meeting.announcements ?? '');
  const [guests, setGuests] = useState(meeting.specialGuests ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await siteApi.publishMeeting(meeting.id, { published, highlights: highlights || null, announcements: announcements || null, specialGuests: guests || null });
      onSaved(published ? 'The meeting is on the website.' : 'Saved. The meeting is hidden from the website.');
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  };
  return (
    <Modal isOpen onClose={onClose} title={`Meeting ${meeting.number ?? ''} on the website`}>
      <form onSubmit={save} className="gallery-form">
        {error && <ErrorMessage message={error} />}
        <label className="ws-check"><input type="checkbox" checked={published} onChange={(e) => setPublished(e.target.checked)} /> Show this meeting on the public website</label>
        <label>Highlights (optional)<textarea rows={3} maxLength={6000} value={highlights} onChange={(e) => setHighlights(e.target.value)} placeholder="What happened, for a past meeting" /></label>
        <label>Announcements (optional)<textarea rows={3} maxLength={6000} value={announcements} onChange={(e) => setAnnouncements(e.target.value)} /></label>
        <label>Special guests (optional)<input maxLength={500} value={guests} onChange={(e) => setGuests(e.target.value)} /></label>
        <p className="ws-help">The photographs come from the album linked to this meeting (Albums tab).</p>
        <div className="gallery-form-actions">
          <Button type="submit" variant="gold" disabled={busy}>{busy ? 'Saving…' : 'Save'}</Button>
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
        </div>
      </form>
    </Modal>
  );
};
