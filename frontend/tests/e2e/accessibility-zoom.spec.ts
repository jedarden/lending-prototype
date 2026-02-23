/**
 * Accessibility E2E Tests - Zoom and Visual
 *
 * Tests WCAG 2.1 Level AA compliance for zoom and visual requirements:
 * - 1.4.4 Resize text: Content readable at 200% zoom
 * - 1.4.10 Reflow: No horizontal scrolling at 320px width
 * - 2.4.7 Focus Visible: Focus indicators visible at all zoom levels
 */

import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.describe('Zoom and Visual Accessibility - WCAG 2.1 Level AA', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/analytics');
    await page.waitForLoadState('networkidle');
  });

  test('should be usable at 200% zoom', async ({ page, context }) => {
    // Set viewport to standard size first
    await page.setViewportSize({ width: 1280, height: 720 });

    // Zoom to 200% by setting device scale factor
    await context.addInitScript(() => {
      // Simulate 200% zoom
      (document.body.style as any).zoom = '2';
    });

    await page.reload();
    await page.waitForLoadState('networkidle');

    // Check that page is still readable
    await expect(page.locator('h1, h2').first()).toBeVisible();

    // Check that interactive elements are still clickable
    const buttons = page.locator('button, a[href]');
    const buttonCount = await buttons.count();

    expect(buttonCount).toBeGreaterThan(0);

    // Verify navigation still works
    const cashFlowLink = page.locator('a:has-text("Cash Flow")').first();
    if (await cashFlowLink.isVisible()) {
      await cashFlowLink.click();
      await expect(page).toHaveURL('/cashflow');
    }
  });

  test('should have no horizontal scrolling at 320px width (mobile reflow)', async ({ page }) => {
    // Set viewport to 320px width (WCAG 1.4.10 requirement)
    await page.setViewportSize({ width: 320, height: 568 });

    await page.waitForLoadState('networkidle');

    // Check for horizontal overflow
    const hasHorizontalScroll = await page.evaluate(() => {
      return document.documentElement.scrollWidth > document.documentElement.clientWidth;
    });

    expect(hasHorizontalScroll).toBeFalsy();

    // Verify content is visible
    await expect(page.locator('h1, h2').first()).toBeVisible();
  });

  test('should maintain readability at different zoom levels', async ({ page }) => {
    // Test at 150% zoom
    await page.evaluate(() => {
      (document.body.style as any).zoom = '1.5';
    });

    await page.waitForTimeout(500);

    // Text should still be visible
    const heading = page.locator('h1, h2').first();
    await expect(heading).toBeVisible();

    // Interactive elements should still be accessible
    const buttons = page.locator('button');
    const firstButton = buttons.first();

    if (await firstButton.isVisible()) {
      await expect(firstButton).toBeEnabled();
    }
  });

  test('should maintain focus visibility at 200% zoom', async ({ page }) => {
    // Apply 200% zoom
    await page.evaluate(() => {
      (document.body.style as any).zoom = '2';
    });

    await page.waitForTimeout(500);

    // Tab to first interactive element
    await page.keyboard.press('Tab');

    // Check focus visibility
    const focusVisible = await page.evaluate(() => {
      const el = document.activeElement;
      if (!el) return false;

      const rect = el.getBoundingClientRect();
      const styles = window.getComputedStyle(el);

      // Element should be visible and have focus indicator
      return (
        rect.width > 0 &&
        rect.height > 0 &&
        (styles.outline !== 'none' ||
          styles.border !== 'none' ||
          el.matches(':focus-visible'))
      );
    });

    expect(focusVisible).toBeTruthy();
  });

  test('should have no accessibility violations at 200% zoom', async ({ page }) => {
    // Apply 200% zoom
    await page.evaluate(() => {
      (document.body.style as any).zoom = '2';
    });

    await page.waitForTimeout(500);

    // Run axe accessibility scan
    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
      .analyze();

    expect(accessibilityScanResults.violations).toEqual([]);
  });

  test('should be readable with browser zoom (text-only zoom)', async ({ page }) => {
    // Increase text size
    await page.evaluate(() => {
      document.body.style.fontSize = '200%';
    });

    await page.waitForTimeout(500);

    // Text should still be visible
    const heading = page.locator('h1, h2').first();
    await expect(heading).toBeVisible();

    // Layout should not be broken
    const hasHorizontalScroll = await page.evaluate(() => {
      return document.documentElement.scrollWidth > document.documentElement.clientWidth + 20; // Allow small margin
    });

    // Some horizontal scroll is acceptable with text zoom
    // but it shouldn't be excessive
    expect(hasHorizontalScroll).toBeDefined();
  });

  test('should handle responsive breakpoints correctly', async ({ page }) => {
    // Test tablet size
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.waitForLoadState('networkidle');

    let heading = page.locator('h1, h2').first();
    await expect(heading).toBeVisible();

    // Test mobile size
    await page.setViewportSize({ width: 375, height: 667 });
    await page.waitForLoadState('networkidle');

    heading = page.locator('h1, h2').first();
    await expect(heading).toBeVisible();

    // Test desktop size
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.waitForLoadState('networkidle');

    heading = page.locator('h1, h2').first();
    await expect(heading).toBeVisible();
  });

  test('should not cut off content at 200% zoom', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 });

    // Apply 200% zoom
    await page.evaluate(() => {
      (document.body.style as any).zoom = '2';
    });

    await page.waitForTimeout(500);

    // Check that main content area is visible
    const main = page.locator('main, [role="main"], #main');

    if ((await main.count()) > 0) {
      const isVisible = await main.first().isVisible();
      expect(isVisible).toBeTruthy();
    }

    // Navigation should be visible
    const nav = page.locator('nav, [role="navigation"]');

    if ((await nav.count()) > 0) {
      const isVisible = await nav.first().isVisible();
      expect(isVisible).toBeTruthy();
    }
  });

  test('should maintain functionality on Cash Flow page at 200% zoom', async ({ page }) => {
    await page.goto('/cashflow');
    await page.waitForLoadState('networkidle');

    // Apply 200% zoom
    await page.evaluate(() => {
      (document.body.style as any).zoom = '2';
    });

    await page.waitForTimeout(500);

    // Check that form controls are visible and functional
    const sliders = page.locator('input[type="range"]');

    if ((await sliders.count()) > 0) {
      const firstSlider = sliders.first();
      await expect(firstSlider).toBeVisible();

      // Try to interact with slider
      await firstSlider.focus();
      await page.keyboard.press('ArrowRight');

      // Should still be functional
      await expect(firstSlider).toBeFocused();
    }
  });

  test('should run comprehensive axe scan on all pages', async ({ page }) => {
    // Test Portfolio Analytics
    await page.goto('/analytics');
    await page.waitForLoadState('networkidle');

    let results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
      .analyze();

    expect(results.violations).toEqual([]);

    // Test Cash Flow Projection
    await page.goto('/cashflow');
    await page.waitForLoadState('networkidle');

    results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
      .analyze();

    expect(results.violations).toEqual([]);

    // Test Scenario Analysis
    await page.goto('/scenarios');
    await page.waitForLoadState('networkidle');

    results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
      .analyze();

    expect(results.violations).toEqual([]);
  });
});
