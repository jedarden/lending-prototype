import { test, expect } from '@playwright/test';

test.describe('Portfolio Analytics Page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/analytics');
  });

  test('displays page header and description', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Portfolio Analytics' })).toBeVisible();
    await expect(page.getByText('Overview of portfolio composition, credit metrics, and performance')).toBeVisible();
  });

  test('loads and displays portfolio summary', async ({ page }) => {
    // Wait for loading to complete and content to be visible
    await page.waitForLoadState('networkidle');

    // Check for portfolio summary section
    const summarySection = page.locator('text=Portfolio Summary').first();
    await expect(summarySection).toBeVisible({ timeout: 10000 });
  });

  test('displays credit metrics card with key metrics', async ({ page }) => {
    // Wait for data to load
    await page.waitForLoadState('networkidle');

    // Credit metrics should include WAC, WAM, WALA, FICO, DTI
    // Look for common credit metric labels
    const metricsCard = page.locator('text=Credit Metrics').first();
    await expect(metricsCard).toBeVisible({ timeout: 10000 });

    // Check for at least one metric value (they should be numbers)
    const metrics = page.getByText(/WAC|WAM|FICO|DTI/);
    await expect(metrics.first()).toBeVisible();
  });

  test('displays stratification table', async ({ page }) => {
    await page.waitForLoadState('networkidle');

    // Look for stratification section or table
    const stratification = page.locator('text=Stratification').or(page.locator('table')).first();
    await expect(stratification).toBeVisible({ timeout: 10000 });
  });

  test('loads and displays geographic heatmap', async ({ page }) => {
    await page.waitForLoadState('networkidle');

    // Wait for map to load (SVG element from react-simple-maps)
    // Look for the geographic map container or text instead of just any SVG
    const mapContainer = page.locator('text=/geographic|state|map/i').first();
    await expect(mapContainer).toBeVisible({ timeout: 15000 });
  });

  test('loads and displays vintage performance chart', async ({ page }) => {
    await page.waitForLoadState('networkidle');

    // Wait for Recharts SVG to load (Recharts creates responsive containers)
    const chart = page.locator('.recharts-wrapper').nth(1);
    await expect(chart).toBeVisible({ timeout: 15000 });
  });

  test('loads and displays cumulative curves chart', async ({ page }) => {
    await page.waitForLoadState('networkidle');

    // Multiple charts should be present
    const charts = page.locator('.recharts-wrapper');
    await expect(charts.nth(2)).toBeVisible({ timeout: 15000 });
  });

  test('displays insights panel', async ({ page }) => {
    await page.waitForLoadState('networkidle');

    // Look for insights section
    const insights = page.locator('text=Portfolio Insights, text=Insights').first();
    await expect(insights).toBeVisible({ timeout: 10000 });
  });

  test('page is responsive on mobile viewport', async ({ page }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('/analytics');
    await page.waitForLoadState('networkidle');

    // Header should still be visible
    await expect(page.getByRole('heading', { name: 'Portfolio Analytics' })).toBeVisible();

    // Content should not overflow
    const body = page.locator('body');
    const bodyWidth = await body.evaluate(el => el.scrollWidth);
    expect(bodyWidth).toBeLessThanOrEqual(375);
  });

  test('navigation to other pages works', async ({ page }) => {
    await page.waitForLoadState('networkidle');

    // Find and click Cash Flow link (could be in nav or sidebar)
    const cashFlowLink = page.getByRole('link', { name: /cash flow/i });
    await cashFlowLink.click();

    // Should navigate to cash flow page
    await expect(page).toHaveURL(/\/cashflow/);
    await expect(page.getByRole('heading', { name: /cash flow projection/i })).toBeVisible();
  });
});
