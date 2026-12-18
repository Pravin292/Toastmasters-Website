import React, { useCallback, useEffect, useState } from 'react';
import { accountApi } from '../../api/accountApi';
import { AccountRole, AccountSummary } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { Card } from '../common/Card';
import { Button } from '../common/Button';
import { Modal } from '../common/Modal';
import { Badge } from '../common/Badge';
import { LoadingSpinner } from '../common/LoadingSpinner';

const ROLES: AccountRole[] = ['MEMBER', 'OFFICER', 'PRESIDENT', 'ADMIN'];

const selectStyle: React.CSSProperties = {
  padding: '6px 8px', borderRadius: 6, border: '1px solid rgba(0, 65, 101, 0.28)',
  background: '#ffffff', color: 'var(--st-text)',
};

/** Administrators only: grant officer roles, switch accounts off, reset passwords. */
export const AccountsPanel: React.FC = () => {
  const { user } = useAuth();
  const [accounts, setAccounts] = useState<AccountSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [resetFor, setResetFor] = useState<AccountSummary | null>(null);
  const [newPassword, setNewPassword] = useState('');

  const load = useCallback(async () => {
    try {
      setAccounts(await accountApi.list());
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load accounts.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const run = async (action: () => Promise<unknown>, success: string) => {
    setError(null);
    setNotice(null);
    try {
      await action();
      setNotice(success);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'That change could not be saved.');
    }
  };

  const submitReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetFor) return;
    await run(() => accountApi.resetPassword(resetFor.id, newPassword), `Password reset for ${resetFor.email}.`);
    setResetFor(null);
    setNewPassword('');
  };

  return (
    <Card flat className="admin-accounts" style={{ marginTop: 24 }}>
      <h2 style={{ fontSize: 'var(--fs-xl)', marginBottom: 6 }}>Accounts and roles <small style={{ fontSize: 'var(--fs-sm)', color: 'var(--st-text-3)' }}>{accounts.length}</small></h2>
      <p style={{ color: 'var(--st-text-3)', fontSize: 'var(--fs-sm)', marginBottom: 16 }}>
        Only administrators see this. Role changes take effect immediately. You cannot change or disable your own account.
      </p>
      {error && <div role="alert" style={{ color: 'var(--st-danger)', marginBottom: 12 }}>{error}</div>}
      {notice && <div role="status" style={{ color: 'var(--st-ok)', marginBottom: 12 }}>{notice}</div>}
      {loading ? <LoadingSpinner /> : (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 'var(--fs-sm)' }}>
            <thead>
              <tr style={{ textAlign: 'left', color: 'var(--st-text-3)' }}>
                <th style={{ padding: 8 }}>Member</th><th style={{ padding: 8 }}>Email</th>
                <th style={{ padding: 8 }}>Role</th><th style={{ padding: 8 }}>Status</th><th style={{ padding: 8 }} />
              </tr>
            </thead>
            <tbody>
              {accounts.map((a) => {
                const self = a.email.toLowerCase() === user?.email?.toLowerCase();
                return (
                  <tr key={a.id} style={{ borderTop: '1px solid rgba(148,163,184,0.15)' }}>
                    <td style={{ padding: 8 }}>{a.displayName ?? '—'}</td>
                    <td style={{ padding: 8 }}>{a.email}</td>
                    <td style={{ padding: 8 }}>
                      <select
                        aria-label={`Role for ${a.email}`}
                        style={selectStyle}
                        value={a.role}
                        disabled={self}
                        onChange={(e) => run(() => accountApi.changeRole(a.id, e.target.value as AccountRole), `${a.email} is now ${e.target.value}.`)}
                      >
                        {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
                      </select>
                    </td>
                    <td style={{ padding: 8 }}><Badge variant={a.enabled ? 'completed' : 'cancelled'}>{a.enabled ? 'Active' : 'Disabled'}</Badge></td>
                    <td style={{ padding: 8, display: 'flex', gap: 8 }}>
                      <Button variant="secondary" disabled={self} onClick={() => run(() => accountApi.setEnabled(a.id, !a.enabled), `${a.email} ${a.enabled ? 'disabled' : 'enabled'}.`)}>
                        {a.enabled ? 'Disable' : 'Enable'}
                      </Button>
                      <Button variant="secondary" onClick={() => setResetFor(a)}>Reset password</Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Modal isOpen={resetFor !== null} onClose={() => setResetFor(null)} title={`Reset password for ${resetFor?.email ?? ''}`}>
        <form onSubmit={submitReset} style={{ display: 'grid', gap: 14 }}>
          <label style={{ display: 'grid', gap: 6, fontSize: 'var(--fs-sm)' }}>
            New password (8+ characters, letters and numbers)
            <input type="password" required minLength={8} maxLength={72} autoComplete="new-password" style={{ ...selectStyle, padding: '10px 12px' }} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
          </label>
          <p style={{ color: 'var(--st-text-3)', fontSize: 'var(--fs-xs)' }}>Tell the member this password in person, and ask them to change it after signing in.</p>
          <Button type="submit" variant="gold">Reset password</Button>
        </form>
      </Modal>
    </Card>
  );
};
