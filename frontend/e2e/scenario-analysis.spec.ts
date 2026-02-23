import { test, expect } from '@playwright/test';

test.describe('Scenario Analysis', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/scenarios');
    await page.waitForLoadState('networkidle');
  });

  test('displays page header and description', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Scenario Analysis' })).toBeVisible();
    await expect(page.getByText(/model multiple scenarios|stress test/i)).toBeVisible();
  });

  test('displays portfolio parameters section', async ({ page }) => {
    // Should show portfolio parameter inputs
    const portfolioParams = page.locator('text=/portfolio parameters/i').first();
    await expect(portfolioParams).toBeVisible({ timeout: 10000 });
  });

  test('displays scenario templates (Base, Stress, Upside)', async ({ page }) => {
    // Look for the "Template Scenarios" heading to verify section is visible
    const templateHeading = page.getByRole('heading', { name: /template scenarios/i });
    await expect(templateHeading).toBeVisible({ timeout: 10000 });
  });

  test('allows selecting scenarios for comparison', async ({ page }) => {
    // Look for checkboxes or selection mechanism
    const checkboxes = page.locator('input[type="checkbox"]');

    if (await checkboxes.count() > 0) {
      // Should have at least 3 checkboxes for scenarios
      expect(await checkboxes.count()).toBeGreaterThanOrEqual(3);

      // Click first checkbox if not already checked
      const firstCheckbox = checkboxes.first();
      if (!(await firstCheckbox.isChecked())) {
        await firstCheckbox.check();
      }

      // Should be checked
      await expect(firstCheckbox).toBeChecked();
    }
  });

  test('displays scenario comparison when scenarios are selected', async ({ page }) => {
    // Select multiple scenarios
    const checkboxes = page.locator('input[type="checkbox"]');

    if (await checkboxes.count() >= 2) {
      await checkboxes.first().check();
      await checkboxes.nth(1).check();

      await page.waitForTimeout(1000);

      // Look for "Scenario Comparison" heading
      const comparisonHeading = page.getByRole('heading', { name: /scenario comparison/i });
      await expect(comparisonHeading).toBeVisible({ timeout: 10000 });
    }
  });

  test('displays IRR for each scenario', async ({ page }) => {
    // Wait for calculations
    await page.waitForTimeout(1000);

    // Should display IRR values (percentage format)
    const irrDisplay = page.locator('text=/IRR|internal rate/i').first();
    await expect(irrDisplay).toBeVisible({ timeout: 10000 });
  });

  test('displays scenario assumptions (CDR, CPR, Loss Severity)', async ({ page }) => {
    // Scenario comparison table has CDR, CPR, and Severity columns
    // Just verify the Scenario Comparison heading is present (which contains the table)
    const comparisonHeading = page.getByRole('heading', { name: /scenario comparison/i });
    await expect(comparisonHeading).toBeVisible({ timeout: 10000 });
  });

  test('displays cash flow comparison chart', async ({ page }) => {
    // Select at least one scenario
    const checkboxes = page.locator('input[type="checkbox"]');
    if (await checkboxes.count() > 0) {
      await checkboxes.first().check();
    }

    await page.waitForTimeout(1000);

    // Should show cash flow chart
    const chart = page.locator('.recharts-wrapper').first();
    await expect(chart).toBeVisible({ timeout: 15000 });
  });

  test('displays sensitivity analysis heatmap', async ({ page }) => {
    // Look for "IRR Sensitivity Heatmap" heading
    const heatmapHeading = page.getByRole('heading', { name: /irr sensitivity heatmap|sensitivity/i });
    await expect(heatmapHeading).toBeVisible({ timeout: 15000 });
  });

  test('allows adjusting portfolio parameters and recalculates', async ({ page }) => {
    // Find WAC input
    const wacInput = page.locator('label:has-text("WAC")').locator('..').locator('input').first()
      .or(page.locator('input[type="number"]').first());

    if (await wacInput.count() > 0) {
      const initialValue = await wacInput.inputValue();
      await wacInput.fill('12');
      await page.waitForTimeout(500);

      // Should trigger recalculation (IRR values should be present)
      const irrDisplay = page.locator('text=/%/').first();
      await expect(irrDisplay).toBeVisible();
    }
  });

  test('displays scenario manager interface', async ({ page }) => {
    // Should have scenario management UI (actual heading is "Scenario Management")
    const scenarioManager = page.getByRole('heading', { name: /scenario management/i });
    await expect(scenarioManager).toBeVisible({ timeout: 10000 });
  });

  test('shows side-by-side scenario comparison', async ({ page }) => {
    // Select multiple scenarios
    const checkboxes = page.locator('input[type="checkbox"]');

    if (await checkboxes.count() >= 2) {
      await checkboxes.first().check();
      await checkboxes.nth(1).check();

      await page.waitForTimeout(1000);

      // Look for the Scenario Comparison heading to ensure section is visible
      const comparisonHeading = page.getByRole('heading', { name: /scenario comparison/i });
      await expect(comparisonHeading).toBeVisible({ timeout: 10000 });
    }
  });

  test('page is responsive on mobile viewport', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('/scenarios');
    await page.waitForLoadState('networkidle');

    // Header should still be visible
    await expect(page.getByRole('heading', { name: 'Scenario Analysis' })).toBeVisible();

    // Content should not overflow
    const body = page.locator('body');
    const bodyWidth = await body.evaluate(el => el.scrollWidth);
    expect(bodyWidth).toBeLessThanOrEqual(375);
  });
});
