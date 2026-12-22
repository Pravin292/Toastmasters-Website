/**
 * The club API, read by the public website. Only the /public endpoints are used: published content, and two forms.
 * In production, VITE_API_BASE_URL points at the API (for example https://api.example.org/api/v1); in development the
 * Vite server forwards /api to it.
 */
export const API_BASE = ((import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '/api/v1').replace(/\/$/, '');

/** Image and photo paths from the API are relative to the API base. */
export const mediaUrl = (path: string | null | undefined) => (path ? `${API_BASE}${path}` : null);

export class ApiError extends Error {
  status: number;
  fields: Record<string, string>;
  constructor(status: number, message: string, fields: Record<string, string> = {}) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

interface Envelope<T> {
  success: boolean;
  data: T;
  message: string;
}

async function request<T>(path: string, init?: RequestInit): Promise<{ data: T; message: string }> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, { ...init, headers: { Accept: 'application/json', ...(init?.body ? { 'Content-Type': 'application/json' } : {}), ...init?.headers } });
  } catch {
    throw new ApiError(0, 'The club website could not be reached. Check your connection and try again.');
  }
  let body: Partial<Envelope<T>> & { errors?: Record<string, string>; data?: unknown } = {};
  let parsed = false;
  try {
    body = await res.json();
    parsed = !!body && typeof body === 'object';
  } catch {
    /* empty or non-JSON body */
  }
  // A success status without the API's JSON (for example a host answering with an HTML page while the API is not
  // reachable) is a failure: the sections then show their own fallback instead of reading missing data.
  if (res.ok && !parsed) {
    throw new ApiError(503, 'The club website could not be reached. Please try again in a moment.');
  }
  if (!res.ok || body.success === false) {
    const fields = (body.data && typeof body.data === 'object' ? (body.data as Record<string, string>) : body.errors) ?? {};
    const message =
      res.status === 429
        ? 'Too many attempts from this connection. Please wait a minute and try again.'
        : res.status === 404
          ? 'This page could not be found.'
          : body.message || 'Something went wrong on our side. Please try again in a moment.';
    throw new ApiError(res.status, message, fields);
  }
  return { data: body.data as T, message: body.message ?? '' };
}

export const api = {
  get: <T,>(path: string, signal?: AbortSignal) => request<T>(path, { signal }).then((r) => r.data),
  post: <T,>(path: string, payload: unknown) => request<T>(path, { method: 'POST', body: JSON.stringify(payload) }),
};

// ── Types returned by /api/v1/public ─────────────────────────────────────
export interface Page<T> { items: T[]; page: number; size: number; total: number; last: boolean }
export interface PublicPhoto { id: string; url: string; caption: string | null }
export interface LatestPhoto extends PublicPhoto { albumSlug: string; albumTitle: string }
export interface PublicMeeting {
  slug: string; number: number | null; title: string; theme: string | null; type: 'REGULAR' | 'SPECIAL'; upcoming: boolean;
  startsAt: string; endsAt: string | null; venue: string | null; description: string | null; coverUrl: string | null; albumSlug: string | null;
}
export interface PublicMeetingDetail { meeting: PublicMeeting; highlights: string | null; announcements: string | null; specialGuests: string | null; photos: PublicPhoto[] }
export type AlbumCategory = 'MEETING' | 'SPECIAL_EVENT' | 'LEADERSHIP' | 'CLUB_ACTIVITY';
export interface PublicAlbum { slug: string; title: string; date: string; category: AlbumCategory; description: string | null; coverUrl: string | null; photoCount: number; meetingSlug: string | null }
export interface PublicAlbumDetail { album: PublicAlbum; photos: PublicPhoto[] }
export interface PublicTerm { label: string; startsOn: string | null; endsOn: string | null }
export interface CouncilMember { id: string; position: string; positionTitle: string; fullName: string; bio: string | null; message: string | null; linkedinUrl: string | null; photoUrl: string | null }
export interface PublicCouncil { term: PublicTerm; members: CouncilMember[]; presidentMessage: string | null }
export interface PastCouncil { term: PublicTerm; members: CouncilMember[] }
export interface PublicStats { activeMembers: number; meetingsHeld: number; albums: number }

export const ALBUM_CATEGORIES: { id: AlbumCategory; label: string; blurb: string }[] = [
  { id: 'MEETING', label: 'Meeting albums', blurb: 'Photographs from regular club meetings.' },
  { id: 'SPECIAL_EVENT', label: 'Special events', blurb: 'Contests, celebrations, workshops and special programmes.' },
  { id: 'LEADERSHIP', label: 'Leadership and achievements', blurb: 'Installation ceremonies, leadership transitions and recognitions.' },
  { id: 'CLUB_ACTIVITY', label: 'Club activities', blurb: 'Joint meetings, community activities and other experiences.' },
];
export const categoryLabel = (c: AlbumCategory) => ALBUM_CATEGORIES.find((x) => x.id === c)?.label ?? 'Album';
