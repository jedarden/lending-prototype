import { test, expect } from '@playwright/test';

/**
 * PWA Offline Functionality E2E Tests
 *
 * Tests the Progressive Web App offline capabilities including:
 * - Service worker registration
 * - Offline page fallback
 * - Cache functionality
 * - Install prompt eligibility
 */

test.describe('PWA Offline Functionality', () => {
  test('should register service worker', async ({ page }) => {
    await page.goto('/');

    // Wait for page to load
    await page.waitForLoadState('networkidle');

    // Check if service worker is registered
    const swRegistered = await page.evaluate(async () => {
      if ('serviceWorker' in navigator) {
        const registration = await navigator.serviceWorker.getRegistration();
        return registration !== undefined;
      }
      return false;
    });

    expect(swRegistered).toBe(true);
  });

  test('should show offline page content', async ({ page }) => {
    // Visit the offline page directly to test its content
    await page.goto('/offline');

    // Check for offline page content
    await expect(page.getByText("You're Offline")).toBeVisible();
    await expect(page.getByText('It looks like you\'ve lost your internet connection')).toBeVisible();
    await expect(page.getByRole('button', { name: /try again/i })).toBeVisible();

    // Check for the available offline message
    await expect(page.getByText(/available offline/i)).toBeVisible();
    await expect(page.getByText(/previously viewed portfolio analytics/i)).toBeVisible();
  });

  test('should have service worker that caches pages', async ({ page }) => {
    // Visit analytics page
    await page.goto('/analytics');
    await page.waitForLoadState('networkidle');

    // Wait for service worker to cache the page
    await page.waitForTimeout(2000);

    // Check if the page is cached by the service worker
    const isCached = await page.evaluate(async () => {
      const cacheNames = await caches.keys();
      for (const cacheName of cacheNames) {
        const cache = await caches.open(cacheName);
        const requests = await cache.keys();
        for (const request of requests) {
          // Check if the main page or its assets are cached
          if (request.url.includes('analytics') || request.url.includes('index.html')) {
            return true;
          }
        }
      }
      return false;
    });

    expect(isCached).toBe(true);
  });

  test('should cache JSON data files', async ({ page }) => {
    // Visit analytics page to trigger data loading
    await page.goto('/analytics');
    await page.waitForLoadState('networkidle');

    // Wait for data to load
    await page.waitForTimeout(2000);

    // Check if JSON files are cached
    const cachedJsonFiles = await page.evaluate(async () => {
      const cacheNames = await caches.keys();
      let jsonCount = 0;

      for (const cacheName of cacheNames) {
        const cache = await caches.open(cacheName);
        const requests = await cache.keys();
        for (const request of requests) {
          if (request.url.includes('.json')) {
            jsonCount++;
          }
        }
      }

      return jsonCount;
    });

    // Should have cached some JSON files
    expect(cachedJsonFiles).toBeGreaterThan(0);
  });

  test('should have valid web app manifest', async ({ page }) => {
    await page.goto('/');

    // Check manifest link in head
    const manifestLink = page.locator('link[rel="manifest"]');
    await expect(manifestLink).toHaveCount(1);

    // Get manifest URL
    const manifestHref = await manifestLink.getAttribute('href');
    expect(manifestHref).toBeTruthy();

    // Fetch and validate manifest content
    const manifestResponse = await page.request.get(manifestHref!);
    expect(manifestResponse.ok()).toBe(true);

    const manifest = await manifestResponse.json();

    // Validate manifest structure
    expect(manifest).toHaveProperty('name');
    expect(manifest).toHaveProperty('short_name');
    expect(manifest).toHaveProperty('description');
    expect(manifest).toHaveProperty('icons');
    expect(manifest.display).toBe('standalone');
    expect(manifest.start_url).toBe('/');

    // Validate icons
    expect(Array.isArray(manifest.icons)).toBe(true);
    expect(manifest.icons.length).toBeGreaterThan(0);

    // Check for required icon sizes
    const iconSizes = manifest.icons.map((icon: any) => icon.sizes);
    expect(iconSizes).toContain('192x192');
    expect(iconSizes).toContain('512x512');
  });

  test('should have apple-touch-icon for iOS', async ({ page }) => {
    await page.goto('/');

    // Check for apple-touch-icon
    const appleTouchIcon = page.locator('link[rel="apple-touch-icon"]');
    await expect(appleTouchIcon).toHaveCount(1);

    const iconHref = await appleTouchIcon.getAttribute('href');
    expect(iconHref).toContain('apple-touch-icon');
  });

  test('should have theme-color meta tag', async ({ page }) => {
    await page.goto('/');

    // Check for theme-color meta tag
    const themeColorMeta = page.locator('meta[name="theme-color"]');
    await expect(themeColorMeta).toHaveCount(1);

    const themeColor = await themeColorMeta.getAttribute('content');
    expect(themeColor).toBeTruthy();
  });

  test('offline page should have working retry button', async ({ page, context }) => {
    // Visit site while online
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    // Go to offline page
    await page.goto('/offline');
    await expect(page.getByText("You're Offline")).toBeVisible();

    // Click retry button (it will try to reload)
    const retryButton = page.getByRole('button', { name: /try again/i });
    await expect(retryButton).toBeVisible();

    // Click should trigger reload
    await retryButton.click();

    // Page should attempt to reload
    await page.waitForLoadState('domcontentloaded');
  });

  test('offline page should have link to analytics', async ({ page }) => {
    await page.goto('/offline');

    // Check for link to portfolio analytics
    const analyticsLink = page.getByRole('link', { name: /portfolio analytics/i });
    await expect(analyticsLink).toBeVisible();
    await expect(analyticsLink).toHaveAttribute('href', '/analytics');
  });
});

test.describe('PWA Install Prompt', () => {
  test('should meet PWA installability criteria', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    // Check basic PWA requirements
    const pwaChecks = await page.evaluate(() => {
      return {
        hasServiceWorker: 'serviceWorker' in navigator,
        hasManifest: !!document.querySelector('link[rel="manifest"]'),
        isHttps: window.location.protocol === 'https:' || window.location.hostname === 'localhost',
      };
    });

    expect(pwaChecks.hasServiceWorker).toBe(true);
    expect(pwaChecks.hasManifest).toBe(true);
    // In dev, we'll be on http://localhost, in prod it should be https
    expect(pwaChecks.isHttps).toBe(true);
  });
});
