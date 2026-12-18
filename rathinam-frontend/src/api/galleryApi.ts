import { request } from './client';
import { ArchiveMeeting, ArchiveMeetingDetail, ArchiveMeetingPage, GalleryFilters, GalleryImage, ImagePage } from '../types';

export interface ImageQuery {
  meetingId?: string;
  event?: string;
  from?: string;
  to?: string;
  page?: number;
  size?: number;
}

export interface MeetingInput {
  title: string;
  meetingDate: string;
  meetingNumber?: number | null;
  theme?: string;
  description?: string;
}

const qs = (params: Record<string, string | number | undefined>) => {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => v !== undefined && v !== '' && q.set(k, String(v)));
  const s = q.toString();
  return s ? `?${s}` : '';
};

export const galleryApi = {
  images: (query: ImageQuery = {}) => request<ImagePage>(`/gallery/images${qs({ ...query })}`),
  filters: () => request<GalleryFilters>('/gallery/filters'),

  upload: (files: File[], fields: { meetingId?: string; eventName?: string; caption?: string; description?: string; takenOn?: string }) => {
    const body = new FormData();
    files.forEach((f) => body.append('files', f));
    Object.entries(fields).forEach(([k, v]) => v && body.append(k, v));
    return request<GalleryImage[]>('/gallery/images', { method: 'POST', body });
  },
  updateImage: (id: string, data: { eventName?: string; caption?: string; description?: string; takenOn?: string; meetingId?: string | null }) =>
    request<GalleryImage>(`/gallery/images/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  deleteImage: (id: string) => request<void>(`/gallery/images/${id}`, { method: 'DELETE' }),

  meetings: (page = 0, size = 12) => request<ArchiveMeetingPage>(`/archive/meetings${qs({ page, size })}`),
  meeting: (id: string) => request<ArchiveMeetingDetail>(`/archive/meetings/${id}`),
  createMeeting: (data: MeetingInput) => request<ArchiveMeeting>('/archive/meetings', { method: 'POST', body: JSON.stringify(data) }),
  updateMeeting: (id: string, data: MeetingInput) => request<ArchiveMeeting>(`/archive/meetings/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteMeeting: (id: string) => request<void>(`/archive/meetings/${id}`, { method: 'DELETE' }),
  uploadCover: (id: string, file: File) => {
    const body = new FormData();
    body.append('file', file);
    return request<ArchiveMeeting>(`/archive/meetings/${id}/cover`, { method: 'POST', body });
  },
  chooseCover: (id: string, imageId: string) => request<ArchiveMeeting>(`/archive/meetings/${id}/cover/${imageId}`, { method: 'PUT' }),
};
