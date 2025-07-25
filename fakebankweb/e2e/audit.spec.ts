import { test, expect } from '@playwright/test';

test.describe('Audit Trail [REQ-011]', () => {
  test.beforeEach(async ({ page }) => {
    // Login as supervisor
    await page.goto('/auth/login');
    await page.fill('input[name="username"]', 'supervisor');
    await page.fill('input[name="password"]', 'SupervisorPass123!');
    await page.click('button[type="submit"]');
    await page.waitForURL('/dashboard');
  });

  test('should view audit logs', async ({ page }) => {
    await page.click('text=Audit Trail');
    await page.waitForURL('/audit');

    // Check table headers
    await expect(page.locator('th:has-text("User")')).toBeVisible();
    await expect(page.locator('th:has-text("Action")')).toBeVisible();
    await expect(page.locator('th:has-text("Timestamp")')).toBeVisible();
    await expect(page.locator('th:has-text("IP Address")')).toBeVisible();

    // Check for audit entries
    await expect(page.locator('tbody tr').first()).toBeVisible();
  });

  test('should filter audit logs by date range', async ({ page }) => {
    await page.goto('/audit');

    // Set date range
    await page.fill('input[name="startDate"]', '2024-01-01');
    await page.fill('input[name="endDate"]', '2024-01-31');
    await page.click('button:has-text("Apply Filters")');

    // Wait for filtered results
    await page.waitForTimeout(500);

    // Verify results are within date range
    const timestamps = await page.locator('td[data-column="timestamp"]').allTextContents();
    timestamps.forEach((timestamp) => {
      const date = new Date(timestamp);
      expect(date >= new Date('2024-01-01')).toBeTruthy();
      expect(date <= new Date('2024-01-31')).toBeTruthy();
    });
  });

  test('should filter by user', async ({ page }) => {
    await page.goto('/audit');

    await page.fill('input[name="username"]', 'cs_rep');
    await page.click('button:has-text("Apply Filters")');

    await page.waitForTimeout(500);

    // All results should be for the specified user
    const users = await page.locator('td[data-column="username"]').allTextContents();
    users.forEach((user) => {
      expect(user).toBe('cs_rep');
    });
  });

  test('should filter by action type', async ({ page }) => {
    await page.goto('/audit');

    await page.selectOption('select[name="action"]', 'CUSTOMER_SEARCH');
    await page.click('button:has-text("Apply Filters")');

    await page.waitForTimeout(500);

    // All results should be customer searches
    const actions = await page.locator('td[data-column="action"]').allTextContents();
    actions.forEach((action) => {
      expect(action).toBe('CUSTOMER_SEARCH');
    });
  });

  test('should view audit log details', async ({ page }) => {
    await page.goto('/audit');

    // Click on first log entry
    await page.locator('button:has-text("View Details")').first().click();

    // Modal should open with details
    await expect(page.locator('h2:has-text("Audit Log Details")')).toBeVisible();
    await expect(page.locator('text=Log ID:')).toBeVisible();
    await expect(page.locator('text=User Agent:')).toBeVisible();
    await expect(page.locator('text=Request Details:')).toBeVisible();

    // Close modal
    await page.click('button:has-text("Close")');
    await expect(page.locator('h2:has-text("Audit Log Details")')).not.toBeVisible();
  });

  test('should export audit logs', async ({ page }) => {
    await page.goto('/audit');

    // Set up download promise before clicking
    const downloadPromise = page.waitForEvent('download');
    
    await page.click('button:has-text("Export to CSV")');

    const download = await downloadPromise;
    
    // Verify download
    expect(download.suggestedFilename()).toContain('audit-logs');
    expect(download.suggestedFilename()).toContain('.csv');
  });

  test('should paginate through audit logs', async ({ page }) => {
    await page.goto('/audit');

    // Check pagination controls
    await expect(page.locator('text=Page 1 of')).toBeVisible();
    
    // Go to next page
    await page.click('button:has-text("Next")');
    await page.waitForTimeout(500);
    
    await expect(page.locator('text=Page 2 of')).toBeVisible();

    // Go to previous page
    await page.click('button:has-text("Previous")');
    await page.waitForTimeout(500);
    
    await expect(page.locator('text=Page 1 of')).toBeVisible();
  });

  test('should deny access for non-authorized users', async ({ page }) => {
    // Logout
    await page.click('button[aria-label="User menu"]');
    await page.click('text=Logout');

    // Login as customer service rep
    await page.goto('/auth/login');
    await page.fill('input[name="username"]', 'cs_rep');
    await page.fill('input[name="password"]', 'TestPass123!');
    await page.click('button[type="submit"]');
    await page.waitForURL('/dashboard');

    // Try to access audit trail
    await page.goto('/audit');

    await expect(page.locator('text=Access Denied')).toBeVisible();
    await expect(page.locator('text=SUPERVISOR or INFORMATION role')).toBeVisible();
  });

  test('should track user actions in audit log', async ({ page }) => {
    // Perform an action that should be audited
    await page.click('text=Customers');
    await page.fill('input[placeholder*="search"]', 'John Doe');
    await page.waitForTimeout(500);

    // Go to audit trail
    await page.click('text=Audit Trail');

    // Should see the search action in recent logs
    await expect(page.locator('text=CUSTOMER_SEARCH').first()).toBeVisible();
    
    // View details of the search
    await page.locator('button:has-text("View Details")').first().click();
    
    await expect(page.locator('text=Query: John Doe')).toBeVisible();
  });

  test('should handle concurrent filters', async ({ page }) => {
    await page.goto('/audit');

    // Apply multiple filters
    await page.fill('input[name="startDate"]', '2024-01-01');
    await page.fill('input[name="endDate"]', '2024-01-31');
    await page.fill('input[name="username"]', 'cs_rep');
    await page.selectOption('select[name="action"]', 'CREDIT_APPLICATION_CREATE');
    
    await page.click('button:has-text("Apply Filters")');
    await page.waitForTimeout(500);

    // Results should match all filters
    const rows = await page.locator('tbody tr').count();
    if (rows > 0) {
      const users = await page.locator('td[data-column="username"]').allTextContents();
      const actions = await page.locator('td[data-column="action"]').allTextContents();
      
      users.forEach((user) => expect(user).toBe('cs_rep'));
      actions.forEach((action) => expect(action).toBe('CREDIT_APPLICATION_CREATE'));
    }
  });
});