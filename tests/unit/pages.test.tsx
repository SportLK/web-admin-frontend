import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const router = vi.hoisted(() => ({ replace: vi.fn(), push: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => router, usePathname: () => '/' }));

const sockets = vi.hoisted(() => {
  const handlers = new Map<string, Set<(payload: unknown) => void>>();
  const on = (event: string, cb: (payload: unknown) => void) => {
    if (!handlers.has(event)) handlers.set(event, new Set());
    handlers.get(event)!.add(cb);
  };
  const off = (event: string, cb: (payload: unknown) => void) => handlers.get(event)?.delete(cb);
  return { handlers, on, off, emit: (e: string, p: unknown) => handlers.get(e)?.forEach((cb) => cb(p)) };
});
vi.mock('socket.io-client', () => ({ io: () => ({ on: sockets.on, off: sockets.off, io: sockets }) }));
vi.mock('@/app/venues/components/VenueMapPicker', () => ({ VenueMapPicker: () => null }));

import AdminLoginPage from '@/app/login/page';
import MatchesPage from '@/app/matches/page';
import ReportsPage from '@/app/reports/page';
import UsersPage from '@/app/users/page';
import VenuesPage from '@/app/venues/page';
import { SuspendTeamModal } from '@/components/SuspendTeamModal';
import { getAdminAccessToken, storeAdminSession } from '@/lib/admin-auth';
import type { Team } from '@/types/team';

type Reply = [status: number, body: unknown];
let routes: Record<string, Reply | ((init?: RequestInit) => Reply)>;
const ME: Reply = [200, { id: '1', fullName: 'Ada Admin', roles: ['player', 'admin'] }];

beforeEach(() => {
  router.replace.mockReset();
  sockets.handlers.clear();
  storeAdminSession('access', 'refresh');
  routes = { 'GET /users/me': ME, 'GET /statistics/overview': [200, {}] };
  vi.stubGlobal('fetch', async (input: string, init?: RequestInit) => {
    const url = new URL(input);
    const route = routes[`${init?.method ?? 'GET'} ${url.pathname.replace('/api/v1', '')}`];
    if (!route) return new Response('{"message":"Not mocked"}', { status: 404 });
    const [status, body] = typeof route === 'function' ? route(init) : route;
    return new Response(JSON.stringify(body), { status });
  });
});

describe('login', () => {
  const signIn = async (roles: string[]) => {
    window.localStorage.clear();
    routes['POST /auth/login'] = [200, { accessToken: 'a', refreshToken: 'r', user: { roles } }];
    render(<AdminLoginPage />);
    await userEvent.type(screen.getByLabelText('Email'), 'ada@example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'password-1');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
  };

  it('lets an admin in', async () => {
    await signIn(['player', 'admin']);
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/'));
    expect(getAdminAccessToken()).toBe('a');
  });

  it('refuses an account without the admin role and stores nothing', async () => {
    await signIn(['player', 'organizer']);
    expect(await screen.findByRole('alert')).toHaveTextContent('does not have admin access');
    expect(getAdminAccessToken()).toBeUndefined();
  });
});

describe('protected pages', () => {
  it('sends a visitor without a session to the login page', async () => {
    window.localStorage.clear();
    render(<UsersPage />);
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/login'));
    expect(screen.queryByText('User management')).not.toBeInTheDocument();
  });

  it('signs out a session that belongs to a non-admin', async () => {
    routes['GET /users/me'] = [200, { id: '2', fullName: 'Pat', roles: ['player'] }];
    routes['GET /users'] = [403, { message: 'Forbidden resource' }];
    render(<UsersPage />);
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/login'));
    expect(getAdminAccessToken()).toBeUndefined();
  });

  it('shows an outage as an error and recovers with Retry', async () => {
    routes['GET /users'] = [503, { message: 'The database is unavailable.' }];
    render(<UsersPage />);
    expect(await screen.findByRole('alert')).toHaveTextContent('The database is unavailable.');
    expect(screen.getByText('Accounts could not be loaded.')).toBeInTheDocument();

    routes['GET /users'] = [200, [{ id: '9', fullName: 'Nimal Perera', email: 'n@example.com', baseRole: 'PLAYER', roles: ['player'], status: 'active', createdAt: '2026-01-02' }]];
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('Nimal Perera')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});

it('keeps an admin signed in and shows their name', async () => {
  routes['GET /users'] = [200, []];
  render(<UsersPage />);
  expect((await screen.findAllByText('Ada Admin')).length).toBeGreaterThan(0);
  expect(getAdminAccessToken()).toBe('access');
});

it('reports page says which reports are missing', async () => {
  routes['GET /reports'] = [200, []];
  routes['GET /admin/teams/reports'] = [500, { message: 'boom' }];
  routes['GET /admin/tournaments/reports'] = [200, []];
  render(<ReportsPage />);
  expect(await screen.findByRole('alert')).toHaveTextContent('Reports about team items could not be loaded');
});

it('venue form keeps its input when the API refuses it', async () => {
  routes['GET /venues'] = [200, []];
  routes['POST /venues'] = [400, { message: ['contactPhone is too long'] }];
  render(<VenuesPage />);
  await userEvent.click(await screen.findByRole('button', { name: 'Add venue' }));
  const name = screen.getByPlaceholderText('e.g. Colombo Racecourse Grounds');
  await userEvent.type(name, 'Test Ground');
  await userEvent.type(screen.getByPlaceholderText('e.g. Reid Avenue, Colombo 07'), '1 Main St');
  await userEvent.click(screen.getByRole('button', { name: 'Create Ground' }));
  expect(await screen.findByText('contactPhone is too long')).toBeInTheDocument();
  expect(name).toHaveValue('Test Ground');
});

describe('matches', () => {
  const match = {
    id: '5', sportType: 'FUTSAL', matchStatus: 'LIVE', scheduledStartTime: '2026-12-01T10:00:00Z',
    homeTeam: { id: '1', teamName: 'Lions' }, awayTeam: { id: '2', teamName: 'Tigers' },
    score: { homeTeamScoreDisplay: '0', awayTeamScoreDisplay: '0' },
  };

  it('applies live scores once each and stops listening when closed', async () => {
    routes['GET /matches'] = [200, [match, { ...match, id: '6', matchStatus: 'POSTPONED' }]];
    const { unmount } = render(<MatchesPage />);
    const card = (await screen.findByText('0 : 0')).closest('.rounded-xl') as HTMLElement;
    expect(screen.getByText('Postponed', { selector: 'span' })).toBeInTheDocument();
    expect(sockets.handlers.get('scoreUpdated')?.size).toBe(1);

    act(() => sockets.emit('scoreUpdated', { matchId: '5', score: { homeTeamScoreDisplay: '2' } }));
    expect(within(card).getByText('2 : 0')).toBeInTheDocument();
    act(() => sockets.emit('matchStatusChanged', { matchId: '5', match: { matchStatus: 'COMPLETED' } }));
    expect(within(card).getByText('Completed')).toBeInTheDocument();

    routes['GET /matches'] = [200, [{ ...match, score: { homeTeamScoreDisplay: '7', awayTeamScoreDisplay: '1' } }]];
    act(() => sockets.emit('reconnect', 1));
    expect(await screen.findByText('7 : 1')).toBeInTheDocument();

    unmount();
    expect(sockets.handlers.get('scoreUpdated')?.size).toBe(0);
  });
});

it('suspension dialog waits for the API and shows a refusal', async () => {
  const onClose = vi.fn();
  const confirm = vi.fn().mockRejectedValueOnce(new Error('Team is already suspended')).mockResolvedValueOnce(undefined);
  render(<SuspendTeamModal team={{ id: '3', name: 'Lions' } as Team} onClose={onClose} onConfirmSuspension={confirm} />);
  await userEvent.click(screen.getByRole('button', { name: 'Confirm Suspension' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Team is already suspended');
  expect(onClose).not.toHaveBeenCalled();
  await userEvent.click(screen.getByRole('button', { name: 'Confirm Suspension' }));
  await waitFor(() => expect(onClose).toHaveBeenCalledOnce());
});
