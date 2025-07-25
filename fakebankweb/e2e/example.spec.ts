import { test, expect } from '@playwright/test';

test('has title', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(/FakeBank Customer Service Portal/);
});

test('displays welcome message', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('text=Welcome to the customer service portal')).toBeVisible();
});