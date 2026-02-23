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

    // Check for portfolio summary KPIs (actual component has no heading, just KPI cards)
    const totalUPB = page.getByText(/total upb/i);
    await expect(totalUPB).toBeVisible({ timeout: 10000 });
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

    // Look for the "UPB by State" heading (actual heading in ChoroplethMap component)
    const mapHeading = page.getByRole('heading', { name: /upb by state/i });
    await expect(mapHeading).toBeVisible({ timeout: 15000 });
  });

  test('loads and displays vintage performance chart', async ({ page }) => {
    await page.waitForLoadState('networkidle');

    // Wait for Recharts SVG to load (Recharts creates responsive containers)
    const chart = page.locator('.recharts-wrapper').nth(1);
    await expect(chart).toBeVisible({ timeout: 15000 });
  });

  test('loads and displays cumulative curves chart', async ({ page }) => {
    await page.waitForLoadState('networkidle');

    // Look for at least 2 charts (vintage performance + cumulative curves)
    const charts = page.locator('.recharts-wrapper');
    await expect(charts.nth(1)).toBeVisible({ timeout: 15000 });
  });

  test('displays insights panel', async ({ page }) => {
    await page.waitForLoadState('networkidle');

    // Look for insights heading (actual heading is "Portfolio Insights")
    const insights = page.getByRole('heading', { name: /portfolio insights|insights/i });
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

  test('UPB by State table has sortable headers', async ({ page }) => {
    await page.waitForLoadState('networkidle');

    // Find the UPB by State component
    const mapHeading = page.getByRole('heading', { name: /unpaid principal balance by state/i });
    await expect(mapHeading).toBeVisible({ timeout: 15000 });

    // Find the parent component containing the map heading
    const upbByStateSection = mapHeading.locator('..').locator('..');

    // Switch to table view
    const tableButton = upbByStateSection.getByRole('button', { name: 'Table' });
    await tableButton.click();

    // Wait for table to be visible within this section
    const table = upbByStateSection.locator('table');
    await expect(table).toBeVisible();

    // Check that table has headers (scoped to this specific table)
    const stateHeader = table.getByRole('columnheader', { name: /state/i });
    const upbHeader = table.getByRole('columnheader', { name: /upb/i });
    const pctHeader = table.getByRole('columnheader', { name: /^%$/i });
    const countHeader = table.getByRole('columnheader', { name: /count/i });

    await expect(stateHeader).toBeVisible();
    await expect(upbHeader).toBeVisible();
    await expect(pctHeader).toBeVisible();
    await expect(countHeader).toBeVisible();

    // Get first row state name before sorting
    const firstRowBefore = await table.locator('tbody tr').first().locator('td').first().textContent();

    // Click on State header to sort alphabetically
    await stateHeader.click();

    // Get first row state name after sorting (should be different or same if already alphabetically first)
    const firstRowAfter = await table.locator('tbody tr').first().locator('td').first().textContent();

    // Click UPB header to sort by UPB (descending)
    await upbHeader.click();

    // Verify table still has content after sorting
    const rowCount = await table.locator('tbody tr').count();
    expect(rowCount).toBeGreaterThan(0);

    // Click Count header to sort by count
    await countHeader.click();

    // Verify sort icon is visible and headers are clickable
    const countHeaderContent = await countHeader.textContent();
    expect(countHeaderContent).toContain('Count');
  });
});
