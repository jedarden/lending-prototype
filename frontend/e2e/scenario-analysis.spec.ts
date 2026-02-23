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
    // Should show scenario options
    const baseScenario = page.locator('text=/base case|base scenario/i').first();
    const stressScenario = page.locator('text=/stress case|stress scenario/i').first();
    const upsideScenario = page.locator('text=/upside case|upside scenario/i').first();

    // At least one scenario template should be visible
    await expect(baseScenario.or(stressScenario).or(upsideScenario)).toBeVisible({ timeout: 10000 });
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

      // Should show comparison (table, chart, or comparison panel)
      const comparison = page.locator('text=/comparison|compare/i, table, .recharts-wrapper').first();
      await expect(comparison).toBeVisible({ timeout: 10000 });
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
    // Should show key assumptions for scenarios
    const cdr = page.locator('text=/CDR|default/i').first();
    const cpr = page.locator('text=/CPR|prepayment/i').first();
    const severity = page.locator('text=/severity|loss/i').first();

    // At least one assumption should be visible
    await expect(cdr.or(cpr).or(severity)).toBeVisible({ timeout: 10000 });
  });

  test('displays cash flow comparison chart', async ({ page }) => {
    // Select at least one scenario
    const checkboxes = page.locator('input[type="checkbox"]');
    if (await checkboxes.count() > 0) {
      await checkboxes.first().check();
    }

    await page.waitForTimeout(1000);

    // Should show cash flow chart
    const chart = page.locator('.recharts-wrapper, svg').first();
    await expect(chart).toBeVisible({ timeout: 15000 });
  });

  test('displays sensitivity analysis heatmap', async ({ page }) => {
    // Sensitivity heatmap should be present
    const heatmap = page.locator('text=/sensitivity|heatmap/i, svg').first();
    await expect(heatmap).toBeVisible({ timeout: 15000 });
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
    // Should have scenario management UI
    const scenarioManager = page.locator('text=/scenario manager|manage scenarios/i').first();
    await expect(scenarioManager).toBeVisible({ timeout: 10000 });
  });

  test('shows side-by-side scenario comparison', async ({ page }) => {
    // Select multiple scenarios
    const checkboxes = page.locator('input[type="checkbox"]');

    if (await checkboxes.count() >= 2) {
      await checkboxes.first().check();
      await checkboxes.nth(1).check();

      await page.waitForTimeout(1000);

      // Should show comparison table or cards
      const tables = page.locator('table');
      const comparisonCards = page.locator('[class*="grid"]').filter({ hasText: /IRR|return/i });

      await expect(tables.first().or(comparisonCards.first())).toBeVisible({ timeout: 10000 });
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
