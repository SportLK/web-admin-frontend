import { describe, expect, it } from 'vitest';
import { assertDeployableEnv, securityHeaders } from '@/lib/deployment-env';
import { DEFAULT_ALERT_PREFERENCES, hasPendingAlerts } from '@/lib/alert-preferences';

const API = 'https://api.example.com/api/v1';

describe('assertDeployableEnv', () => {
  it.each([
    [{}, /NEXT_PUBLIC_API_URL is not set/],
    [{ NEXT_PUBLIC_API_URL: 'api.example.com' }, /not a valid URL/],
    [{ VERCEL: '1', NEXT_PUBLIC_API_URL: 'http://localhost:3000/api/v1' }, /local address/],
    [{ VERCEL: '1', NEXT_PUBLIC_API_URL: 'http://10.255.161.222:3000/api/v1' }, /local address/],
    [{ VERCEL: '1', NEXT_PUBLIC_API_URL: 'http://api.example.com/api/v1' }, /must use https/],
    [{ STATIC_EXPORT: 'true', NEXT_PUBLIC_API_URL: 'http://192.168.1.5:3000/api/v1' }, /local address/],
    [{ VERCEL: '1', NEXT_PUBLIC_API_URL: API, NEXT_PUBLIC_WS_URL: 'ws://api.example.com' }, /NEXT_PUBLIC_WS_URL must use https/],
  ])('refuses %j', (env, message) => {
    expect(() => assertDeployableEnv(env)).toThrow(message);
  });

  it('accepts a public HTTPS API on Vercel and a local API elsewhere', () => {
    expect(() => assertDeployableEnv({ VERCEL: '1', NEXT_PUBLIC_API_URL: API })).not.toThrow();
    expect(() => assertDeployableEnv({ NEXT_PUBLIC_API_URL: 'http://localhost:3000/api/v1' })).not.toThrow();
  });
});

it('only lets pages connect to the API, its WebSocket and the map search', () => {
  const csp = securityHeaders({ NEXT_PUBLIC_API_URL: API }, false)[0].value;
  expect(csp).toContain(
    "connect-src 'self' https://api.example.com wss://api.example.com https://nominatim.openstreetmap.org;",
  );
  expect(csp).toContain("frame-ancestors 'none'");
  expect(csp).not.toContain('unsafe-eval');
});

it('alert preferences decide what lights the bell', () => {
  const waiting = { pendingApplications: 0, openReports: 2, openTournamentReports: 2 };
  expect(hasPendingAlerts(waiting, DEFAULT_ALERT_PREFERENCES)).toBe(true);
  expect(hasPendingAlerts(waiting, { ...DEFAULT_ALERT_PREFERENCES, tournamentAlerts: false })).toBe(false);
});
