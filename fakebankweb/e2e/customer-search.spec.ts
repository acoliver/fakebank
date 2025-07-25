import { test, expect } from '@playwright/test';

test.describe('Customer Search [REQ-002]', () => {
  test.beforeEach(async ({ page }) => {
    // Login as customer service rep
    await page.goto('/auth/login');
    await page.fill('input[name="username"]', 'cs_rep');
    await page.fill('input[name="password"]', 'TestPass123!');
    await page.click('button[type="submit"]');
    await page.waitForURL('/dashboard');
    
    // Navigate to customer search
    await page.click('text=Customers');
  });

  test('should search by customer name with partial match', async ({ page }) => {
    await page.selectOption('select[name="searchType"]', 'name');
    await page.fill('input[placeholder*="search"]', 'John');
    
    // Debouncing should trigger automatic search
    await page.waitForTimeout(400);

    // Check results
    await expect(page.locator('text=John Doe')).toBeVisible();
    await expect(page.locator('text=John Smith')).toBeVisible();
  });

  test('should search by account number', async ({ page }) => {
    await page.selectOption('select[name="searchType"]', 'account');
    await page.fill('input[placeholder*="search"]', '1234567890');
    await page.click('button:has-text("Search")');

    await expect(page.locator('text=Account: 1234567890')).toBeVisible();
    await expect(page.locator('text=John Doe')).toBeVisible();
  });

  test('should search by credit card number', async ({ page }) => {
    await page.selectOption('select[name="searchType"]', 'creditcard');
    await page.fill('input[placeholder*="search"]', '4111111111111111');
    await page.click('button:has-text("Search")');

    await expect(page.locator('text=****1111')).toBeVisible();
  });

  test('should navigate to customer profile from search results', async ({ page }) => {
    await page.fill('input[placeholder*="search"]', 'John Doe');
    await page.waitForTimeout(400);

    await page.click('text=View Profile');

    await expect(page).toHaveURL(/\/customers\/[a-zA-Z0-9-]+/);
    await expect(page.locator('h1:has-text("John Doe")')).toBeVisible();
  });

  test('should show no results message', async ({ page }) => {
    await page.fill('input[placeholder*="search"]', 'NonexistentCustomer12345');
    await page.click('button:has-text("Search")');

    await expect(page.locator('text=No results found')).toBeVisible();
  });

  test('should handle search errors gracefully', async ({ page }) => {
    // Simulate network error
    await page.route('**/api/customers/search', route => route.abort());
    
    await page.fill('input[placeholder*="search"]', 'test');
    await page.click('button:has-text("Search")');

    await expect(page.locator('text=Error performing search')).toBeVisible();
  });
});