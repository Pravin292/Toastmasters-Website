import React, { useState } from 'react';
import { authApi } from '../../api/authApi';
import { Modal } from '../common/Modal';
import { Button } from '../common/Button';

const inputStyle: React.CSSProperties = {
  width: '100%', padding: '10px 12px', borderRadius: 8, border: '1px solid rgba(148,163,184,0.35)',
  background: 'rgba(15,23,42,0.6)', color: '#F8FAFC', fontSize: '0.95rem',
};

/** Lets a signed-in person change their own password. */
export const ChangePasswordModal: React.FC<{ isOpen: boolean; onClose: () => void }> = ({ isOpen, onClose }) => {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  const close = () => {
    setCurrent(''); setNext(''); setConfirm(''); setError(null); setDone(false);
    onClose();
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (next !== confirm) { setError('The new passwords do not match.'); return; }
    setBusy(true);
    try {
      await authApi.changePassword(current, next);
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not change the password.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={close} title="Change password">
      {done ? (
        <div>
          <p style={{ color: '#34D399', marginBottom: 16 }}>Your password has been changed.</p>
          <Button variant="primary" onClick={close}>Close</Button>
        </div>
      ) : (
        <form onSubmit={submit} style={{ display: 'grid', gap: 14 }}>
          {error && <div role="alert" style={{ color: '#FCA5A5', fontSize: '0.9rem' }}>{error}</div>}
          <label style={{ display: 'grid', gap: 6, fontSize: '0.85rem' }}>
            Current password
            <input type="password" required autoComplete="current-password" style={inputStyle} value={current} onChange={(e) => setCurrent(e.target.value)} />
          </label>
          <label style={{ display: 'grid', gap: 6, fontSize: '0.85rem' }}>
            New password (8+ characters, letters and numbers)
            <input type="password" required minLength={8} maxLength={72} autoComplete="new-password" style={inputStyle} value={next} onChange={(e) => setNext(e.target.value)} />
          </label>
          <label style={{ display: 'grid', gap: 6, fontSize: '0.85rem' }}>
            Confirm new password
            <input type="password" required minLength={8} maxLength={72} autoComplete="new-password" style={inputStyle} value={confirm} onChange={(e) => setConfirm(e.target.value)} />
          </label>
          <Button type="submit" variant="gold" disabled={busy}>{busy ? 'Saving…' : 'Change password'}</Button>
        </form>
      )}
    </Modal>
  );
};
