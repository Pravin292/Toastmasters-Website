import { request } from './client';
import { ImportBatch, ImportResult, MemberProgress, ProgressDashboard, ReviewItem } from '../types';

export const progressApi = {
  dashboard: () => request<ProgressDashboard>('/pathways/progress'),
  verifyLevel: (data: { memberId: string; pathwayCode: string; level: number; completedOn?: string; sourceRef?: string; note?: string }) =>
    request<MemberProgress>('/pathways/progress/records', { method: 'PUT', body: JSON.stringify(data) }),
  deleteRecord: (id: string) => request<void>(`/pathways/progress/records/${id}`, { method: 'DELETE' }),
  review: () => request<ReviewItem[]>('/pathways/progress/review'),
  confirm: (id: string) => request<void>(`/pathways/progress/records/${id}/confirm`, { method: 'POST' }),
  importCsv: (file: File, official: boolean, sourceName: string) => {
    const body = new FormData();
    body.append('file', file);
    body.append('official', String(official));
    body.append('sourceName', sourceName);
    return request<ImportResult>('/pathways/progress/import', { method: 'POST', body });
  },
  imports: () => request<ImportBatch[]>('/pathways/progress/imports'),
};
