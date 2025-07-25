import { test, expect } from '@playwright/test';

test.describe('Customer Search', () => {
  test.beforeEach(async ({ page }) => {
    // Mock authentication by setting localStorage
    await page.goto('/');
    await page.evaluate(() => {
      localStorage.setItem('auth-storage', JSON.stringify({
        state: {
          user: {
            id: 'test-user',
            username: 'testuser',
            email: 'test@example.com',
            roles: [{ id: 'cs', name: 'CUSTOMER_SERVICE', permissions: [] }],
            isActive: true,
          },
          token: {
            accessToken: 'test-token',
            refreshToken: 'test-refresh',
            tokenType: 'Bearer',
            expiresIn: 3600,
          },
          isAuthenticated: true,
        },
        version: 0,
      }));
    });
  });

  test('should navigate to customer search', async ({ page }) => {
    await page.goto('/dashboard');
    await page.click('text=Customers');
    await expect(page).toHaveURL(/.*\/customers/);
    await expect(page.getByRole('heading', { name: 'Customer Search' })).toBeVisible();
  });

  test('should show search form', async ({ page }) => {
    await page.goto('/customers');
    
    // Check search form elements
    await expect(page.getByLabel('Search Type')).toBeVisible();
    await expect(page.getByLabel('Search Query')).toBeVisible();
    await expect(page.getByRole('button', { name: /Search/i })).toBeVisible();
  });

  test('should search by name', async ({ page }) => {
    await page.goto('/customers');
    
    // Select search type
    await page.getByLabel('Search Type').click();
    await page.getByRole('option', { name: 'Name' }).click();
    
    // Enter search query
    await page.getByLabel('Search Query').fill('John Doe');
    await page.getByRole('button', { name: /Search/i }).click();
    
    // Should show loading state
    await expect(page.getByText('Searching...')).toBeVisible();
  });

  test('should navigate to customer profile', async ({ page }) => {
    await page.goto('/customers');
    
    // Mock search results
    await page.route('**/api/customers/search*', async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: [{
            id: 'cust-123',
            firstName: 'John',
            lastName: 'Doe',
            email: 'john@example.com',
            phone: '555-1234',
          }],
          total: 1,
          page: 1,
          limit: 20,
          totalPages: 1,
        }),
      });
    });
    
    // Perform search
    await page.getByLabel('Search Query').fill('John');
    await page.getByRole('button', { name: /Search/i }).click();
    
    // Click view profile
    await page.getByRole('button', { name: 'View Profile' }).click();
    
    // Should navigate to profile
    await expect(page).toHaveURL(/.*\/customers\/cust-123/);
  });
});