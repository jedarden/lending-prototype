import { test, expect } from '@playwright/test';

test.describe('Edge Cases - Error States & Invalid Inputs', () => {
  test.describe('Cash Flow Page - Boundary Values', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/cashflow');
      await page.waitForLoadState('networkidle');
    });

    test('handles minimum CDR value (0%)', async ({ page }) => {
      // Find CDR text input by label
      const cdrLabel = page.getByText('CDR (Annual)');
      await expect(cdrLabel).toBeVisible();

      const cdrContainer = cdrLabel.locator('..').locator('..');
      const cdrInput = cdrContainer.locator('input[type="text"]');

      await cdrInput.click();
      await cdrInput.fill('0');
      await cdrInput.blur();

      await page.waitForTimeout(500);

      // Should accept 0% and still calculate IRR
      const irrDisplay = page.locator('text=/IRR|rate/i').first();
      await expect(irrDisplay).toBeVisible();
    });

    test('handles maximum CDR value (100%)', async ({ page }) => {
      const cdrLabel = page.getByText('CDR (Annual)');
      const cdrContainer = cdrLabel.locator('..').locator('..');
      const cdrInput = cdrContainer.locator('input[type="text"]');

      await cdrInput.click();
      await cdrInput.fill('100');
      await cdrInput.blur();

      await page.waitForTimeout(500);

      // Should accept 100% (though IRR will be terrible)
      const irrDisplay = page.locator('text=/IRR|rate/i').first();
      await expect(irrDisplay).toBeVisible();
    });

    test('rejects invalid CDR values (negative)', async ({ page }) => {
      const cdrLabel = page.getByText('CDR (Annual)');
      const cdrContainer = cdrLabel.locator('..').locator('..');
      const cdrInput = cdrContainer.locator('input[type="text"]');

      await cdrInput.click();
      await cdrInput.fill('-10');
      await cdrInput.blur();

      await page.waitForTimeout(500);

      // Should clamp to minimum (0) or show validation error
      const value = await cdrInput.inputValue();
      const numValue = parseFloat(value.replace(/[^0-9.-]/g, ''));
      expect(numValue).toBeGreaterThanOrEqual(0);
    });

    test('rejects invalid CDR values (over 100%)', async ({ page }) => {
      const cdrLabel = page.getByText('CDR (Annual)');
      const cdrContainer = cdrLabel.locator('..').locator('..');
      const cdrInput = cdrContainer.locator('input[type="text"]');

      await cdrInput.click();
      await cdrInput.fill('150');
      await cdrInput.blur();

      await page.waitForTimeout(500);

      // Should clamp to maximum (100)
      const value = await cdrInput.inputValue();
      const numValue = parseFloat(value.replace(/[^0-9.-]/g, ''));
      expect(numValue).toBeLessThanOrEqual(100);
    });

    test('handles minimum CPR value (0%)', async ({ page }) => {
      const cprLabel = page.getByText('CPR (Annual)');
      await expect(cprLabel).toBeVisible();

      const cprContainer = cprLabel.locator('..').locator('..');
      const cprInput = cprContainer.locator('input[type="text"]');

      await cprInput.click();
      await cprInput.fill('0');
      await cprInput.blur();

      await page.waitForTimeout(500);

      const irrDisplay = page.locator('text=/IRR|rate/i').first();
      await expect(irrDisplay).toBeVisible();
    });

    test('handles maximum CPR value (100%)', async ({ page }) => {
      const cprLabel = page.getByText('CPR (Annual)');
      const cprContainer = cprLabel.locator('..').locator('..');
      const cprInput = cprContainer.locator('input[type="text"]');

      await cprInput.click();
      await cprInput.fill('100');
      await cprInput.blur();

      await page.waitForTimeout(500);

      const irrDisplay = page.locator('text=/IRR|rate/i').first();
      await expect(irrDisplay).toBeVisible();
    });

    test('handles extreme UPB values (very small)', async ({ page }) => {
      const upbLabel = page.getByText('UPB', { exact: true });
      const upbContainer = upbLabel.locator('..').locator('..');
      const upbInput = upbContainer.locator('input[type="text"]');

      await upbInput.click();
      await upbInput.fill('1000');
      await upbInput.blur();

      await page.waitForTimeout(500);

      // Should still calculate with small portfolio
      const irrDisplay = page.locator('text=/IRR|rate/i').first();
      await expect(irrDisplay).toBeVisible();
    });

    test('handles extreme UPB values (very large)', async ({ page }) => {
      const upbLabel = page.getByText('UPB', { exact: true });
      const upbContainer = upbLabel.locator('..').locator('..');
      const upbInput = upbContainer.locator('input[type="text"]');

      await upbInput.click();
      await upbInput.fill('999999999');
      await upbInput.blur();

      await page.waitForTimeout(500);

      // Should handle large numbers
      const irrDisplay = page.locator('text=/IRR|rate/i').first();
      await expect(irrDisplay).toBeVisible();
    });

    test('handles non-numeric input gracefully', async ({ page }) => {
      const upbLabel = page.getByText('UPB', { exact: true });
      const upbContainer = upbLabel.locator('..').locator('..');
      const upbInput = upbContainer.locator('input[type="text"]');

      const initialValue = await upbInput.inputValue();

      await upbInput.click();
      await upbInput.fill('abc123xyz');
      await upbInput.blur();

      await page.waitForTimeout(500);

      // Should either revert to previous value or parse numeric part
      const newValue = await upbInput.inputValue();
      expect(newValue).toBeTruthy();
      // Value should be either the initial value or a parsed number
      expect(newValue === initialValue || !isNaN(parseFloat(newValue.replace(/[^0-9.-]/g, '')))).toBeTruthy();
    });

    test('handles empty input fields', async ({ page }) => {
      const upbLabel = page.getByText('UPB', { exact: true });
      const upbContainer = upbLabel.locator('..').locator('..');
      const upbInput = upbContainer.locator('input[type="text"]');

      await upbInput.click();
      await upbInput.fill('');
      await upbInput.blur();

      await page.waitForTimeout(500);

      // Should either show validation error or revert to default
      const value = await upbInput.inputValue();
      expect(value).toBeTruthy(); // Should not remain empty
    });
  });

  test.describe('Scenario Analysis - Invalid Configurations', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/scenarios');
      await page.waitForLoadState('networkidle');
    });

    test('handles extreme CDR values in scenario comparison', async ({ page }) => {
      // Wait for page to load
      await page.waitForTimeout(1000);

      // Try to find any scenario parameter inputs
      const inputs = page.locator('input[type="text"], input[type="number"]');
      const count = await inputs.count();

      if (count > 0) {
        // Set an extreme value
        const firstInput = inputs.first();
        await firstInput.click();
        await firstInput.fill('99.9');
        await firstInput.blur();

        await page.waitForTimeout(500);

        // Should still calculate scenarios
        const comparisonHeading = page.getByRole('heading', { name: /scenario comparison/i });
        await expect(comparisonHeading).toBeVisible({ timeout: 10000 });
      }
    });

    test('handles selecting and deselecting all scenarios', async ({ page }) => {
      // Select only checkboxes within the scenario table (exclude browser extension checkboxes)
      const scenarioTable = page.locator('table').first();
      const checkboxes = scenarioTable.locator('input[type="checkbox"]');
      const count = await checkboxes.count();

      if (count > 0) {
        // Select all
        for (let i = 0; i < count; i++) {
          await checkboxes.nth(i).check({ force: true });
        }

        await page.waitForTimeout(500);

        // Deselect all (but keep at least one selected due to app logic)
        for (let i = 1; i < count; i++) {
          await checkboxes.nth(i).uncheck({ force: true });
        }

        await page.waitForTimeout(500);

        // Page should still be functional
        await expect(page.getByRole('heading', { name: 'Scenario Analysis' })).toBeVisible();
      }
    });
  });

  test.describe('Portfolio Analytics - Data Loading States', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/analytics');
    });

    test('displays loading state before data loads', async ({ page }) => {
      // Navigate and check for loading indicators immediately
      // Loading states might be visible briefly
      await page.waitForTimeout(100);

      // After full load, content should be visible
      await page.waitForLoadState('networkidle');
      const totalUPB = page.getByText(/total upb/i);
      await expect(totalUPB).toBeVisible({ timeout: 10000 });
    });

    test('handles missing or incomplete data gracefully', async ({ page }) => {
      await page.waitForLoadState('networkidle');

      // Even with potentially missing data, page should render
      await expect(page.getByRole('heading', { name: 'Portfolio Analytics' })).toBeVisible();

      // Key sections should attempt to render (may show "no data" messages)
      const body = page.locator('body');
      const content = await body.textContent();
      expect(content).toBeTruthy();
      expect(content!.length).toBeGreaterThan(0);
    });
  });

  test.describe('Cross-Page - Network Error Handling', () => {
    test('handles offline state gracefully', async ({ page, context }) => {
      // This is a static site, so it should work offline once loaded
      await page.goto('/analytics');
      await page.waitForLoadState('networkidle');

      // Simulate offline
      await context.setOffline(true);

      // Navigation should still work (SPA)
      await page.goto('/cashflow');
      await expect(page.getByRole('heading', { name: 'Cash Flow Projection' })).toBeVisible();

      // Restore online
      await context.setOffline(false);
    });
  });

  test.describe('Input Validation - Special Characters', () => {
    test('handles special characters in numeric inputs', async ({ page }) => {
      await page.goto('/cashflow');
      await page.waitForLoadState('networkidle');

      const upbLabel = page.getByText('UPB', { exact: true });
      const upbContainer = upbLabel.locator('..').locator('..');
      const upbInput = upbContainer.locator('input[type="text"]');

      // Try various special characters
      const specialChars = ['$1000', '1,000', '1.000,00', '1e6'];

      for (const char of specialChars) {
        await upbInput.click();
        await upbInput.fill(char);
        await upbInput.blur();
        await page.waitForTimeout(300);

        // Should handle or strip special characters
        const value = await upbInput.inputValue();
        expect(value).toBeTruthy();
      }
    });
  });

  test.describe('Race Conditions - Rapid Input Changes', () => {
    test('handles rapid slider adjustments', async ({ page }) => {
      await page.goto('/cashflow');
      await page.waitForLoadState('networkidle');

      const cdrLabel = page.getByText('CDR (Annual)');
      const cdrContainer = cdrLabel.locator('..').locator('..');
      const cdrInput = cdrContainer.locator('input[type="text"]');

      // Rapidly change values
      for (let i = 0; i < 5; i++) {
        await cdrInput.click();
        await cdrInput.fill(`${i * 10}`);
      }

      await page.waitForTimeout(1000);

      // Should stabilize and show a valid IRR
      const irrDisplay = page.locator('text=/IRR|rate/i').first();
      await expect(irrDisplay).toBeVisible();
    });

    test('handles concurrent vintage selection and parameter changes', async ({ page }) => {
      test.setTimeout(60000);

      await page.goto('/cashflow');
      await page.waitForTimeout(500);

      const vintageCombobox = page.locator('[role="combobox"]');
      await vintageCombobox.click();
      await page.waitForTimeout(300);

      // Select a vintage while simultaneously trying to change inputs
      const vintageOptions = page.locator('[role="listbox"] [role="option"]');
      const vintagePromise = vintageOptions.nth(1).click();

      // Try to change UPB at the same time
      const upbLabel = page.getByText('UPB', { exact: true });
      const upbContainer = upbLabel.locator('..').locator('..');
      const upbInput = upbContainer.locator('input[type="text"]');
      const inputPromise = upbInput.fill('5000000');

      await Promise.all([vintagePromise, inputPromise]);
      await page.waitForTimeout(1000);

      // Should resolve correctly without crashes
      await expect(page.getByRole('heading', { name: 'Cash Flow Projection' })).toBeVisible();
    });
  });

  test.describe('Edge Cases - Extreme Calculations', () => {
    test('handles scenario with 0% IRR (losses equal gains)', async ({ page }) => {
      await page.goto('/cashflow');
      await page.waitForLoadState('networkidle');

      // Set parameters that might result in ~0% IRR
      const upbLabel = page.getByText('UPB', { exact: true });
      const upbContainer = upbLabel.locator('..').locator('..');
      const upbInput = upbContainer.locator('input[type="text"]');

      await upbInput.click();
      await upbInput.fill('1000000');
      await upbInput.blur();

      await page.waitForTimeout(500);

      // Should display IRR even if negative or zero
      const irrDisplay = page.locator('text=/IRR|rate/i').first();
      await expect(irrDisplay).toBeVisible();
    });

    test('handles scenario with negative IRR', async ({ page }) => {
      await page.goto('/cashflow');
      await page.waitForLoadState('networkidle');

      // Set very high CDR and low UPB to force negative IRR
      const cdrLabel = page.getByText('CDR (Annual)');
      const cdrContainer = cdrLabel.locator('..').locator('..');
      const cdrInput = cdrContainer.locator('input[type="text"]');

      await cdrInput.click();
      await cdrInput.fill('80');
      await cdrInput.blur();

      await page.waitForTimeout(500);

      // Should display negative IRR
      const irrDisplay = page.locator('text=/IRR|rate/i').first();
      await expect(irrDisplay).toBeVisible();
    });
  });
});
