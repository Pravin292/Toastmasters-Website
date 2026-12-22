import { request, ApiError } from './client';

/** Managing the public website (officers only). Mirrors rathinam-backend modules/site. */

export type EnquiryStatus = 'PENDING' | 'CONTACTED' | 'RESOLVED';
export type CouncilPosition = 'PRESIDENT' | 'VP_EDUCATION' | 'VP_MEMBERSHIP' | 'VP_PUBLIC_RELATIONS' | 'SECRETARY' | 'TREASURER' | 'SERGEANT_AT_ARMS';
export type AlbumCategory = 'MEETING' | 'SPECIAL_EVENT' | 'LEADERSHIP' | 'CLUB_ACTIVITY';

export const POSITIONS: { id: CouncilPosition; title: string }[] = [
  { id: 'PRESIDENT', title: 'President' },
  { id: 'VP_EDUCATION', title: 'Vice President Education' },
  { id: 'VP_MEMBERSHIP', title: 'Vice President Membership' },
  { id: 'VP_PUBLIC_RELATIONS', title: 'Vice President Public Relations' },
  { id: 'SECRETARY', title: 'Secretary' },
  { id: 'TREASURER', title: 'Treasurer' },
  { id: 'SERGEANT_AT_ARMS', title: 'Sergeant at Arms' },
];

export const CATEGORIES: { id: AlbumCategory; label: string }[] = [
  { id: 'MEETING', label: 'Meeting album' },
  { id: 'SPECIAL_EVENT', label: 'Special event' },
  { id: 'LEADERSHIP', label: 'Leadership and achievements' },
  { id: 'CLUB_ACTIVITY', label: 'Club activity' },
];

export interface Page<T> { items: T[]; page: number; size: number; total: number; last: boolean }

export interface SiteOverview {
  publishedMeetings: number; upcomingMeetings: number; albums: number; publishedAlbums: number; photos: number;
  currentTerm: string | null; councilPublished: number; guestPending: number; guestTotal: number;
  contactPending: number; contactTotal: number; settingsAwaitingVerification: number;
}

export interface SiteSetting {
  key: string; label: string; group: string; kind: 'TEXT' | 'LONG_TEXT' | 'EMAIL' | 'PHONE' | 'URL' | 'DATE' | 'BOOLEAN' | 'FAQ';
  help: string; value: string | null; verified: boolean; updatedAt: string | null; updatedBy: string | null;
}

export interface CouncilMemberView {
  id: string; termId: string; position: CouncilPosition; positionTitle: string; fullName: string; bio: string | null;
  message: string | null; linkedinUrl: string | null; photoUrl: string | null; published: boolean; sortOrder: number;
}
export interface TermView {
  id: string; label: string; startsOn: string | null; endsOn: string | null; current: boolean;
  presidentMessage: string | null; presidentMessagePublished: boolean; members: CouncilMemberView[];
}
export interface TermInput { label: string; startsOn: string | null; endsOn: string | null; current: boolean; presidentMessage: string | null; presidentMessagePublished: boolean }
export interface CouncilMemberInput { termId: string; position: CouncilPosition; fullName: string; bio: string | null; message: string | null; linkedinUrl: string | null; published: boolean; sortOrder: number }

export interface MeetingPublication {
  id: string; number: number | null; startsAt: string; theme: string | null; type: string; status: string; venue: string | null;
  published: boolean; slug: string | null; highlights: string | null; announcements: string | null; specialGuests: string | null;
  albumId: string | null; albumTitle: string | null;
}
export interface AlbumPublication {
  id: string; title: string; date: string; category: AlbumCategory; published: boolean; slug: string | null;
  meetingId: string | null; meetingNumber: number | null; photoCount: number; coverUrl: string | null;
}

/** Whether the club's notification email for a submission went out (see the backend's EnquiryEmails). */
export type EmailDeliveryStatus = 'PENDING' | 'SENT' | 'FAILED' | 'SKIPPED';
export interface EmailDelivery { status: EmailDeliveryStatus; attempts: number; lastError: string | null; sentAt: string | null; nextAttemptAt: string | null }
export interface EmailSettings { configured: boolean; recipient: string | null }

export interface GuestRegistration {
  id: string; fullName: string; email: string; phone: string; department: string; yearOfStudy: string; preferredDate: string | null;
  interest: string | null; status: EnquiryStatus; internalNotes: string | null; createdAt: string; delivery: EmailDelivery;
}
export interface ContactEnquiry {
  id: string; fullName: string; email: string; subject: string; message: string; status: EnquiryStatus; internalNotes: string | null; createdAt: string;
  delivery: EmailDelivery;
}
export interface EnquiryQuery { q?: string; status?: EnquiryStatus | ''; from?: string; to?: string; page?: number; size?: number }

const qs = (params: Record<string, string | number | undefined>) => {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => v !== undefined && v !== '' && q.set(k, String(v)));
  const s = q.toString();
  return s ? `?${s}` : '';
};

const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1';

/** Downloads a protected file (CSV export) with the signed-in officer's token. */
async function download(path: string, filename: string) {
  const token = localStorage.getItem('auth_token');
  const res = await fetch(`${BASE_URL}${path}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
  if (!res.ok) throw new ApiError(res.status === 403 ? 'You do not have permission to do that.' : 'The export could not be created.', res.status);
  const url = URL.createObjectURL(await res.blob());
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** A protected image (a council photograph before it is published), as an object URL. */
export async function protectedImage(path: string): Promise<string> {
  const token = localStorage.getItem('auth_token');
  const res = await fetch(`${BASE_URL}${path}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
  if (!res.ok) throw new ApiError('The photograph could not be loaded.', res.status);
  return URL.createObjectURL(await res.blob());
}

export const siteApi = {
  overview: () => request<SiteOverview>('/site/admin/overview'),

  settings: () => request<SiteSetting[]>('/site/admin/settings'),
  saveSetting: (key: string, value: string | null, verified: boolean) =>
    request<SiteSetting>(`/site/admin/settings/${encodeURIComponent(key)}`, { method: 'PUT', body: JSON.stringify({ value, verified }) }),

  terms: () => request<TermView[]>('/site/admin/terms'),
  createTerm: (t: TermInput) => request<TermView>('/site/admin/terms', { method: 'POST', body: JSON.stringify(t) }),
  updateTerm: (id: string, t: TermInput) => request<TermView>(`/site/admin/terms/${id}`, { method: 'PUT', body: JSON.stringify(t) }),
  deleteTerm: (id: string) => request<void>(`/site/admin/terms/${id}`, { method: 'DELETE' }),
  createMember: (m: CouncilMemberInput) => request<CouncilMemberView>('/site/admin/council/members', { method: 'POST', body: JSON.stringify(m) }),
  updateMember: (id: string, m: CouncilMemberInput) => request<CouncilMemberView>(`/site/admin/council/members/${id}`, { method: 'PUT', body: JSON.stringify(m) }),
  deleteMember: (id: string) => request<void>(`/site/admin/council/members/${id}`, { method: 'DELETE' }),
  uploadMemberPhoto: (id: string, file: File) => {
    const body = new FormData();
    body.append('file', file);
    return request<CouncilMemberView>(`/site/admin/council/members/${id}/photo`, { method: 'POST', body });
  },
  removeMemberPhoto: (id: string) => request<CouncilMemberView>(`/site/admin/council/members/${id}/photo`, { method: 'DELETE' }),

  meetings: (page = 0, size = 50) => request<Page<MeetingPublication>>(`/site/admin/meetings${qs({ page, size })}`),
  publishMeeting: (id: string, data: { published: boolean; highlights: string | null; announcements: string | null; specialGuests: string | null }) =>
    request<void>(`/site/admin/meetings/${id}/publication`, { method: 'PUT', body: JSON.stringify(data) }),

  albums: () => request<AlbumPublication[]>('/site/admin/albums'),
  publishAlbum: (id: string, data: { published: boolean; category: AlbumCategory; meetingId: string | null }) =>
    request<void>(`/site/admin/albums/${id}/publication`, { method: 'PUT', body: JSON.stringify(data) }),
  albumImages: (id: string) => request<{ id: string; url: string; caption: string | null }[]>(`/site/admin/albums/${id}/images`),
  orderImages: (id: string, imageIds: string[]) => request<void>(`/site/admin/albums/${id}/order`, { method: 'PUT', body: JSON.stringify({ imageIds }) }),

  guests: (q: EnquiryQuery) => request<Page<GuestRegistration>>(`/site/admin/guest-registrations${qs({ ...q })}`),
  updateGuest: (id: string, status: EnquiryStatus, internalNotes: string | null) =>
    request<GuestRegistration>(`/site/admin/guest-registrations/${id}`, { method: 'PATCH', body: JSON.stringify({ status, internalNotes }) }),
  exportGuests: (q: EnquiryQuery) => download(`/site/admin/guest-registrations/export${qs({ q: q.q, status: q.status, from: q.from, to: q.to })}`, 'guest-registrations.csv'),

  contacts: (q: EnquiryQuery) => request<Page<ContactEnquiry>>(`/site/admin/contact-enquiries${qs({ ...q })}`),
  updateContact: (id: string, status: EnquiryStatus, internalNotes: string | null) =>
    request<ContactEnquiry>(`/site/admin/contact-enquiries/${id}`, { method: 'PATCH', body: JSON.stringify({ status, internalNotes }) }),
  resendGuestEmail: (id: string) => request<GuestRegistration>(`/site/admin/guest-registrations/${id}/resend-email`, { method: 'POST' }),
  resendContactEmail: (id: string) => request<ContactEnquiry>(`/site/admin/contact-enquiries/${id}/resend-email`, { method: 'POST' }),
  emailSettings: () => request<EmailSettings>('/site/admin/email-settings'),
  exportContacts: (q: EnquiryQuery) => download(`/site/admin/contact-enquiries/export${qs({ q: q.q, status: q.status, from: q.from, to: q.to })}`, 'contact-enquiries.csv'),
};

