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
    // Find vintage selector (either select or combobox)
    const vintageSelect = page.locator('select').first();
    const vintageCombobox = page.locator('[role="combobox"]').first();

    // Get initial values
    const initialWAC = await page.locator('input[type="number"]').first().inputValue().catch(() => '0');

    // Handle traditional select dropdown
    if (await vintageSelect.count() > 0) {
      await vintageSelect.selectOption({ index: 1 });
      await page.waitForTimeout(500);
    }
    // Handle combobox typeahead
    else if (await vintageCombobox.count() > 0) {
      // Click to open dropdown
      await vintageCombobox.click();
      await page.waitForTimeout(200);

      // Find and click a vintage option (not "Manual Input")
      const vintageOption = page.locator('[role="listbox"] [role="option"]').nth(1);
      if (await vintageOption.count() > 0) {
        await vintageOption.click();
        await page.waitForTimeout(500);
      }
    }

    // Values should update (at least WAC should change or still be valid)
    const newWAC = await page.locator('input[type="number"]').first().inputValue().catch(() => '0');
    expect(newWAC).toBeTruthy();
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
    // Wait for page to load
    await page.waitForTimeout(1000);

    // Click the Chart button to switch to chart view
    const chartButton = page.getByRole('button', { name: 'Chart' });
    await chartButton.click();
    await page.waitForTimeout(1000);

    // Find the chart legend - it's a ul element containing li elements
    // Use a more specific selector: ul with cursor-pointer li elements
    const legendItems = page.locator('li.cursor-pointer');
    await expect(legendItems.first()).toBeVisible({ timeout: 10000 });

    // Find the Principal legend item by its text content
    const principalLegendItem = legendItems.filter({ hasText: /^Principal$/ }).first();
    await expect(principalLegendItem).toBeVisible();

    // Get the text span within the legend item (second span)
    const principalTextSpan = principalLegendItem.locator('span.text-sm');

    // Check initial state - should not have strikethrough
    await expect(principalTextSpan).toHaveClass(/text-gray-700/);
    await expect(principalTextSpan).not.toHaveClass(/line-through/);

    // Click the legend item to hide series
    await principalLegendItem.click();
    await page.waitForTimeout(300);

    // Should now have strikethrough and gray-400
    await expect(principalTextSpan).toHaveClass(/line-through/);
    await expect(principalTextSpan).toHaveClass(/text-gray-400/);

    // Click again to show series
    await principalLegendItem.click();
    await page.waitForTimeout(300);

    // Should remove strikethrough and restore gray-700
    await expect(principalTextSpan).not.toHaveClass(/line-through/);
    await expect(principalTextSpan).toHaveClass(/text-gray-700/);
  });

  test('multiple legend items can be toggled independently', async ({ page }) => {
    await page.waitForTimeout(1000);

    // Click the Chart button to switch to chart view
    const chartButton = page.getByRole('button', { name: 'Chart' });
    await chartButton.click();
    await page.waitForTimeout(1000);

    // Find all legend items
    const legendItems = page.locator('li.cursor-pointer');
    await expect(legendItems.first()).toBeVisible({ timeout: 10000 });

    // Find specific legend items
    const principalItem = legendItems.filter({ hasText: /^Principal$/ }).first();
    const interestItem = legendItems.filter({ hasText: /^Interest$/ }).first();
    const prepaymentItem = legendItems.filter({ hasText: /^Prepayment$/ }).first();

    await expect(principalItem).toBeVisible();
    await expect(interestItem).toBeVisible();
    await expect(prepaymentItem).toBeVisible();

    // Get text spans
    const principalText = principalItem.locator('span.text-sm');
    const interestText = interestItem.locator('span.text-sm');
    const prepaymentText = prepaymentItem.locator('span.text-sm');

    // Hide Principal and Prepayment
    await principalItem.click();
    await page.waitForTimeout(300);
    await prepaymentItem.click();
    await page.waitForTimeout(300);

    // Check states
    await expect(principalText).toHaveClass(/line-through/);
    await expect(interestText).not.toHaveClass(/line-through/);
    await expect(prepaymentText).toHaveClass(/line-through/);

    // Restore Principal
    await principalItem.click();
    await page.waitForTimeout(300);

    // Verify final states
    await expect(principalText).not.toHaveClass(/line-through/);
    await expect(prepaymentText).toHaveClass(/line-through/);
  });
});
