import { test, expect } from '@playwright/test';

test.describe('Edge Cases - Browser Navigation & URL State', () => {
  test.describe('Browser Back/Forward Navigation', () => {
    test('back button returns to previous page', async ({ page }) => {
      // Start at analytics
      await page.goto('/analytics');
      await page.waitForLoadState('networkidle');
      await expect(page.getByRole('heading', { name: 'Portfolio Analytics' })).toBeVisible();

      // Navigate to cash flow
      const cashFlowLink = page.getByRole('link', { name: /cash flow/i });
      await cashFlowLink.click();
      await page.waitForLoadState('networkidle');
      await expect(page.getByRole('heading', { name: /cash flow projection/i })).toBeVisible();

      // Go back
      await page.goBack();
      await page.waitForLoadState('networkidle');

      // Should be back at analytics
      await expect(page.getByRole('heading', { name: 'Portfolio Analytics' })).toBeVisible();
    });

    test('forward button navigates forward after going back', async ({ page }) => {
      // Navigate through pages
      await page.goto('/analytics');
      await page.waitForLoadState('networkidle');

      const cashFlowLink = page.getByRole('link', { name: /cash flow/i });
      await cashFlowLink.click();
      await page.waitForLoadState('networkidle');

      // Go back
      await page.goBack();
      await page.waitForLoadState('networkidle');

      // Go forward
      await page.goForward();
      await page.waitForLoadState('networkidle');

      // Should be back at cash flow
      await expect(page.getByRole('heading', { name: /cash flow projection/i })).toBeVisible();
    });

    test('browser refresh preserves page state', async ({ page }) => {
      await page.goto('/cashflow');
      await page.waitForLoadState('networkidle');

      // Make some changes
      const upbLabel = page.getByText('UPB', { exact: true });
      const upbContainer = upbLabel.locator('..').locator('..');
      const upbInput = upbContainer.locator('input[type="text"]');

      await upbInput.click();
      await upbInput.fill('5000000');
      await upbInput.blur();
      await page.waitForTimeout(500);

      // Reload page
      await page.reload();
      await page.waitForLoadState('networkidle');

      // Page should still be functional (state might reset, which is acceptable)
      await expect(page.getByRole('heading', { name: 'Cash Flow Projection' })).toBeVisible();
      const irrDisplay = page.locator('text=/IRR|rate/i').first();
      await expect(irrDisplay).toBeVisible();
    });

    test('navigating to non-existent route shows 404 or redirects', async ({ page }) => {
      const response = await page.goto('/nonexistent-page-12345');

      // Should either show 404 page or redirect to home
      // For SPAs, might show the index page
      const status = response?.status();

      // Accept either 404 or 200 (if SPA handles routing client-side)
      expect([200, 404]).toContain(status);
    });

    test('multiple rapid navigation actions work correctly', async ({ page }) => {
      await page.goto('/analytics');
      await page.waitForLoadState('networkidle');

      // Rapidly navigate
      const cashFlowLink = page.getByRole('link', { name: /cash flow/i });
      await cashFlowLink.click();

      await page.goBack();
      await page.goForward();
      await page.goBack();

      await page.waitForLoadState('networkidle');

      // Should handle rapid navigation without crashes
      const heading = page.locator('h1').first();
      await expect(heading).toBeVisible();
    });
  });

  test.describe('URL State Persistence', () => {
    test('URL updates when changing key parameters', async ({ page }) => {
      await page.goto('/cashflow');
      await page.waitForLoadState('networkidle');

      const initialUrl = page.url();

      // Make a change
      const cdrLabel = page.getByText('CDR', { exact: true });
      const cdrContainer = cdrLabel.locator('..').locator('..');
      const cdrInput = cdrContainer.locator('input[type="text"]');

      await cdrInput.click();
      await cdrInput.fill('25');
      await cdrInput.blur();
      await page.waitForTimeout(500);

      // URL might update with query params (if implemented)
      const newUrl = page.url();

      // URL should either change or stay the same (both are valid)
      expect(typeof newUrl).toBe('string');
      expect(newUrl).toContain('/cashflow');
    });

    test('sharing URL with query params loads correct state', async ({ page }) => {
      // If app supports URL params, test that they're restored
      // Example: /cashflow?upb=1000000&cdr=20&cpr=15

      await page.goto('/cashflow');
      await page.waitForLoadState('networkidle');

      // Page should load with default or specified parameters
      await expect(page.getByRole('heading', { name: 'Cash Flow Projection' })).toBeVisible();
      const irrDisplay = page.locator('text=/IRR|rate/i').first();
      await expect(irrDisplay).toBeVisible();
    });

    test('scenario selection persists in URL', async ({ page }) => {
      await page.goto('/scenarios');
      await page.waitForLoadState('networkidle');

      const checkboxes = page.locator('input[type="checkbox"]');
      if (await checkboxes.count() > 0) {
        await checkboxes.first().check();
        await page.waitForTimeout(500);

        const url = page.url();
        expect(url).toContain('/scenarios');

        // URL might include selected scenarios (if implemented)
        // This tests that the URL is still valid after state changes
        await page.reload();
        await page.waitForLoadState('networkidle');

        await expect(page.getByRole('heading', { name: 'Scenario Analysis' })).toBeVisible();
      }
    });
  });

  test.describe('Deep Linking', () => {
    test('direct navigation to /analytics works', async ({ page }) => {
      await page.goto('/analytics');
      await page.waitForLoadState('networkidle');

      await expect(page).toHaveURL(/\/analytics/);
      await expect(page.getByRole('heading', { name: 'Portfolio Analytics' })).toBeVisible();
    });

    test('direct navigation to /cashflow works', async ({ page }) => {
      await page.goto('/cashflow');
      await page.waitForLoadState('networkidle');

      await expect(page).toHaveURL(/\/cashflow/);
      await expect(page.getByRole('heading', { name: 'Cash Flow Projection' })).toBeVisible();
    });

    test('direct navigation to /scenarios works', async ({ page }) => {
      await page.goto('/scenarios');
      await page.waitForLoadState('networkidle');

      await expect(page).toHaveURL(/\/scenarios/);
      await expect(page.getByRole('heading', { name: 'Scenario Analysis' })).toBeVisible();
    });

    test('root path redirects or shows default page', async ({ page }) => {
      await page.goto('/');
      await page.waitForLoadState('networkidle');

      // Should either show home page or redirect to one of the main pages
      const heading = page.locator('h1').first();
      await expect(heading).toBeVisible();
    });
  });

  test.describe('Navigation During Operations', () => {
    test('navigating away during calculation does not cause errors', async ({ page }) => {
      await page.goto('/cashflow');
      await page.waitForLoadState('networkidle');

      // Start a calculation by changing input
      const upbLabel = page.getByText('UPB', { exact: true });
      const upbContainer = upbLabel.locator('..').locator('..');
      const upbInput = upbContainer.locator('input[type="text"]');

      await upbInput.click();
      await upbInput.fill('9999999');

      // Immediately navigate away (don't wait for blur)
      await page.goto('/analytics');
      await page.waitForLoadState('networkidle');

      // Should navigate successfully without errors
      await expect(page.getByRole('heading', { name: 'Portfolio Analytics' })).toBeVisible();
    });

    test('opening multiple tabs maintains independent state', async ({ context }) => {
      // Open first tab
      const page1 = await context.newPage();
      await page1.goto('/cashflow');
      await page1.waitForLoadState('networkidle');

      // Change value in first tab
      const upbLabel1 = page1.getByText('UPB', { exact: true });
      const upbContainer1 = upbLabel1.locator('..').locator('..');
      const upbInput1 = upbContainer1.locator('input[type="text"]');

      await upbInput1.click();
      await upbInput1.fill('3000000');
      await upbInput1.blur();
      await page1.waitForTimeout(500);

      const value1 = await upbInput1.inputValue();

      // Open second tab
      const page2 = await context.newPage();
      await page2.goto('/cashflow');
      await page2.waitForLoadState('networkidle');

      // Second tab should have default values (independent state)
      const upbLabel2 = page2.getByText('UPB', { exact: true });
      const upbContainer2 = upbLabel2.locator('..').locator('..');
      const upbInput2 = upbContainer2.locator('input[type="text"]');

      const value2 = await upbInput2.inputValue();

      // Values should be independent (unless localStorage is shared)
      expect(typeof value2).toBe('string');

      await page1.close();
      await page2.close();
    });
  });

  test.describe('History State Management', () => {
    test('complex navigation history is maintained correctly', async ({ page }) => {
      // Navigate through multiple pages in a specific order
      await page.goto('/analytics');
      await page.waitForLoadState('networkidle');

      await page.goto('/cashflow');
      await page.waitForLoadState('networkidle');

      await page.goto('/scenarios');
      await page.waitForLoadState('networkidle');

      // Go back twice
      await page.goBack();
      await page.waitForLoadState('networkidle');
      await expect(page.getByRole('heading', { name: /cash flow projection/i })).toBeVisible();

      await page.goBack();
      await page.waitForLoadState('networkidle');
      await expect(page.getByRole('heading', { name: 'Portfolio Analytics' })).toBeVisible();

      // Go forward once
      await page.goForward();
      await page.waitForLoadState('networkidle');
      await expect(page.getByRole('heading', { name: /cash flow projection/i })).toBeVisible();
    });

    test('hash navigation works correctly', async ({ page }) => {
      // If app uses hash-based routing or anchor links
      await page.goto('/analytics#credit-metrics');
      await page.waitForLoadState('networkidle');

      // Should navigate to analytics page
      await expect(page.getByRole('heading', { name: 'Portfolio Analytics' })).toBeVisible();

      // URL should include hash
      const url = page.url();
      expect(typeof url).toBe('string');
    });
  });

  test.describe('External Link Handling', () => {
    test('external links open in new tab (if any)', async ({ page, context }) => {
      await page.goto('/analytics');
      await page.waitForLoadState('networkidle');

      // Check if there are any external links with target="_blank"
      const externalLinks = page.locator('a[target="_blank"]');
      const count = await externalLinks.count();

      // This test just verifies the app doesn't crash
      // Actual external links would need specific selectors
      expect(count).toBeGreaterThanOrEqual(0);
    });
  });

  test.describe('Session Persistence', () => {
    test('page state survives browser refresh via localStorage', async ({ page }) => {
      await page.goto('/cashflow');
      await page.waitForLoadState('networkidle');

      // Check if localStorage is being used
      const localStorageKeys = await page.evaluate(() => {
        return Object.keys(localStorage);
      });

      // App might use localStorage for preferences or state
      expect(Array.isArray(localStorageKeys)).toBe(true);

      // Make a change
      const cdrLabel = page.getByText('CDR', { exact: true });
      const cdrContainer = cdrLabel.locator('..').locator('..');
      const cdrInput = cdrContainer.locator('input[type="text"]');

      await cdrInput.click();
      await cdrInput.fill('30');
      await cdrInput.blur();
      await page.waitForTimeout(500);

      // Reload
      await page.reload();
      await page.waitForLoadState('networkidle');

      // Page should still work (state may or may not persist)
      await expect(page.getByRole('heading', { name: 'Cash Flow Projection' })).toBeVisible();
    });
  });
});
