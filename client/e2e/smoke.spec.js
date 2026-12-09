// Playwright E2E smoke test (run with: npx playwright test)
import { test, expect } from '@playwright/test';

test.describe('Artery Smoke Flow', () => {
  test('home page loads feed tabs and search hero', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByText('No Art No Game No Life')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Untuk Anda' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Mengikuti' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Terbaru' })).toBeVisible();
  });

  test('login page shows demo login button and forgot password link', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByRole('button', { name: /Akun Demo/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /Forgot password/i })).toBeVisible();
  });
});
