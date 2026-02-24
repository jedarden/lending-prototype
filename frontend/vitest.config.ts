/// <reference types="vitest" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['**/*.{test,spec}.{js,jsx,ts,tsx}'],
    exclude: ['**/node_modules/**', '**/dist/**', '**/build/**', '**/e2e/**'],
    testTimeout: 10000, // 10 seconds - fixes CI timeout issues for slow runners
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
    },
    // Suppress expected React error boundary stack traces from test output
    onConsoleLog(log: string): false | void {
      // Suppress React error stack traces from ErrorBoundary tests
      if (log.includes('Error: Test error')) {
        return false;
      }
      // Suppress analytics initialization messages
      if (log.includes('Analytics not initialized')) {
        return false;
      }
    },
  },
});
