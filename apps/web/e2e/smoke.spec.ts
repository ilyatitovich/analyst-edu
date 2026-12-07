import { expect, test } from '@playwright/test';

test.describe('Analyst Edu smoke', () => {
  test('dashboard loads', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible({
      timeout: 15_000,
    });
  });

  test('login page is reachable', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByRole('heading', { name: /log in|sign in|login/i })).toBeVisible({
      timeout: 15_000,
    });
  });
});
