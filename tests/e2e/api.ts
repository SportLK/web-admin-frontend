import { Page } from '@playwright/test';

export const API = process.env.E2E_API_URL ?? 'http://localhost:3105/api/v1';
const { hostname } = new URL(API);
if (!['localhost', '127.0.0.1'].includes(hostname)) {
  throw new Error(`These tests create and delete data, so they only run against a local API (got ${hostname}).`);
}

const required = (name: string) => {
  const value = process.env[name];
  if (!value) throw new Error(`Set ${name} to the test backend's admin account.`);
  return value;
};
export const ADMIN = { email: required('E2E_ADMIN_EMAIL'), password: required('E2E_ADMIN_PASSWORD') };

export interface Session {
  accessToken: string;
  refreshToken: string;
  user: { id: string };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- responses are asserted field by field
export async function call(method: string, path: string, token?: string, body?: unknown): Promise<{ status: number; body: any }> {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, body: await res.json().catch(() => undefined) };
}

export async function must(method: string, path: string, token?: string, body?: unknown) {
  const res = await call(method, path, token, body);
  if (res.status >= 300) throw new Error(`${method} ${path}: ${res.status} ${JSON.stringify(res.body)}`);
  return res.body;
}

export const unique = (prefix: string) =>
  `${prefix} ${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export async function player(displayName = unique('Player')) {
  const email = `${displayName.replace(/\W+/g, '.').toLowerCase()}@example.com`;
  const session: Session = await must('POST', '/auth/register', undefined, { displayName, email, password: 'Password-123' });
  return { ...session, displayName, email, password: 'Password-123' };
}

/**
 * The backend keeps one refresh token per user, so a second admin login ends
 * the refresh of the first. Access tokens stay valid for the length of a test.
 */
export const adminSession = (): Promise<Session> => must('POST', '/auth/login', undefined, ADMIN);

export async function openAs(page: Page, session: Session, path: string) {
  await page.addInitScript(([access, refresh]) => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    localStorage.setItem('sportlk_admin_access_token', access);
    localStorage.setItem('sportlk_admin_refresh_token', refresh);
  }, [session.accessToken, session.refreshToken]);
  await page.goto(path);
}

const EXPERIENCE = 'Ran community events for several seasons.';

/** Organizers are approved by an admin. */
export async function approvedOrganizer(admin: Session) {
  const user = await player(unique('Organizer'));
  const application = await must('POST', '/role-applications', user.accessToken, {
    requestedRole: 'organizer', organization: 'E2E Sports Club', experience: EXPERIENCE,
  });
  await must('PATCH', `/role-applications/${application.id}/review`, admin.accessToken, { status: 'approved' });
  return user;
}

/** Team managers apply to an organizer, who approves them. */
export async function approvedManager(organizer: Session) {
  const user = await player(unique('Manager'));
  const application = await must('POST', '/role-applications', user.accessToken, {
    requestedRole: 'team_manager', organizerId: String(organizer.user.id), experience: EXPERIENCE,
  });
  await must('PATCH', `/role-applications/${application.id}/team-manager-review`, organizer.accessToken, { status: 'approved' });
  return user;
}
