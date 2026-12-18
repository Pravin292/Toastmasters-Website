import { request } from './client';
import { PathwayCatalog, PathwayEnrollment } from '../types';

export const pathwayApi = {
  catalog: () => request<PathwayCatalog>('/pathways', { method: 'GET' }),

  /** Which pathway and level every member is on. */
  enrollments: () => request<PathwayEnrollment[]>('/pathways/enrollments', { method: 'GET' }),

  mine: (memberId: string) => request<PathwayEnrollment | null>(`/members/${memberId}/pathway`, { method: 'GET' }),

  choose: (memberId: string, pathwayCode: string) =>
    request<PathwayEnrollment>(`/members/${memberId}/pathway`, { method: 'PUT', body: JSON.stringify({ pathwayCode }) }),

  advance: (memberId: string) => request<PathwayEnrollment>(`/members/${memberId}/pathway/advance`, { method: 'POST' }),

  leave: (memberId: string) => request<void>(`/members/${memberId}/pathway`, { method: 'DELETE' }),
};
