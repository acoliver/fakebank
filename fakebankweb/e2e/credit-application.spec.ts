import { test, expect } from '@playwright/test';

test.describe('Credit Application Flow [REQ-004]', () => {
  test.beforeEach(async ({ page }) => {
    // Login as customer service rep
    await page.goto('/auth/login');
    await page.fill('input[name="username"]', 'cs_rep');
    await page.fill('input[name="password"]', 'TestPass123!');
    await page.click('button[type="submit"]');
    await page.waitForURL('/dashboard');
  });

  test('should create personal loan application', async ({ page }) => {
    // Search for customer
    await page.click('text=Customers');
    await page.fill('input[placeholder*="search"]', 'John Doe');
    await page.waitForTimeout(400);
    await page.click('text=View Profile');

    // Start new application
    await page.click('button:has-text("New Application")');
    
    // Select product type
    await page.click('text=Personal Loan');
    
    // Fill application details
    await page.fill('input[name="requestedAmount"]', '25000');
    await page.fill('textarea[name="purpose"]', 'Debt consolidation');
    await page.selectOption('select[name="term"]', '60');
    
    // Continue to next step
    await page.click('button:has-text("Continue")');
    
    // Review information
    await expect(page.locator('text=$25,000')).toBeVisible();
    await expect(page.locator('text=60 months')).toBeVisible();
    
    // Save as draft
    await page.click('button:has-text("Save Draft")');
    
    await expect(page.locator('text=Application saved as draft')).toBeVisible();
  });

  test('should support all product types', async ({ page }) => {
    const productTypes = ['Personal Loan', 'Mortgage', 'Auto Loan', 'Credit Card'];
    
    for (const productType of productTypes) {
      await page.goto('/applications/new');
      await page.click(`text=${productType}`);
      
      await expect(page.locator(`h2:has-text("${productType} Application")`)).toBeVisible();
      
      // Verify product-specific fields
      if (productType === 'Mortgage') {
        await expect(page.locator('input[name="propertyValue"]')).toBeVisible();
      } else if (productType === 'Auto Loan') {
        await expect(page.locator('input[name="vehicleInfo"]')).toBeVisible();
      }
    }
  });

  test('should calculate preliminary risk assessment', async ({ page }) => {
    await page.goto('/applications/new');
    await page.click('text=Personal Loan');
    
    await page.fill('input[name="requestedAmount"]', '50000');
    await page.selectOption('select[name="term"]', '36');
    
    await page.click('button:has-text("Check Eligibility")');
    
    await expect(page.locator('text=Preliminary Assessment')).toBeVisible();
    await expect(page.locator('text=Estimated Risk Level')).toBeVisible();
    await expect(page.locator('text=Required Documents')).toBeVisible();
  });

  test('should submit application for assessment', async ({ page }) => {
    // Create and fill application
    await page.goto('/applications/draft-123');
    
    // Submit for assessment
    await page.click('button:has-text("Submit for Assessment")');
    
    // Confirm dialog
    await page.click('button:has-text("Confirm")');
    
    // Wait for assessment
    await page.waitForSelector('text=Risk Assessment Complete');
    
    // Check results
    await expect(page.locator('text=Risk Score')).toBeVisible();
    await expect(page.locator('text=Recommendation')).toBeVisible();
  });

  test('should handle application errors', async ({ page }) => {
    await page.goto('/applications/new');
    await page.click('text=Personal Loan');
    
    // Submit without required fields
    await page.click('button:has-text("Continue")');
    
    await expect(page.locator('text=Requested amount is required')).toBeVisible();
    await expect(page.locator('text=Purpose is required')).toBeVisible();
  });
});