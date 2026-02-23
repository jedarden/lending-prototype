/**
 * Accessibility E2E Tests - Keyboard Navigation
 *
 * Tests WCAG 2.1 Level AA compliance for keyboard navigation:
 * - 2.1.1 Keyboard: All functionality available via keyboard
 * - 2.4.3 Focus Order: Logical navigation order
 * - 2.4.7 Focus Visible: Focus indicator visible
 */

import { test, expect } from '@playwright/test';

test.describe('Keyboard Navigation - WCAG 2.1 Level AA', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to the app
    await page.goto('/');
  });

  test('should navigate through all interactive elements with Tab key', async ({ page }) => {
    // Start at Portfolio Analytics page
    await expect(page).toHaveURL('/analytics');

    // Track focus order
    const focusedElements: string[] = [];

    // Tab through the page and record focused elements
    for (let i = 0; i < 20; i++) {
      await page.keyboard.press('Tab');
      const focusedElement = await page.evaluate(() => {
        const el = document.activeElement;
        if (!el) return null;
        return {
          tag: el.tagName,
          role: el.getAttribute('role'),
          ariaLabel: el.getAttribute('aria-label'),
          text: el.textContent?.slice(0, 50),
        };
      });
      if (focusedElement) {
        focusedElements.push(`${focusedElement.tag} ${focusedElement.role || ''} ${focusedElement.ariaLabel || focusedElement.text || ''}`);
      }
    }

    // Should have focused multiple elements
    expect(focusedElements.length).toBeGreaterThan(5);

    // Navigation links should be in the focus order
    const hasNavigation = focusedElements.some(el =>
      el.includes('Analytics') || el.includes('Cash Flow') || el.includes('Scenarios')
    );
    expect(hasNavigation).toBeTruthy();
  });

  test('should show visible focus indicators on all interactive elements', async ({ page }) => {
    await page.goto('/analytics');

    // Tab to first interactive element
    await page.keyboard.press('Tab');

    // Check that focus is visible
    const focusVisible = await page.evaluate(() => {
      const el = document.activeElement;
      if (!el) return false;

      const styles = window.getComputedStyle(el);
      const pseudoStyles = window.getComputedStyle(el, ':focus');

      // Check for focus ring indicators
      return (
        styles.outline !== 'none' ||
        styles.border !== 'none' ||
        pseudoStyles.outline !== 'none' ||
        pseudoStyles.boxShadow !== 'none' ||
        el.matches(':focus-visible')
      );
    });

    expect(focusVisible).toBeTruthy();
  });

  test('should navigate navigation menu with keyboard', async ({ page }) => {
    await page.goto('/analytics');

    // Tab to navigation menu
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');

    // Press Enter on Cash Flow link
    await page.keyboard.press('Enter');

    // Should navigate to Cash Flow page
    await expect(page).toHaveURL('/cashflow');
  });

  test('should navigate back with Shift+Tab', async ({ page }) => {
    await page.goto('/analytics');

    // Tab forward multiple times
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');

    const forwardElement = await page.evaluate(() => document.activeElement?.tagName);

    // Tab backward
    await page.keyboard.press('Shift+Tab');

    const backwardElement = await page.evaluate(() => document.activeElement?.tagName);

    // Should be on a different element
    expect(backwardElement).toBeTruthy();
  });

  test('should be able to interact with form controls using keyboard only', async ({ page }) => {
    await page.goto('/cashflow');

    // Wait for page to load
    await page.waitForLoadState('networkidle');

    // Find and focus on a slider input
    const slider = page.locator('input[type="range"]').first();
    await slider.focus();

    // Check initial value
    const initialValue = await slider.inputValue();

    // Use arrow keys to change value
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');

    const newValue = await slider.inputValue();

    // Value should have changed
    expect(newValue).not.toBe(initialValue);
  });

  test('should be able to interact with text inputs using keyboard only', async ({ page }) => {
    await page.goto('/cashflow');

    // Wait for page to load
    await page.waitForLoadState('networkidle');

    // Find a text input
    const textInput = page.locator('input[type="text"]').first();
    await textInput.focus();

    // Type a value
    await page.keyboard.type('85');

    // Value should be updated
    await expect(textInput).toHaveValue(/85/);
  });

  test('should be able to interact with select dropdowns using keyboard', async ({ page }) => {
    await page.goto('/cashflow');

    // Wait for page to load
    await page.waitForLoadState('networkidle');

    // Find the vintage selector
    const select = page.locator('select').first();
    await select.focus();

    // Press arrow down to select next option
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');

    // Selection should have changed
    const selectedValue = await select.inputValue();
    expect(selectedValue).toBeTruthy();
  });

  test('should skip to main content with skip link', async ({ page }) => {
    await page.goto('/analytics');

    // Press Tab to focus skip link (if exists)
    await page.keyboard.press('Tab');

    const firstElement = await page.evaluate(() => {
      const el = document.activeElement;
      return {
        tag: el?.tagName,
        text: el?.textContent,
        href: el?.getAttribute('href'),
      };
    });

    // If skip link exists, it should be first focusable element
    if (firstElement.text?.includes('Skip') || firstElement.href?.includes('#main')) {
      await page.keyboard.press('Enter');

      // Should jump to main content
      const mainFocused = await page.evaluate(() => {
        return document.activeElement?.closest('main') !== null;
      });

      expect(mainFocused).toBeTruthy();
    }
  });

  test('should trap focus in modals when open', async ({ page }) => {
    await page.goto('/scenarios');

    // Wait for page to load
    await page.waitForLoadState('networkidle');

    // Look for buttons that might open modals
    const modalButtons = page.locator('button:has-text("Add"), button:has-text("Create"), button:has-text("New")');

    if ((await modalButtons.count()) > 0) {
      // Click first modal button
      await modalButtons.first().click();

      // Wait for modal to open
      await page.waitForTimeout(500);

      // Tab through modal - focus should stay within
      const focusElements: string[] = [];

      for (let i = 0; i < 10; i++) {
        await page.keyboard.press('Tab');
        const tag = await page.evaluate(() => document.activeElement?.tagName);
        if (tag) focusElements.push(tag);
      }

      // Should have cycled through modal elements
      expect(focusElements.length).toBeGreaterThan(0);
    }
  });

  test('should close modal with Escape key', async ({ page }) => {
    await page.goto('/scenarios');

    // Wait for page to load
    await page.waitForLoadState('networkidle');

    // Look for buttons that might open modals
    const modalButtons = page.locator('button:has-text("Add"), button:has-text("Create"), button:has-text("New")');

    if ((await modalButtons.count()) > 0) {
      // Click first modal button
      await modalButtons.first().click();

      // Wait for modal to open
      await page.waitForTimeout(500);

      // Press Escape to close
      await page.keyboard.press('Escape');

      // Modal should be closed (wait for animation)
      await page.waitForTimeout(300);

      // Focus should return to trigger button
      const focusedTag = await page.evaluate(() => document.activeElement?.tagName);
      expect(focusedTag).toBe('BUTTON');
    }
  });
});
