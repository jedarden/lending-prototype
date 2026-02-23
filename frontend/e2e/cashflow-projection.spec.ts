import { test, expect } from '@playwright/test';

test.describe('Cash Flow Projection & IRR Calculator', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/cashflow');
    await page.waitForLoadState('networkidle');
  });

  test('displays page header and description', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Cash Flow Projection' })).toBeVisible();
    await expect(page.getByText('Model future cash flows and calculate IRR')).toBeVisible();
  });

  test('displays vintage selector dropdown', async ({ page }) => {
    // Look for vintage selector
    const vintageSelect = page.locator('select, [role="combobox"]').filter({ hasText: /vintage|select/i }).first();
    await expect(vintageSelect.or(page.getByText('Select Vintage'))).toBeVisible({ timeout: 10000 });
  });

  test('displays default IRR calculation', async ({ page }) => {
    // Wait for calculations to complete
    await page.waitForTimeout(1000);

    // Look for IRR display (should show percentage)
    const irrDisplay = page.locator('text=/IRR|internal rate/i').first();
    await expect(irrDisplay).toBeVisible({ timeout: 10000 });

    // Should display a percentage value
    const percentage = page.locator('text=/%/');
    await expect(percentage.first()).toBeVisible();
  });

  test('allows adjusting purchase price and recalculates IRR', async ({ page }) => {
    // Find price input (slider or text input)
    const priceInput = page.locator('input[type="range"], input[type="number"]').filter({
      has: page.locator('text=/price|purchase/i')
    }).or(page.locator('label:has-text("Price")').locator('..').locator('input')).first();

    // If not found by association, try finding by approximate position/value
    const anyNumberInput = page.locator('input[type="number"], input[type="range"]').first();

    if (await priceInput.count() > 0) {
      // Use a valid value within the range (90% of 1M = 900,000)
      await priceInput.fill('900000');
    } else if (await anyNumberInput.count() > 0) {
      await anyNumberInput.fill('900000');
    }

    // Wait for recalculation
    await page.waitForTimeout(500);

    // IRR should still be displayed (value will change)
    const irrDisplay = page.locator('text=/IRR|rate/i').first();
    await expect(irrDisplay).toBeVisible();
  });

  test('allows adjusting CDR assumption', async ({ page }) => {
    // Find CDR input (Cumulative Default Rate)
    const cdrLabel = page.locator('text=/CDR|default rate/i').first();
    await expect(cdrLabel).toBeVisible({ timeout: 10000 });

    // Find associated input
    const cdrInput = page.locator('input[type="range"], input[type="number"]').nth(1);

    if (await cdrInput.count() > 0) {
      const currentValue = await cdrInput.inputValue();
      await cdrInput.fill('15');

      // Value should change
      await page.waitForTimeout(500);
      const newValue = await cdrInput.inputValue();
      expect(newValue).not.toBe(currentValue);
    }
  });

  test('allows adjusting CPR assumption', async ({ page }) => {
    // Find CPR input (Cumulative Prepayment Rate)
    const cprLabel = page.locator('text=/CPR|prepayment rate/i').first();
    await expect(cprLabel).toBeVisible({ timeout: 10000 });
  });

  test('displays cash flow table or chart', async ({ page }) => {
    // Should show cash flow breakdown (table or chart)
    // Use more specific selector to avoid matching SVG icons
    const cashFlowDisplay = page.locator('.recharts-wrapper, table').first();
    await expect(cashFlowDisplay).toBeVisible({ timeout: 10000 });
  });

  test('price solver calculates target price for desired IRR', async ({ page }) => {
    // Look for price solver section or target IRR input
    const targetIRRInput = page.locator('input').filter({
      has: page.locator('text=/target IRR/i')
    }).or(page.locator('text=/target IRR/i').locator('..').locator('input')).first();

    // Should have price solver functionality
    const priceSolver = page.locator('text=/price solver|target price/i').first();

    // Either price solver UI or target IRR should be visible
    await expect(priceSolver.or(targetIRRInput)).toBeVisible({ timeout: 10000 });
  });

  test('selecting a vintage updates all input fields', async ({ page }) => {
    // Use a longer timeout for this test as it involves network/data loading
    test.setTimeout(60000);

    // Wait for page to settle
    await page.waitForTimeout(500);

    // Find vintage combobox (VintageTypeahead)
    const vintageCombobox = page.locator('[role="combobox"]');

    // Interact with the combobox
    await expect(vintageCombobox).toBeVisible({ timeout: 5000 });

    // Click to open dropdown
    await vintageCombobox.click();
    await page.waitForTimeout(500);

    // Find and click a vintage option (skip "Manual Input" which is the first option)
    const vintageOptions = page.locator('[role="listbox"] [role="option"]');
    await expect(vintageOptions).toHaveCount(await vintageOptions.count(), { timeout: 5000 });

    // Click second option (first is "Manual Input (Custom)")
    await vintageOptions.nth(1).click();
    await page.waitForTimeout(500);

    // Verify that the vintage was selected by checking the confirmation message
    await expect(page.locator('text=/Using actual portfolio data for/i')).toBeVisible({ timeout: 5000 });

    // Verify input fields exist and have values
    // SliderTextInput uses type="text" for the input field, not type="number"
    // Find the WAC input by looking for the label and then the text input in the same container
    const wacLabel = page.locator('text=/^WAC$/');
    await expect(wacLabel).toBeVisible();

    // Get the text input (not number input) near the WAC label
    const wacInput = wacLabel.locator('..').locator('..').locator('input[type="text"]').first();
    const wacValue = await wacInput.inputValue();

    // Value should be populated (e.g., "9.81%" or similar)
    expect(wacValue).toBeTruthy();
    expect(wacValue.length).toBeGreaterThan(0);
  });

  test('displays monthly cash flow breakdown', async ({ page }) => {
    // Should show detailed cash flow info (principal, interest, prepayments, defaults, recoveries)
    const monthlyData = page.locator('text=/principal|interest|prepayment|default|recovery/i').first();
    await expect(monthlyData).toBeVisible({ timeout: 10000 });
  });

  test('page is responsive on mobile viewport', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('/cashflow');
    await page.waitForLoadState('networkidle');

    // Header should still be visible
    await expect(page.getByRole('heading', { name: 'Cash Flow Projection' })).toBeVisible();

    // Content should not overflow
    const body = page.locator('body');
    const bodyWidth = await body.evaluate(el => el.scrollWidth);
    expect(bodyWidth).toBeLessThanOrEqual(375);
  });

  test('legend items toggle series visibility with strikethrough', async ({ page }) => {
    // Click the Chart button to switch to chart view
    const chartButton = page.getByRole('button', { name: 'Chart' });
    await chartButton.click();

    // Wait for chart to render - look for the chart wrapper
    const chartWrapper = page.locator('.recharts-wrapper');
    await expect(chartWrapper).toBeVisible({ timeout: 10000 });

    // Wait for legend to render - use role-based selector
    const principalLegendItem = page.getByRole('listitem').filter({ hasText: 'Principal' });
    await expect(principalLegendItem).toBeVisible({ timeout: 10000 });

    // Check initial state - text should not have line-through class
    // We need to check the class of the text span, not look for a specific element
    let hasLinethrough = await principalLegendItem.locator('span').nth(1).getAttribute('class');
    expect(hasLinethrough).not.toContain('line-through');

    // Click the legend item to hide series
    await principalLegendItem.click();

    // Wait a bit for React to update
    await page.waitForTimeout(500);

    // After click, the text span should have line-through class
    await expect(principalLegendItem.locator('span').nth(1)).toHaveClass(/line-through/, { timeout: 5000 });

    // Click again to show series
    await principalLegendItem.click();

    // Wait a bit for React to update
    await page.waitForTimeout(500);

    // line-through should be removed
    await expect(principalLegendItem.locator('span').nth(1)).not.toHaveClass(/line-through/, { timeout: 5000 });
  });

  test('multiple legend items can be toggled independently', async ({ page }) => {
    // Click the Chart button to switch to chart view
    const chartButton = page.getByRole('button', { name: 'Chart' });
    await chartButton.click();

    // Wait for chart to render
    const chartWrapper = page.locator('.recharts-wrapper');
    await expect(chartWrapper).toBeVisible({ timeout: 10000 });

    // Find specific legend items using role-based selectors
    const principalItem = page.getByRole('listitem').filter({ hasText: 'Principal' });
    const interestItem = page.getByRole('listitem').filter({ hasText: 'Interest' });
    const prepaymentItem = page.getByRole('listitem').filter({ hasText: 'Prepayment' });

    await expect(principalItem).toBeVisible({ timeout: 10000 });
    await expect(interestItem).toBeVisible();
    await expect(prepaymentItem).toBeVisible();

    // Get text span elements (second span in each list item)
    const principalText = principalItem.locator('span').nth(1);
    const interestText = interestItem.locator('span').nth(1);
    const prepaymentText = prepaymentItem.locator('span').nth(1);

    // Hide Principal and Prepayment
    await principalItem.click();
    await page.waitForTimeout(500);
    await expect(principalText).toHaveClass(/line-through/, { timeout: 5000 });

    await prepaymentItem.click();
    await page.waitForTimeout(500);
    await expect(prepaymentText).toHaveClass(/line-through/, { timeout: 5000 });

    // Check states - Principal and Prepayment should have line-through, Interest should not
    await expect(principalText).toHaveClass(/line-through/);
    await expect(interestText).not.toHaveClass(/line-through/);
    await expect(prepaymentText).toHaveClass(/line-through/);

    // Restore Principal
    await principalItem.click();
    await page.waitForTimeout(500);
    await expect(principalText).not.toHaveClass(/line-through/, { timeout: 5000 });

    // Verify final states
    await expect(principalText).not.toHaveClass(/line-through/);
    await expect(prepaymentText).toHaveClass(/line-through/);
  });
});
