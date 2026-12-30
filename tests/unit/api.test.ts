import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiRequest, signOut } from '@/lib/api';
import { getAdminAccessToken, getAdminRefreshToken, storeAdminSession } from '@/lib/admin-auth';

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

const fetchMock = vi.fn<typeof fetch>();
const path = (input: unknown) => new URL(String(input)).pathname.replace('/api/v1', '');
const bearer = (init?: RequestInit) => new Headers(init?.headers).get('authorization');

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  storeAdminSession('old-access', 'refresh-1');
});

/** An API whose access token has expired and whose refresh tokens work once. */
function expiredSessionApi() {
  let validRefresh = 'refresh-1';
  fetchMock.mockImplementation(async (input, init) => {
    if (path(input) === '/auth/refresh') {
      const { refreshToken } = JSON.parse(String(init?.body));
      if (refreshToken !== validRefresh) return json(401, { message: 'Invalid refresh token' });
      validRefresh = 'refresh-2';
      return json(200, { accessToken: 'new-access', refreshToken: 'refresh-2' });
    }
    return bearer(init) === 'Bearer new-access' ? json(200, { ok: true }) : json(401, { message: 'Unauthorized' });
  });
}

describe('apiRequest', () => {
  it('sends the token and returns the body', async () => {
    fetchMock.mockResolvedValue(json(200, [1, 2]));
    await expect(apiRequest('/users')).resolves.toEqual([1, 2]);
    expect(bearer(fetchMock.mock.calls[0][1])).toBe('Bearer old-access');
  });

  it('renews an expired session and repeats the request', async () => {
    expiredSessionApi();
    await expect(apiRequest('/users')).resolves.toEqual({ ok: true });
    expect(getAdminAccessToken()).toBe('new-access');
    expect(getAdminRefreshToken()).toBe('refresh-2');
  });

  it('shares one refresh between requests that expire together', async () => {
    expiredSessionApi();
    await Promise.all(['/users', '/reports', '/statistics/overview'].map((p) => apiRequest(p)));
    expect(fetchMock.mock.calls.filter(([input]) => path(input) === '/auth/refresh')).toHaveLength(1);
    expect(getAdminAccessToken()).toBe('new-access');
  });

  it('ends the session when the refresh token is refused', async () => {
    fetchMock.mockImplementation(async () => json(401, { message: 'Unauthorized' }));
    const expired = vi.fn();
    window.addEventListener('sportlk:auth-expired', expired, { once: true });
    await expect(apiRequest('/users')).rejects.toMatchObject({ status: 401 });
    expect(getAdminAccessToken()).toBeUndefined();
    expect(expired).toHaveBeenCalledOnce();
  });

  it.each([
    ['the network drops', async () => Promise.reject(new TypeError('Failed to fetch'))],
    ['the API is down', async () => json(503, { message: 'Database unavailable' })],
  ])('keeps the session when %s during a refresh', async (_, refresh) => {
    fetchMock.mockImplementation(async (input) =>
      path(input) === '/auth/refresh' ? refresh() : json(401, { message: 'Unauthorized' }),
    );
    await expect(apiRequest('/users')).rejects.toThrow();
    expect(getAdminRefreshToken()).toBe('refresh-1');
  });

  it('keeps the session when the account lacks permission', async () => {
    fetchMock.mockResolvedValue(json(403, { message: 'Forbidden resource' }));
    await expect(apiRequest('/users')).rejects.toMatchObject({ status: 403, message: 'Forbidden resource' });
    expect(getAdminAccessToken()).toBe('old-access');
  });

  it('joins validation messages', async () => {
    fetchMock.mockResolvedValue(json(400, { message: ['city is required', 'latitude is invalid'] }));
    await expect(apiRequest('/venues', { method: 'POST', body: '{}' })).rejects.toThrow(
      'city is required, latitude is invalid',
    );
  });

  it('reports an unreachable API without exposing its address', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));
    await expect(apiRequest('/users')).rejects.toThrow(/^Cannot reach the SportLK API/);
  });
});

it('signOut clears the session even when the API is unreachable', async () => {
  fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));
  await signOut();
  expect(getAdminAccessToken()).toBeUndefined();
});
