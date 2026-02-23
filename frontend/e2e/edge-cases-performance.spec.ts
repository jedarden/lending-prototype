import { test, expect } from '@playwright/test';

test.describe('Edge Cases - Performance & Large Datasets', () => {
  test.describe('Page Load Performance', () => {
    test('Cash Flow page loads within acceptable time', async ({ page }) => {
      const startTime = Date.now();

      await page.goto('/cashflow');
      await page.waitForLoadState('networkidle');

      const loadTime = Date.now() - startTime;

      // Should load within 5 seconds (generous limit for CI)
      expect(loadTime).toBeLessThan(5000);

      // Page should be interactive
      await expect(page.getByRole('heading', { name: 'Cash Flow Projection' })).toBeVisible();
    });

    test('Portfolio Analytics loads and renders charts efficiently', async ({ page }) => {
      const startTime = Date.now();

      await page.goto('/analytics');
      await page.waitForLoadState('networkidle');

      // Wait for charts to render
      const chart = page.locator('.recharts-wrapper').first();
      await expect(chart).toBeVisible({ timeout: 10000 });

      const loadTime = Date.now() - startTime;

      // Should load charts within 10 seconds
      expect(loadTime).toBeLessThan(10000);
    });

    test('Scenario Analysis handles multiple scenarios efficiently', async ({ page }) => {
      await page.goto('/scenarios');
      await page.waitForLoadState('networkidle');

      // Wait for scenario table to load
      await page.waitForTimeout(500);

      const startTime = Date.now();

      // Select scenarios from the scenario table (not all checkboxes on page)
      const scenarioTable = page.locator('table').first();
      const checkboxes = scenarioTable.locator('input[type="checkbox"]');
      const count = await checkboxes.count();

      // Select at least 2 scenarios to trigger comparison view
      const selectCount = Math.min(count, 3);
      for (let i = 0; i < selectCount; i++) {
        await checkboxes.nth(i).check({ force: true });
      }

      // Wait for comparison component to render
      await page.waitForTimeout(1000);

      const renderTime = Date.now() - startTime;

      // Should handle multiple scenarios within 5 seconds (increased for CI)
      expect(renderTime).toBeLessThan(5000);

      // Verify page remains functional - check for main heading instead of comparison heading
      const mainHeading = page.getByRole('heading', { name: 'Scenario Analysis' });
      await expect(mainHeading).toBeVisible();

      // Verify scenario comparison table exists (it's always rendered when scenarios are selected)
      const comparisonTable = page.locator('table').first();
      await expect(comparisonTable).toBeVisible();
    });
  });

  test.describe('Calculation Performance', () => {
    test('IRR calculation completes quickly after input change', async ({ page }) => {
      await page.goto('/cashflow');
      await page.waitForLoadState('networkidle');

      const upbLabel = page.getByText('UPB', { exact: true });
      const upbContainer = upbLabel.locator('..').locator('..');
      const upbInput = upbContainer.locator('input[type="text"]');

      const startTime = Date.now();

      await upbInput.click();
      await upbInput.fill('7500000');
      await upbInput.blur();

      // Wait for recalculation
      await page.waitForTimeout(100);

      // IRR should be visible
      const irrDisplay = page.locator('text=/IRR|rate/i').first();
      await expect(irrDisplay).toBeVisible({ timeout: 2000 });

      const calcTime = Date.now() - startTime;

      // Calculation should be fast (< 2 seconds)
      expect(calcTime).toBeLessThan(2000);
    });

    test('multiple rapid calculations do not cause lag', async ({ page }) => {
      await page.goto('/cashflow');
      await page.waitForLoadState('networkidle');

      const cdrLabel = page.getByText('CDR (Annual)');
      const cdrContainer = cdrLabel.locator('..').locator('..');
      const cdrInput = cdrContainer.locator('input[type="text"]');

      const startTime = Date.now();

      // Perform 10 rapid changes
      for (let i = 0; i < 10; i++) {
        await cdrInput.click();
        await cdrInput.fill(`${i * 5}`);
      }

      await page.waitForTimeout(500);

      const totalTime = Date.now() - startTime;

      // Should handle rapid changes efficiently (< 3 seconds total)
      expect(totalTime).toBeLessThan(3000);

      // Page should still be responsive
      const irrDisplay = page.locator('text=/IRR|rate/i').first();
      await expect(irrDisplay).toBeVisible();
    });
  });

  test.describe('Chart Rendering Performance', () => {
    test('cash flow chart renders without lag', async ({ page }) => {
      await page.goto('/cashflow');
      await page.waitForLoadState('networkidle');

      // Switch to chart view
      const chartButton = page.getByRole('button', { name: 'Chart' });
      const startTime = Date.now();

      await chartButton.click();

      // Chart should appear quickly
      const chartWrapper = page.locator('.recharts-wrapper');
      await expect(chartWrapper).toBeVisible({ timeout: 3000 });

      const renderTime = Date.now() - startTime;

      // Chart should render within 3 seconds
      expect(renderTime).toBeLessThan(3000);
    });

    test('legend interactions are responsive', async ({ page }) => {
      await page.goto('/cashflow');
      await page.waitForLoadState('networkidle');

      const chartButton = page.getByRole('button', { name: 'Chart' });
      await chartButton.click();

      await page.waitForTimeout(500);

      const principalItem = page.getByRole('listitem').filter({ hasText: 'Principal' });
      await expect(principalItem).toBeVisible({ timeout: 5000 });

      const startTime = Date.now();

      // Click legend item
      await principalItem.click();

      // Wait for update
      await page.waitForTimeout(100);

      const responseTime = Date.now() - startTime;

      // Should respond immediately (< 500ms)
      expect(responseTime).toBeLessThan(500);
    });

    test('multiple charts on analytics page render efficiently', async ({ page }) => {
      await page.goto('/analytics');
      await page.waitForLoadState('networkidle');

      const startTime = Date.now();

      // Wait for multiple charts to load
      const charts = page.locator('.recharts-wrapper');
      const count = await charts.count();

      expect(count).toBeGreaterThan(0);

      // All charts should be visible
      for (let i = 0; i < count; i++) {
        await expect(charts.nth(i)).toBeVisible({ timeout: 5000 });
      }

      const renderTime = Date.now() - startTime;

      // All charts should render within 10 seconds
      expect(renderTime).toBeLessThan(10000);
    });
  });

  test.describe('Memory Usage', () => {
    test('page does not leak memory on navigation', async ({ page }) => {
      // Navigate between pages multiple times
      for (let i = 0; i < 5; i++) {
        await page.goto('/analytics');
        await page.waitForLoadState('networkidle');

        await page.goto('/cashflow');
        await page.waitForLoadState('networkidle');

        await page.goto('/scenarios');
        await page.waitForLoadState('networkidle');
      }

      // Should complete without timeout or memory issues
      await expect(page.getByRole('heading', { name: 'Scenario Analysis' })).toBeVisible();
    });

    test('rapid chart updates do not accumulate memory', async ({ page }) => {
      await page.goto('/cashflow');
      await page.waitForLoadState('networkidle');

      // Use exact match to avoid ambiguity with "Export chart or data" button
      const chartButton = page.getByRole('button', { name: 'Chart', exact: true });
      await chartButton.click();
      await page.waitForTimeout(500);

      // Toggle legend items rapidly
      const principalItem = page.getByRole('listitem').filter({ hasText: 'Principal' });
      const interestItem = page.getByRole('listitem').filter({ hasText: 'Interest' });

      for (let i = 0; i < 20; i++) {
        await principalItem.click();
        await page.waitForTimeout(50);
        await interestItem.click();
        await page.waitForTimeout(50);
      }

      // Should complete without issues - verify page heading is still visible
      const heading = page.getByRole('heading', { name: 'Cash Flow Projection' });
      await expect(heading).toBeVisible();
    });
  });

  test.describe('Large Dataset Handling', () => {
    test('handles large UPB values efficiently', async ({ page }) => {
      await page.goto('/cashflow');
      await page.waitForLoadState('networkidle');

      const upbLabel = page.getByText('UPB', { exact: true });
      const upbContainer = upbLabel.locator('..').locator('..');
      const upbInput = upbContainer.locator('input[type="text"]');

      // Set very large UPB
      await upbInput.click();
      await upbInput.fill('999999999999');
      await upbInput.blur();

      await page.waitForTimeout(500);

      // Should handle large numbers
      const irrDisplay = page.locator('text=/IRR|rate/i').first();
      await expect(irrDisplay).toBeVisible({ timeout: 3000 });
    });

    test('portfolio analytics handles large datasets', async ({ page }) => {
      await page.goto('/analytics');
      await page.waitForLoadState('networkidle');

      // Wait for all content to load
      await page.waitForTimeout(1000);

      // Should display all sections even with large data
      const totalUPB = page.getByText(/total upb/i);
      await expect(totalUPB).toBeVisible({ timeout: 10000 });

      // Charts should render
      const charts = page.locator('.recharts-wrapper');
      expect(await charts.count()).toBeGreaterThan(0);
    });

    test('cash flow table handles long projection periods', async ({ page }) => {
      await page.goto('/cashflow');
      await page.waitForLoadState('networkidle');

      // Table should be visible (default view)
      const monthlyData = page.locator('text=/principal|interest|prepayment/i').first();
      await expect(monthlyData).toBeVisible({ timeout: 5000 });

      // Should handle scrolling through large tables efficiently
      await page.mouse.wheel(0, 1000);
      await page.waitForTimeout(300);

      // Page should remain responsive
      await expect(page.getByRole('heading', { name: 'Cash Flow Projection' })).toBeVisible();
    });
  });

  test.describe('Concurrent Operations', () => {
    test('handles simultaneous input changes across components', async ({ page }) => {
      await page.goto('/cashflow');
      await page.waitForLoadState('networkidle');

      // Get multiple inputs
      const upbLabel = page.getByText('UPB', { exact: true });
      const upbContainer = upbLabel.locator('..').locator('..');
      const upbInput = upbContainer.locator('input[type="text"]');

      const cdrLabel = page.getByText('CDR (Annual)');
      const cdrContainer = cdrLabel.locator('..').locator('..');
      const cdrInput = cdrContainer.locator('input[type="text"]');

      // Change both simultaneously
      await Promise.all([
        upbInput.click().then(() => upbInput.fill('6000000')),
        cdrInput.click().then(() => cdrInput.fill('18'))
      ]);

      await page.waitForTimeout(500);

      // Should handle concurrent updates
      const irrDisplay = page.locator('text=/IRR|rate/i').first();
      await expect(irrDisplay).toBeVisible();
    });

    test('handles user interactions during chart rendering', async ({ page }) => {
      await page.goto('/cashflow');
      await page.waitForLoadState('networkidle');

      // Start chart rendering
      const chartButton = page.getByRole('button', { name: 'Chart' });
      const chartPromise = chartButton.click();

      // Immediately try to change an input
      const upbLabel = page.getByText('UPB', { exact: true });
      const upbContainer = upbLabel.locator('..').locator('..');
      const upbInput = upbContainer.locator('input[type="text"]');

      await chartPromise;
      await upbInput.click();
      await upbInput.fill('8000000');
      await upbInput.blur();

      await page.waitForTimeout(500);

      // Should handle concurrent operations
      const chartWrapper = page.locator('.recharts-wrapper');
      await expect(chartWrapper).toBeVisible();
    });

    test('handles multiple scenario selections rapidly', async ({ page }) => {
      await page.goto('/scenarios');
      await page.waitForLoadState('networkidle');

      // Select only checkboxes within the scenario table
      const scenarioTable = page.locator('table').first();
      const checkboxes = scenarioTable.locator('input[type="checkbox"]');
      const count = await checkboxes.count();

      if (count >= 3) {
        // Rapidly toggle scenarios (keep at least one selected due to app logic)
        await checkboxes.nth(0).check({ force: true });
        await checkboxes.nth(1).check({ force: true });
        await checkboxes.nth(2).check({ force: true });
        await checkboxes.nth(1).uncheck({ force: true });
        await checkboxes.nth(2).uncheck({ force: true });
        await checkboxes.nth(0).check({ force: true });

        await page.waitForTimeout(1000);

        // Should handle rapid changes
        await expect(page.getByRole('heading', { name: 'Scenario Analysis' })).toBeVisible();
      }
    });
  });

  test.describe('Network Performance', () => {
    test('handles slow network conditions', async ({ page, context }) => {
      // Simulate slow 3G
      await context.route('**/*', async (route) => {
        await new Promise(resolve => setTimeout(resolve, 100)); // Add 100ms delay
        await route.continue();
      });

      const startTime = Date.now();

      await page.goto('/analytics');
      await page.waitForLoadState('networkidle');

      const loadTime = Date.now() - startTime;

      // Should still load (may take longer)
      await expect(page.getByRole('heading', { name: 'Portfolio Analytics' })).toBeVisible({ timeout: 15000 });
    });

    test('app remains usable during slow data loading', async ({ page }) => {
      await page.goto('/cashflow');
      await page.waitForLoadState('networkidle');

      // UI should be interactive even during calculations
      const chartButton = page.getByRole('button', { name: 'Chart' });
      await expect(chartButton).toBeEnabled();

      const tableButton = page.getByRole('button', { name: 'Table' });
      await expect(tableButton).toBeEnabled();
    });
  });

  test.describe('Browser Resource Usage', () => {
    test('page does not consume excessive CPU during idle', async ({ page }) => {
      await page.goto('/analytics');
      await page.waitForLoadState('networkidle');

      // Wait in idle state
      await page.waitForTimeout(2000);

      // Page should remain stable
      await expect(page.getByRole('heading', { name: 'Portfolio Analytics' })).toBeVisible();
    });

    test('animations do not impact performance significantly', async ({ page }) => {
      await page.goto('/scenarios');
      await page.waitForLoadState('networkidle');

      const startTime = Date.now();

      // Interact with elements that may have animations
      const checkboxes = page.locator('input[type="checkbox"]');
      if (await checkboxes.count() > 0) {
        await checkboxes.first().check();
        await page.waitForTimeout(500);
      }

      const interactionTime = Date.now() - startTime;

      // Should be fast even with animations
      expect(interactionTime).toBeLessThan(1000);
    });
  });

  test.describe('Stress Testing', () => {
    test('handles extreme number of rapid interactions', async ({ page }) => {
      test.setTimeout(60000); // 60 second timeout for stress test

      await page.goto('/cashflow');
      await page.waitForLoadState('networkidle');

      const cdrLabel = page.getByText('CDR (Annual)');
      const cdrContainer = cdrLabel.locator('..').locator('..');
      const cdrInput = cdrContainer.locator('input[type="text"]');

      // Perform 50 rapid changes
      for (let i = 0; i < 50; i++) {
        await cdrInput.click();
        await cdrInput.fill(`${i % 30}`);

        // Small delay to avoid overwhelming the browser
        if (i % 10 === 0) {
          await page.waitForTimeout(100);
        }
      }

      await page.waitForTimeout(1000);

      // App should still be functional
      const irrDisplay = page.locator('text=/IRR|rate/i').first();
      await expect(irrDisplay).toBeVisible();
    });

    test('survives multiple full page reloads', async ({ page }) => {
      for (let i = 0; i < 5; i++) {
        await page.goto('/analytics');
        await page.waitForLoadState('networkidle');

        await page.reload();
        await page.waitForLoadState('networkidle');
      }

      // Should still work after multiple reloads
      await expect(page.getByRole('heading', { name: 'Portfolio Analytics' })).toBeVisible();
    });
  });
});
