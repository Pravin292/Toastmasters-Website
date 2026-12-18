import React, { useState } from 'react';
import { authApi } from '../../api/authApi';
import { Modal } from '../common/Modal';
import { Button } from '../common/Button';

const inputStyle: React.CSSProperties = {
  width: '100%', padding: '10px 12px', borderRadius: 8, border: '1px solid rgba(0, 65, 101, 0.28)',
  background: '#ffffff', color: 'var(--st-text)', fontSize: 'var(--fs-md)',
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
          <p style={{ color: 'var(--st-ok)', marginBottom: 16 }}>Your password has been changed.</p>
          <Button variant="primary" onClick={close}>Close</Button>
        </div>
      ) : (
        <form onSubmit={submit} style={{ display: 'grid', gap: 14 }}>
          {error && <div role="alert" style={{ color: 'var(--st-danger)', fontSize: 'var(--fs-sm)' }}>{error}</div>}
          <label style={{ display: 'grid', gap: 6, fontSize: 'var(--fs-sm)' }}>
            Current password
            <input type="password" required autoComplete="current-password" style={inputStyle} value={current} onChange={(e) => setCurrent(e.target.value)} />
          </label>
          <label style={{ display: 'grid', gap: 6, fontSize: 'var(--fs-sm)' }}>
            New password (8+ characters, letters and numbers)
            <input type="password" required minLength={8} maxLength={72} autoComplete="new-password" style={inputStyle} value={next} onChange={(e) => setNext(e.target.value)} />
          </label>
          <label style={{ display: 'grid', gap: 6, fontSize: 'var(--fs-sm)' }}>
            Confirm new password
            <input type="password" required minLength={8} maxLength={72} autoComplete="new-password" style={inputStyle} value={confirm} onChange={(e) => setConfirm(e.target.value)} />
          </label>
          <Button type="submit" variant="gold" disabled={busy}>{busy ? 'Saving…' : 'Change password'}</Button>
        </form>
      )}
    </Modal>
  );
};
