import React, { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp } from 'lucide-react';
import { siteApi, AlbumPublication, AlbumCategory, CATEGORIES, MeetingPublication } from '../../api/siteApi';
import { assetUrl } from '../../api/client';
import { Button } from '../common/Button';
import { Modal } from '../common/Modal';
import { LoadingSpinner } from '../common/LoadingSpinner';
import { ErrorMessage } from '../common/ErrorMessage';
import { Notice, PublicBadge, errorText, fmtDate, PUBLIC_SITE } from './shared';

/**
 * Albums are the dashboard's meeting archives (created, uploaded to and captioned in Archives). Here an officer chooses
 * a category, links the album to its meeting, puts the photographs in order and publishes it.
 */
export const AlbumsPanel: React.FC = () => {
  const [albums, setAlbums] = useState<AlbumPublication[] | null>(null);
  const [meetings, setMeetings] = useState<MeetingPublication[]>([]);
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');
  const [editing, setEditing] = useState<AlbumPublication | null>(null);
  const load = () => siteApi.albums().then(setAlbums).catch((e) => setError(errorText(e)));
  useEffect(() => {
    load();
    siteApi.meetings(0, 100).then((p) => setMeetings(p.items)).catch(() => undefined);
  }, []);

  return (
    <section className="admin-card" aria-labelledby="ws-albums">
      <div className="admin-card-head">
        <h2 id="ws-albums">Albums on the website</h2>
        <a className="ws-link" href="/archives">Create albums and upload photographs</a>
      </div>
      <p className="ws-help">Only published albums appear in the public Gallery. An album needs at least one photograph before it can be published.</p>
      {error && <ErrorMessage message={error} />}
      {ok && <Notice kind="ok">{ok}</Notice>}
      {!albums ? <LoadingSpinner /> : albums.length === 0 ? (
        <p className="admin-empty">No albums yet. Create one in Archives and upload its photographs.</p>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead><tr><th>Album</th><th>Category</th><th>Photos</th><th>Website</th><th className="admin-right">Actions</th></tr></thead>
            <tbody>
              {albums.map((a) => (
                <tr key={a.id}>
                  <td>
                    <span className="ws-album">
                      {a.coverUrl ? <img src={assetUrl(a.coverUrl)} alt="" /> : <span className="ws-album-blank" aria-hidden="true" />}
                      <span><strong>{a.title}</strong><br /><small>{fmtDate(a.date)}{a.meetingNumber ? `, meeting ${a.meetingNumber}` : ''}</small></span>
                    </span>
                  </td>
                  <td>{CATEGORIES.find((c) => c.id === a.category)?.label}</td>
                  <td>{a.photoCount}</td>
                  <td><PublicBadge on={a.published} /></td>
                  <td className="admin-right">
                    <span className="admin-row-actions">
                      {a.published && a.slug && <a className="ws-link" href={`${PUBLIC_SITE}/gallery/${a.slug}`} target="_blank" rel="noopener noreferrer">View</a>}
                      <Button variant="secondary" onClick={() => setEditing(a)}>{a.published ? 'Edit' : 'Publish'}</Button>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {editing && (
        <AlbumModal album={editing} meetings={meetings} onClose={() => setEditing(null)} onSaved={(m) => { setEditing(null); setOk(m); load(); }} />
      )}
    </section>
  );
};

const AlbumModal: React.FC<{ album: AlbumPublication; meetings: MeetingPublication[]; onClose: () => void; onSaved: (m: string) => void }> = ({ album, meetings, onClose, onSaved }) => {
  const [published, setPublished] = useState(album.published || !album.slug);
  const [category, setCategory] = useState<AlbumCategory>(album.category);
  const [meetingId, setMeetingId] = useState(album.meetingId ?? '');
  const [photos, setPhotos] = useState<{ id: string; url: string; caption: string | null }[] | null>(null);
  const [moved, setMoved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => { siteApi.albumImages(album.id).then(setPhotos).catch((e) => setError(errorText(e))); }, [album.id]);

  const move = (i: number, d: number) => {
    if (!photos) return;
    const j = i + d;
    if (j < 0 || j >= photos.length) return;
    const next = [...photos];
    [next[i], next[j]] = [next[j], next[i]];
    setPhotos(next);
    setMoved(true);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      if (moved && photos) await siteApi.orderImages(album.id, photos.map((p) => p.id));
      await siteApi.publishAlbum(album.id, { published, category, meetingId: meetingId || null });
      onSaved(published ? 'The album is in the public Gallery.' : 'Saved. The album is hidden from the website.');
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  };

  return (
    <Modal isOpen onClose={onClose} title={album.title}>
      <form onSubmit={save} className="gallery-form">
        {error && <ErrorMessage message={error} />}
        <label className="ws-check"><input type="checkbox" checked={published} onChange={(e) => setPublished(e.target.checked)} /> Show this album in the public Gallery</label>
        <label>Category
          <select value={category} onChange={(e) => setCategory(e.target.value as AlbumCategory)}>
            {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
          </select>
        </label>
        <label>Meeting (optional)
          <select value={meetingId} onChange={(e) => setMeetingId(e.target.value)}>
            <option value="">Not linked to a meeting</option>
            {meetings.map((m) => <option key={m.id} value={m.id}>Meeting {m.number ?? ''}, {fmtDate(m.startsAt)}{m.theme ? `: ${m.theme}` : ''}</option>)}
          </select>
        </label>
        <div>
          <p className="ws-label">Photograph order on the website</p>
          {!photos ? <LoadingSpinner /> : photos.length === 0 ? <p className="ws-help">This album has no photographs yet.</p> : (
            <ol className="ws-order">
              {photos.map((p, i) => (
                <li key={p.id}>
                  <img src={assetUrl(p.url)} alt="" />
                  <span>{p.caption ?? `Photograph ${i + 1}`}</span>
                  <span className="ws-order-btns">
                    <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Move photograph ${i + 1} up`}><ArrowUp size={16} /></button>
                    <button type="button" onClick={() => move(i, 1)} disabled={i === photos.length - 1} aria-label={`Move photograph ${i + 1} down`}><ArrowDown size={16} /></button>
                  </span>
                </li>
              ))}
            </ol>
          )}
        </div>
        <div className="gallery-form-actions">
          <Button type="submit" variant="gold" disabled={busy}>{busy ? 'Saving…' : 'Save'}</Button>
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
        </div>
      </form>
    </Modal>
  );
};
