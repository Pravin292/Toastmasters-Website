import { ApiResponse } from '../types';

const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1';
const TIMEOUT_MS = 20_000;
const UPLOAD_TIMEOUT_MS = 120_000;

/** Full URL of a path the API returned (for example a photograph), for use in img src. */
export const assetUrl = (path: string | null | undefined) => (path ? `${BASE_URL}${path}` : '');

/** An API failure with the HTTP status, so screens can react to 403, 409, 429 and so on. */
export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

const FALLBACK_MESSAGES: Record<number, string> = {
  400: 'The request was not valid. Please check the details and try again.',
  401: 'Your session has expired. Please sign in again.',
  403: 'You do not have permission to do that.',
  404: 'That item could not be found.',
  409: 'That conflicts with something that already exists.',
  429: 'Too many requests. Please wait a moment and try again.',
};

export async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem('auth_token');

  // A file upload sets its own multipart boundary, so no JSON content type then.
  const isUpload = typeof FormData !== 'undefined' && options.body instanceof FormData;
  const headers: Record<string, string> = {
    ...(isUpload ? {} : { 'Content-Type': 'application/json' }),
    ...(options.headers as Record<string, string>),
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), isUpload ? UPLOAD_TIMEOUT_MS : TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch(`${BASE_URL}${endpoint}`, { ...options, headers, signal: controller.signal });
  } catch (err) {
    const timedOut = err instanceof DOMException && err.name === 'AbortError';
    throw new ApiError(
      timedOut
        ? 'The server took too long to respond. Please try again.'
        : 'Could not reach the server. Check your connection and try again.',
      0,
    );
  } finally {
    clearTimeout(timer);
  }

  // Not every failure has a JSON body (a proxy error page, an empty 502), so never assume one.
  let body: Partial<ApiResponse<T>> | null = null;
  try {
    body = await response.json();
  } catch {
    body = null;
  }

  if (response.status === 401 && token && !endpoint.startsWith('/auth/login')) {
    localStorage.removeItem('auth_token');
    window.dispatchEvent(new Event('auth:unauthorized'));
  }

  if (!response.ok || !body || body.success === false) {
    const first =
      body && body.data && typeof body.data === 'object' ? Object.values(body.data as Record<string, string>)[0] : null;
    const message =
      (typeof first === 'string' && body?.message === 'Validation failed' ? first : null) ||
      body?.message ||
      FALLBACK_MESSAGES[response.status] ||
      `The request failed (status ${response.status}).`;
    throw new ApiError(message, response.status);
  }

  return body.data as T;
}
