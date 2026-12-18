import { request } from './client';
import { Member, MemberStats } from '../types';

export const memberApi = {
  getMembers: () =>
    request<Member[]>('/members', { method: 'GET' }),

  getStats: () => request<MemberStats[]>('/members/stats', { method: 'GET' }),

  getMemberById: (id: string) =>
    request<Member>(`/members/${id}`, { method: 'GET' }),

  createMember: (data: { firstName: string; lastName: string; email: string; joinDate: string }) =>
    request<Member>('/members', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  updateMember: (id: string, data: Partial<Member>) =>
    request<Member>(`/members/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  uploadPhoto: (id: string, file: File) => {
    const body = new FormData();
    body.append('file', file);
    return request<{ url: string }>(`/members/${id}/photo`, { method: 'POST', body });
  },

  removePhoto: (id: string) => request<void>(`/members/${id}/photo`, { method: 'DELETE' }),
};
