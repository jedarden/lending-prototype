import '@testing-library/jest-dom/vitest'
import { vi, beforeAll, afterAll } from 'vitest'

// Suppress React error boundary error logs in tests
// These are expected when testing error boundaries and clutter test output
const originalError = console.error;
const originalWarn = console.warn;

beforeAll(() => {
  // Comprehensive console.error suppression for React error boundary tests
  console.error = vi.fn((...args: unknown[]) => {
    const errorString = args.join(' ');

    // Suppress React error boundary errors (expected in ErrorBoundary tests)
    if (
      errorString.includes('The above error occurred') ||
      errorString.includes('React will try to recreate') ||
      errorString.includes('Error: Test error') ||
      errorString.includes('consider adding an error boundary') ||
      errorString.includes('at ThrowError') ||
      errorString.includes('ErrorBoundary.test.tsx')
    ) {
      return;
    }

    // Call original error for other errors
    originalError(...args);
  });

  console.warn = vi.fn((...args: unknown[]) => {
    const warnString = args.join(' ');

    // Suppress specific React warnings that are expected in tests
    if (
      warnString.includes('Not implemented: HTMLFormElement.prototype.submit')
    ) {
      return;
    }

    originalWarn(...args);
  });
});

afterAll(() => {
  console.error = originalError;
  console.warn = originalWarn;
});
