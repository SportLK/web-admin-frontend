import { expect, test } from '@playwright/test';
import { adminSession, approvedManager, approvedOrganizer, call, must, openAs, player, Session, unique } from './api';

let admin: Session;
test.beforeAll(async () => {
  admin = await adminSession();
});

test('admin endpoints refuse players and anonymous callers', async () => {
  const { accessToken } = await player();
  for (const path of ['/users', '/reports', '/admin/teams', '/admin/tournaments', '/role-applications', '/notifications/admin/all']) {
    expect((await call('GET', path, accessToken)).status, `player ${path}`).toBe(403);
    expect((await call('GET', path)).status, `anonymous ${path}`).toBe(401);
  }
});

test('an organizer applies on the public page and the admin approves', async ({ page, browser }) => {
  const name = unique('Applicant');
  const email = `${name.replace(/\W+/g, '.').toLowerCase()}@example.com`;
  const visitor = await browser.newPage();
  await visitor.goto('/organizers/register');
  await visitor.getByLabel('Full name').fill(name);
  await visitor.getByLabel('Email').fill(email);
  await visitor.getByLabel('Password').fill('Password-123');
  await visitor.getByLabel('Organization').fill('Colombo Futsal League');
  await visitor.getByLabel('Organizing experience').fill('Five seasons of running a local futsal league.');
  await visitor.getByRole('button', { name: 'Create account and apply' }).click();
  await expect(visitor.getByRole('heading', { name: 'Application submitted' })).toBeVisible();
  await visitor.close();

  const before = await must('POST', '/auth/login', undefined, { email, password: 'Password-123' });
  expect(before.user.roles).toEqual(['player']);

  await openAs(page, admin, '/organizers');
  await page.getByPlaceholder('Search applicants...').fill(name);
  await page.getByRole('row', { name: new RegExp(name) }).getByRole('button', { name: 'Review' }).click();
  await expect(page.getByText('Five seasons of running a local futsal league.')).toBeVisible();
  await page.getByRole('button', { name: 'Approve access' }).click();
  await expect(page.getByRole('row', { name: new RegExp(name) })).toContainText('Approved');

  const after = await must('POST', '/auth/login', undefined, { email, password: 'Password-123' });
  expect(after.user.roles).toContain('organizer');
});

test('venues can be added, edited, deactivated and reactivated', async ({ page }) => {
  const name = unique('Ground');
  await openAs(page, admin, '/venues');
  await page.getByRole('button', { name: 'Add venue' }).click();
  await page.getByPlaceholder('e.g. Colombo Racecourse Grounds').fill(name);
  await page.getByPlaceholder('e.g. Reid Avenue, Colombo 07').fill('12 Test Road');
  await page.getByRole('button', { name: 'Create Ground' }).click();
  const row = page.getByRole('row', { name: new RegExp(name) });
  await expect(row).toContainText('LKR 3,500');

  await row.getByRole('button', { name: 'Edit' }).click();
  await page.getByPlaceholder('3500').fill('4200');
  await page.getByRole('button', { name: 'FUTSAL' }).click();
  await page.getByRole('button', { name: 'Save Changes' }).click();
  await expect(row).toContainText('LKR 4,200');
  await expect(row).toContainText('Cricket, Futsal');

  await row.getByRole('button', { name: `Deactivate ${name}` }).click();
  await page.getByRole('button', { name: 'Deactivate Ground', exact: true }).click();
  await expect(row).toContainText('Inactive');
  const listed = async () => (await must('GET', '/venues')).some((v: { venueName: string }) => v.venueName === name);
  expect(await listed()).toBe(false);
  await row.getByRole('button', { name: 'Inactive' }).click();
  await expect(row.getByRole('button', { name: 'Active', exact: true })).toBeVisible();
  expect(await listed()).toBe(true);
});

test('a manager\'s team is listed at once, and the admin can suspend, reactivate and delete it', async ({ page }) => {
  const organizer = await approvedOrganizer(admin);
  const manager = await approvedManager(organizer);
  const team = unique('Lions');
  const { id } = await must('POST', '/teams', manager.accessToken, { managerId: manager.user.id, teamName: team, sportType: 'FUTSAL' });
  expect((await call('POST', '/admin/teams', admin.accessToken, { managerId: manager.user.id, teamName: unique('Mine'), sportType: 'FUTSAL' })).status).toBe(404);

  await openAs(page, admin, '/teams');
  await expect(page.getByRole('button', { name: /add team|create team/i })).toHaveCount(0);
  await page.getByPlaceholder('Search teams or managers..').fill(team);
  const row = page.getByRole('row', { name: new RegExp(team) });
  await expect(row).toContainText(manager.displayName);

  await row.getByRole('button', { name: 'View' }).click();
  await page.getByRole('button', { name: 'Suspend Team' }).click();
  await page.getByRole('button', { name: 'Confirm Suspension' }).click();
  await expect(row).toContainText('Suspended');
  await row.getByRole('button', { name: 'View' }).click();
  await page.getByRole('button', { name: 'Reactivate Team' }).first().click();
  await expect(page.getByRole('button', { name: 'Suspend Team' })).toBeVisible();
  await page.getByRole('button', { name: 'Close Details' }).click();
  await expect(row).toContainText('Active');

  await row.getByRole('button', { name: 'View' }).click();
  await page.getByRole('button', { name: 'Delete Team' }).click();
  await page.getByRole('button', { name: 'Confirm Delete' }).click();
  await expect(row).toHaveCount(0);
  expect((await call('GET', `/teams/${id}`)).status).toBe(404);
});

test('scores entered by the organizer appear live, and suspension stops the event', async ({ page }) => {
  const organizer = await approvedOrganizer(admin);
  const manager = await approvedManager(organizer);
  const cup = unique('Cup');
  const { id } = await must('POST', '/tournaments', organizer.accessToken, {
    tournamentName: cup, sportType: 'FUTSAL', tournamentFormat: 'KNOCKOUT_SINGLE',
    minParticipatingTeams: 2, maxParticipatingTeams: 8, startDate: '2030-01-10', endDate: '2030-01-20',
  });
  for (let i = 0; i < 4; i += 1) {
    const team = await must('POST', '/teams', manager.accessToken, {
      managerId: manager.user.id, teamName: unique('Side'), sportType: 'FUTSAL',
    });
    await must('POST', `/tournaments/${id}/register`, manager.accessToken, { teamId: team.id });
  }
  await must('POST', `/tournaments/${id}/generate-bracket`, organizer.accessToken, {});
  const [match] = await must('GET', `/tournaments/${id}/schedules`);

  await openAs(page, admin, '/matches');
  await page.getByPlaceholder('Search matches...').fill(match.homeTeam.teamName);
  const card = page.locator('main .rounded-xl', { has: page.getByRole('heading', { name: new RegExp(match.homeTeam.teamName) }) });
  await expect(card).toContainText('Scheduled');

  const score = { homeTeamScoreDisplay: '3', awayTeamScoreDisplay: '1' };
  await must('PATCH', `/matches/${match.id}/status`, organizer.accessToken, { matchStatus: 'LIVE' });
  await expect(card).toContainText('Live');
  await must('PUT', `/matches/${match.id}/score`, organizer.accessToken, score);
  await expect(card).toContainText('3 : 1');
  await must('PATCH', `/matches/${match.id}/status`, organizer.accessToken, {
    matchStatus: 'COMPLETED', winnerTeamId: match.homeTeam.id,
  });
  await expect(card).toContainText('Completed');

  await page.goto('/tournaments');
  await page.getByPlaceholder('Search tournaments...').fill(cup);
  const row = page.getByRole('row', { name: new RegExp(cup) });
  await expect(row).toContainText('4 / 8 teams');
  await row.getByRole('button', { name: 'Manage' }).click();
  await page.getByRole('button', { name: 'Suspend event' }).click();
  await page.getByRole('button', { name: 'Confirm suspend' }).click();
  await expect(row).toContainText('Suspended');
  expect((await must('GET', `/tournaments/${id}`)).tournamentStatus).toBe('CANCELLED');
});

test('community posts, reports and account status are moderated', async ({ page }) => {
  const author = await player(unique('Author'));
  const headline = unique('Headline');
  const post = await must('POST', '/community/posts', author.accessToken, { headline, body: 'Post body for moderation.' });
  const reason = unique('Spam reason');
  await must('POST', '/reports', author.accessToken, { targetType: 'post', targetId: String(post.id), reason });

  await openAs(page, admin, '/community');
  const card = page.locator('.rounded-xl.border.p-4', { hasText: headline });
  await card.getByRole('button', { name: 'Moderation options' }).click();
  await page.getByRole('button', { name: 'Hide post' }).click();
  await expect(card).toContainText('Hidden');
  const feed = await must('GET', '/community/posts', (await player()).accessToken);
  expect(feed.some((p: { id: string }) => p.id === post.id)).toBe(false);

  await page.goto('/reports');
  const row = page.getByRole('row', { name: new RegExp(reason, 'i') });
  await row.getByRole('button', { name: 'Review' }).click();
  await page.getByRole('button', { name: 'Save decision' }).click();
  await expect(row).toContainText('Resolved');

  await page.goto('/users');
  await page.getByPlaceholder('Search by name or email..').fill(author.email);
  await page.getByRole('row', { name: new RegExp(author.email) }).getByRole('button', { name: 'Manage' }).click();
  await page.getByRole('button', { name: 'suspended' }).click();
  await expect(page.getByRole('row', { name: new RegExp(author.email) })).toContainText('Suspended');
  expect((await call('GET', '/users/me', author.accessToken)).status).toBe(401);
});

test('an announcement reaches a player inbox', async ({ page }) => {
  const reader = await player();
  const title = unique('Notice');
  await openAs(page, admin, '/notifications');
  await page.getByRole('button', { name: 'Compose notification' }).click();
  await page.getByPlaceholder(/Colombo Futsal Cup/).fill(title);
  await page.getByPlaceholder('Write the announcement message...').fill('Registration closes on Friday.');
  await page.getByRole('button', { name: 'Send notification' }).click();
  await expect(page.getByRole('row', { name: new RegExp(title) })).toBeVisible();
  const inbox = await must('GET', '/notifications', reader.accessToken);
  expect(inbox[0]).toMatchObject({ title, body: 'Registration closes on Friday.', isRead: false });
});

test('every page works on a phone and a desktop without errors', async ({ page }) => {
  const problems: string[] = [];
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(message.text());
  });
  for (const width of [375, 1366]) {
    await page.setViewportSize({ width, height: 800 });
    for (const path of ['/', '/users', '/organizers', '/teams', '/tournaments', '/matches', '/venues', '/community', '/reports', '/notifications', '/settings']) {
      await openAs(page, admin, path);
      await expect(page.locator('h1')).toBeVisible();
      await page.waitForLoadState('networkidle');
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, `${path} at ${width}px`).toBeLessThanOrEqual(0);
    }
  }
  expect(problems).toEqual([]);
});

test('an organizer\'s event is listed at once; the admin sees all of it and can delete it', async ({ page }) => {
  const organizer = await approvedOrganizer(admin);
  const cup = unique('Night Cup');
  const { id } = await must('POST', '/tournaments', organizer.accessToken, {
    tournamentName: cup, sportType: 'FUTSAL', startDate: '2030-01-10', endDate: '2030-01-20', startTime: '18:30', city: 'Galle', description: 'Under the lights',
  });
  await openAs(page, admin, '/tournaments');
  await page.getByPlaceholder('Search tournaments...').fill(cup);
  const row = page.getByRole('row', { name: new RegExp(cup) });
  await expect(row).toContainText('Open');
  await row.getByRole('button', { name: 'Manage' }).click();
  const dialog = page.getByRole('dialog');
  for (const text of ['18:30', 'Under the lights', organizer.email]) await expect(dialog).toContainText(text);
  await dialog.getByRole('button', { name: 'Delete tournament' }).click();
  await dialog.getByRole('button', { name: 'Confirm delete' }).click();
  await expect(row).toHaveCount(0);
  expect((await call('GET', `/tournaments/${id}`)).status).toBe(404);
});

test('the theme is kept and is right from the first paint', async ({ page }) => {
  await openAs(page, admin, '/');
  await page.getByRole('button', { name: 'Switch to dark mode' }).click();
  const theme = () => page.evaluate(() => document.documentElement.dataset.theme);
  expect(await theme()).toBe('dark');

  await page.addInitScript(() => {
    document.addEventListener('DOMContentLoaded', () => {
      (window as unknown as { firstTheme?: string }).firstTheme = document.documentElement.dataset.theme;
    });
  });
  for (const path of ['/teams', '/tournaments', '/login']) {
    await page.goto(path);
    expect(await page.evaluate(() => (window as unknown as { firstTheme?: string }).firstTheme), path).toBe('dark');
    expect(await theme(), path).toBe('dark');
  }
});
