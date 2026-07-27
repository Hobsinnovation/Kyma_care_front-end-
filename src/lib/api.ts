import type { ApiEnvelope } from '@/types/api';

const API_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000/api').replace(/\/$/, '');
const TOKEN_KEY = 'kyma_care_token';

export class ApiError extends Error {
  status: number;
  errors: Record<string, string[]> | string[];

  constructor(message: string, status = 500, errors: Record<string, string[]> | string[] = []) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errors = errors;
  }
}

export function getStoredToken(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(TOKEN_KEY);
}

export function storeToken(token: string): void {
  window.localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken(): void {
  if (typeof window !== 'undefined') window.localStorage.removeItem(TOKEN_KEY);
}

function authenticatedHeaders(initial?: HeadersInit): Headers {
  const headers = new Headers(initial);
  headers.set('Accept', 'application/json');
  const token = getStoredToken();
  if (token) headers.set('Authorization', `Bearer ${token}`);
  return headers;
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  authenticated = true,
): Promise<T> {
  const headers = authenticated ? authenticatedHeaders(options.headers) : new Headers(options.headers);
  headers.set('Accept', 'application/json');

  if (options.body && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  let response: Response;

  try {
    response = await fetch(`${API_URL}${path.startsWith('/') ? path : `/${path}`}`, {
      ...options,
      headers,
      cache: 'no-store',
    });
  } catch {
    throw new ApiError('Unable to connect to the Kyma Care API. Confirm that Laravel is running on port 8000.', 0);
  }

  let payload: ApiEnvelope<T> | null = null;
  try {
    payload = (await response.json()) as ApiEnvelope<T>;
  } catch {
    // Non-JSON server errors are handled below.
  }

  if (!response.ok || !payload?.status) {
    if (response.status === 401) {
      clearToken();
      if (typeof window !== 'undefined') window.dispatchEvent(new Event('kyma:unauthorized'));
    }

    throw new ApiError(
      payload?.message || `Request failed with status ${response.status}`,
      response.status,
      payload?.errors || [],
    );
  }

  return payload.data;
}

export async function downloadDocument(documentId: number, fallbackName: string): Promise<void> {
  const response = await fetch(`${API_URL}/documents/${documentId}/download`, {
    headers: authenticatedHeaders(),
    cache: 'no-store',
  });

  if (!response.ok) {
    throw new ApiError('Unable to download the selected document.', response.status);
  }

  const blob = await response.blob();
  const url = window.URL.createObjectURL(blob);
  const anchor = window.document.createElement('a');
  anchor.href = url;
  anchor.download = fallbackName;
  window.document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.URL.revokeObjectURL(url);
}

export async function downloadProtected(path: string, fallbackName: string): Promise<void> {
  const response = await fetch(`${API_URL}${path.startsWith('/') ? path : `/${path}`}`, {
    headers: authenticatedHeaders(),
    cache: 'no-store',
  });
  if (!response.ok) throw new ApiError('Unable to download the selected file.', response.status);
  const blob = await response.blob();
  const url = window.URL.createObjectURL(blob);
  const anchor = window.document.createElement('a');
  anchor.href = url;
  anchor.download = fallbackName;
  window.document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.URL.revokeObjectURL(url);
}
