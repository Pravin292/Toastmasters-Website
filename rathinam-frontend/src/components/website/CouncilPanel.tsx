import React, { useEffect, useState } from 'react';
import { siteApi, protectedImage, TermView, CouncilMemberView, CouncilPosition, POSITIONS, TermInput } from '../../api/siteApi';
import { Button } from '../common/Button';
import { Modal } from '../common/Modal';
import { LoadingSpinner } from '../common/LoadingSpinner';
import { ErrorMessage } from '../common/ErrorMessage';
import { Notice, PublicBadge, errorText, fmtDate } from './shared';

/**
 * Leadership terms and their office bearers. Making a new term current moves the previous one into the public
 * "Previous Executive Councils" archive automatically. Profiles appear publicly only when published.
 */
export const CouncilPanel: React.FC = () => {
  const [terms, setTerms] = useState<TermView[] | null>(null);
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');
  const [termModal, setTermModal] = useState<TermView | 'new' | null>(null);
  const [memberModal, setMemberModal] = useState<{ term: TermView; member: CouncilMemberView | null } | null>(null);
  const load = () => siteApi.terms().then(setTerms).catch((e) => setError(errorText(e)));
  useEffect(() => { load(); }, []);
  const done = (m: string) => { setTermModal(null); setMemberModal(null); setOk(m); load(); };

  const removeTerm = async (t: TermView) => {
    if (!window.confirm(`Delete the term ${t.label} and its ${t.members.length} profiles? This cannot be undone.`)) return;
    try { await siteApi.deleteTerm(t.id); done(`Deleted ${t.label}.`); } catch (e) { setError(errorText(e)); }
  };

  return (
    <section className="admin-card" aria-labelledby="ws-council">
      <div className="admin-card-head">
        <h2 id="ws-council">Executive Council</h2>
        <Button variant="gold" onClick={() => setTermModal('new')}>Add a term</Button>
      </div>
      <p className="ws-help">Add only confirmed office bearers. The President’s message is shown only when you publish it.</p>
      {error && <ErrorMessage message={error} />}
      {ok && <Notice kind="ok">{ok}</Notice>}
      {!terms ? <LoadingSpinner /> : terms.length === 0 ? (
        <p className="admin-empty">No terms yet. Add the current Toastmasters term (for example 2026–27) to start.</p>
      ) : (
        <div className="ws-stack">
          {terms.map((t) => (
            <article key={t.id} className="ws-term">
              <header className="ws-term-head">
                <div>
                  <h3>{t.label} {t.current && <span className="ws-badge ws-badge-on">Current term</span>}</h3>
                  <small>{t.startsOn && t.endsOn ? `${fmtDate(t.startsOn)} to ${fmtDate(t.endsOn)}` : 'Dates not set'}{t.presidentMessage ? `, President’s message ${t.presidentMessagePublished ? 'published' : 'not published'}` : ''}</small>
                </div>
                <span className="admin-row-actions">
                  <Button variant="secondary" onClick={() => setMemberModal({ term: t, member: null })}>Add office bearer</Button>
                  <Button variant="secondary" onClick={() => setTermModal(t)}>Edit term</Button>
                  <Button variant="danger" onClick={() => removeTerm(t)}>Delete</Button>
                </span>
              </header>
              {t.members.length === 0 ? <p className="ws-help">No office bearers added yet.</p> : (
                <ul className="ws-people">
                  {t.members.map((m) => (
                    <li key={m.id}>
                      <button type="button" className="ws-person" onClick={() => setMemberModal({ term: t, member: m })}>
                        <Portrait path={m.photoUrl} />
                        <span><strong>{m.fullName}</strong><small>{m.positionTitle}</small></span>
                        <PublicBadge on={m.published} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </article>
          ))}
        </div>
      )}
      {termModal && <TermModal term={termModal === 'new' ? null : termModal} onClose={() => setTermModal(null)} onSaved={done} />}
      {memberModal && <MemberModal term={memberModal.term} member={memberModal.member} onClose={() => setMemberModal(null)} onSaved={done} />}
    </section>
  );
};

/** Council photographs are protected until published, so they are fetched with the officer's sign-in. */
const Portrait: React.FC<{ path: string | null }> = ({ path }) => {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    let url: string | null = null;
    if (path) protectedImage(path).then((u) => { url = u; setSrc(u); }).catch(() => setSrc(null));
    else setSrc(null);
    return () => { if (url) URL.revokeObjectURL(url); };
  }, [path]);
  return src ? <img className="ws-portrait" src={src} alt="" /> : <span className="ws-portrait ws-portrait-blank" aria-hidden="true" />;
};

const TermModal: React.FC<{ term: TermView | null; onClose: () => void; onSaved: (m: string) => void }> = ({ term, onClose, onSaved }) => {
  const [v, setV] = useState<TermInput>({
    label: term?.label ?? '', startsOn: term?.startsOn ?? null, endsOn: term?.endsOn ?? null, current: term?.current ?? true,
    presidentMessage: term?.presidentMessage ?? null, presidentMessagePublished: term?.presidentMessagePublished ?? false,
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      if (term) await siteApi.updateTerm(term.id, v); else await siteApi.createTerm(v);
      onSaved(`Saved ${v.label}.`);
    } catch (err) { setError(errorText(err)); setBusy(false); }
  };
  return (
    <Modal isOpen onClose={onClose} title={term ? `Edit ${term.label}` : 'Add a term'}>
      <form onSubmit={save} className="gallery-form">
        {error && <ErrorMessage message={error} />}
        <label>Term<input required maxLength={60} value={v.label} onChange={(e) => setV({ ...v, label: e.target.value })} placeholder="2026–27" /></label>
        <div className="ws-two">
          <label>Starts<input type="date" value={v.startsOn ?? ''} onChange={(e) => setV({ ...v, startsOn: e.target.value || null })} /></label>
          <label>Ends<input type="date" value={v.endsOn ?? ''} onChange={(e) => setV({ ...v, endsOn: e.target.value || null })} /></label>
        </div>
        <label className="ws-check"><input type="checkbox" checked={v.current} onChange={(e) => setV({ ...v, current: e.target.checked })} /> This is the current term (the previous current term moves to the archive)</label>
        <label>President’s message (optional)<textarea rows={5} maxLength={4000} value={v.presidentMessage ?? ''} onChange={(e) => setV({ ...v, presidentMessage: e.target.value || null })} /></label>
        <label className="ws-check"><input type="checkbox" checked={v.presidentMessagePublished} onChange={(e) => setV({ ...v, presidentMessagePublished: e.target.checked })} /> The President has approved this message for the website</label>
        <div className="gallery-form-actions">
          <Button type="submit" variant="gold" disabled={busy}>{busy ? 'Saving…' : 'Save term'}</Button>
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
        </div>
      </form>
    </Modal>
  );
};

const MemberModal: React.FC<{ term: TermView; member: CouncilMemberView | null; onClose: () => void; onSaved: (m: string) => void }> = ({ term, member, onClose, onSaved }) => {
  const taken = new Set(term.members.filter((m) => m.id !== member?.id).map((m) => m.position));
  const [position, setPosition] = useState<CouncilPosition>(member?.position ?? (POSITIONS.find((p) => !taken.has(p.id))?.id ?? 'PRESIDENT'));
  const [fullName, setFullName] = useState(member?.fullName ?? '');
  const [bio, setBio] = useState(member?.bio ?? '');
  const [message, setMessage] = useState(member?.message ?? '');
  const [linkedin, setLinkedin] = useState(member?.linkedinUrl ?? '');
  const [published, setPublished] = useState(member?.published ?? false);
  const [photo, setPhoto] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const input = { termId: term.id, position, fullName, bio: bio || null, message: message || null, linkedinUrl: linkedin || null, published, sortOrder: member?.sortOrder ?? 0 };
      const saved = member ? await siteApi.updateMember(member.id, input) : await siteApi.createMember(input);
      if (photo) await siteApi.uploadMemberPhoto(saved.id, photo);
      onSaved(`Saved ${fullName}.`);
    } catch (err) { setError(errorText(err)); setBusy(false); }
  };
  const remove = async () => {
    if (!member || !window.confirm(`Delete ${member.fullName}’s profile?`)) return;
    try { await siteApi.deleteMember(member.id); onSaved(`Deleted ${member.fullName}’s profile.`); } catch (err) { setError(errorText(err)); }
  };
  const removePhoto = async () => {
    if (!member) return;
    try { await siteApi.removeMemberPhoto(member.id); onSaved('Photograph removed.'); } catch (err) { setError(errorText(err)); }
  };

  return (
    <Modal isOpen onClose={onClose} title={member ? `Edit ${member.fullName}` : `Add an office bearer to ${term.label}`}>
      <form onSubmit={save} className="gallery-form">
        {error && <ErrorMessage message={error} />}
        <label>Position
          <select value={position} onChange={(e) => setPosition(e.target.value as CouncilPosition)}>
            {POSITIONS.map((p) => <option key={p.id} value={p.id}>{p.title}{taken.has(p.id) ? ' (already filled)' : ''}</option>)}
          </select>
        </label>
        <label>Full name<input required maxLength={150} value={fullName} onChange={(e) => setFullName(e.target.value)} /></label>
        <label>Short biography (optional)<textarea rows={3} maxLength={2000} value={bio} onChange={(e) => setBio(e.target.value)} /></label>
        <label>Personal message (optional)<textarea rows={2} maxLength={1500} value={message} onChange={(e) => setMessage(e.target.value)} /></label>
        <label>LinkedIn address (optional)<input type="url" maxLength={300} value={linkedin} onChange={(e) => setLinkedin(e.target.value)} placeholder="https://www.linkedin.com/in/..." /></label>
        <label>Photograph (JPG, PNG or WEBP, up to 10 MB)
          <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setPhoto(e.target.files?.[0] ?? null)} />
        </label>
        {member?.photoUrl && !photo && <p className="ws-help">A photograph is saved. Choose a file to replace it, or <button type="button" className="ws-inline" onClick={removePhoto}>remove it</button>.</p>}
        <label className="ws-check"><input type="checkbox" checked={published} onChange={(e) => setPublished(e.target.checked)} /> Show this profile on the public website</label>
        <div className="gallery-form-actions">
          <Button type="submit" variant="gold" disabled={busy}>{busy ? 'Saving…' : 'Save profile'}</Button>
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          {member && <Button type="button" variant="danger" onClick={remove}>Delete profile</Button>}
        </div>
      </form>
    </Modal>
  );
};
