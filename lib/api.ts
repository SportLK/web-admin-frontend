import {
  clearAdminSession,
  getAdminAccessToken,
  getAdminRefreshToken,
  storeAdminSession,
} from './admin-auth';
import { API_URL } from './config';

export { API_URL };

export class ApiError extends Error {
  constructor(
    message: string,
    /** 0 when the request never reached the API. */
    readonly status: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

const unreachable = () =>
  new ApiError('Cannot reach the SportLK API. Check your connection and try again.', 0);

async function send(path: string, options: RequestInit, accessToken?: string): Promise<Response> {
  try {
    return await fetch(`${API_URL}${path}`, {
      ...options,
      headers: {
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        Accept: 'application/json',
        ...options.headers,
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      },
    });
  } catch {
    throw unreachable();
  }
}

/** Runs one refresh at a time, across tabs where the browser supports it. */
function exclusively<T>(task: () => Promise<T>): Promise<T> {
  if (typeof navigator !== 'undefined' && navigator.locks) {
    return navigator.locks.request('sportlk-admin-refresh', task) as Promise<T>;
  }
  return task();
}

let refreshing: Promise<string | undefined> | null = null;

/**
 * Returns a new access token, or undefined when the session is over.
 * Refresh tokens work once, so every request that fails at the same moment has
 * to share one refresh. A server or network failure throws and keeps the session.
 */
function refreshAccessToken(rejectedToken?: string): Promise<string | undefined> {
  refreshing ??= exclusively(async () => {
    const current = getAdminAccessToken();
    if (current && current !== rejectedToken) return current;

    const refreshToken = getAdminRefreshToken();
    if (!refreshToken) return undefined;

    const response = await send('/auth/refresh', {
      method: 'POST',
      body: JSON.stringify({ refreshToken }),
    });
    if (response.ok) {
      const session = (await response.json()) as { accessToken: string; refreshToken: string };
      storeAdminSession(session.accessToken, session.refreshToken);
      return session.accessToken;
    }
    if (response.status === 401 || response.status === 403) return undefined;
    throw new ApiError('The SportLK API is temporarily unavailable. Try again shortly.', response.status);
  }).finally(() => {
    refreshing = null;
  });
  return refreshing;
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  token = getAdminAccessToken(),
): Promise<T> {
  let response = await send(path, options, token);

  if (response.status === 401 && !path.startsWith('/auth/')) {
    const renewed = await refreshAccessToken(token);
    if (renewed) response = await send(path, options, renewed);
    if (response.status === 401) clearAdminSession();
  }

  const payload = await response.json().catch(() => undefined);
  if (!response.ok) {
    const message = payload?.message;
    throw new ApiError(
      Array.isArray(message) ? message.join(', ') : message || `API request failed (${response.status})`,
      response.status,
    );
  }
  return payload as T;
}

export const adminRequest = <T>(path: string, token: string, options: RequestInit = {}) =>
  apiRequest<T>(path, options, token);

/** Ends the session on the server, then here even if the server cannot be reached. */
export async function signOut(): Promise<void> {
  try {
    await apiRequest('/auth/logout', { method: 'POST' });
  } catch {
    // The local session is cleared either way.
  }
  clearAdminSession();
}

export function errorMessage(cause: unknown, fallback: string): string {
  return cause instanceof Error && cause.message ? cause.message : fallback;
}
