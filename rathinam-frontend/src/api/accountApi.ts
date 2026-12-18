import { request } from './client';
import { AccountRole, AccountSummary } from '../types';

export const accountApi = {
  list: () => request<AccountSummary[]>('/accounts', { method: 'GET' }),

  changeRole: (id: string, role: AccountRole) =>
    request<AccountSummary>(`/accounts/${id}/role`, { method: 'PATCH', body: JSON.stringify({ role }) }),

  setEnabled: (id: string, enabled: boolean) =>
    request<AccountSummary>(`/accounts/${id}/enabled`, { method: 'PATCH', body: JSON.stringify({ enabled }) }),

  resetPassword: (id: string, newPassword: string) =>
    request<void>(`/accounts/${id}/reset-password`, { method: 'POST', body: JSON.stringify({ newPassword }) }),
};
