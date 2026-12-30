import { expect, test } from '@playwright/test';
import { ADMIN, adminSession, openAs, player } from './api';

test('an expired access token is renewed once and the page loads', async ({ page }) => {
  const admin = await adminSession();
  let refreshes = 0;
  page.on('request', (request) => {
    if (request.url().endsWith('/auth/refresh') && request.method() === 'POST') refreshes += 1;
  });
  await openAs(page, { ...admin, accessToken: 'expired.token.value' }, '/');
  await expect(page.getByRole('heading', { name: 'Platform overview' })).toBeVisible();
  await expect(page.getByText('Total users').locator('../..')).toContainText(/\d/);
  await page.waitForLoadState('networkidle');
  expect(refreshes).toBe(1);
});

test.describe.configure({ mode: 'serial' });

test('admin signs in and out; wrong passwords and players are refused', async ({ page }) => {
  const outsider = await player();
  await page.goto('/');
  await expect(page).toHaveURL(/\/login$/);

  const signIn = async (email: string, password: string) => {
    await page.getByLabel('Email').fill(email);
    await page.getByLabel('Password').fill(password);
    await page.getByRole('button', { name: 'Sign in' }).click();
  };
  await signIn(ADMIN.email, 'wrong-password');
  await expect(page.getByRole('main').getByRole('alert')).toBeVisible();
  await signIn(outsider.email, outsider.password);
  await expect(page.getByRole('main').getByRole('alert')).toHaveText('This account does not have admin access.');

  await signIn(ADMIN.email, ADMIN.password);
  await expect(page.getByRole('heading', { name: 'Platform overview' })).toBeVisible();
  await page.goto('/settings');
  await page.getByRole('main').getByRole('button', { name: 'Sign out' }).click();
  await expect(page).toHaveURL(/\/login$/);
});

test('the site sends its security headers', async ({ request }) => {
  const headers = (await request.get('/login')).headers();
  expect(headers['content-security-policy']).toContain("frame-ancestors 'none'");
  expect(headers['x-content-type-options']).toBe('nosniff');
  expect(headers['x-powered-by']).toBeUndefined();
});
