/**
 * Tests for useDataLoading hook
 */

import { renderHook, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { useDataLoading } from './useDataLoading';

describe('useDataLoading', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('should start with loading state true', () => {
    const { result } = renderHook(() => useDataLoading());
    expect(result.current).toBe(true);
  });

  it('should set loading to false after default time (300ms)', async () => {
    const { result } = renderHook(() => useDataLoading());

    expect(result.current).toBe(true);

    // Fast-forward time by 300ms
    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });

    expect(result.current).toBe(false);
  });

  it('should respect custom minLoadingTime parameter', async () => {
    const { result } = renderHook(() => useDataLoading(500));

    expect(result.current).toBe(true);

    // Fast-forward by less than custom time
    await act(async () => {
      await vi.advanceTimersByTimeAsync(400);
    });
    expect(result.current).toBe(true); // Still loading

    // Fast-forward to complete custom time
    await act(async () => {
      await vi.advanceTimersByTimeAsync(100);
    });
    expect(result.current).toBe(false);
  });

  it('should handle zero loading time', async () => {
    const { result } = renderHook(() => useDataLoading(0));

    expect(result.current).toBe(true);

    await act(async () => {
      await vi.runAllTimersAsync();
    });

    expect(result.current).toBe(false);
  });

  it('should handle very short loading time', async () => {
    const { result } = renderHook(() => useDataLoading(1));

    expect(result.current).toBe(true);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1);
    });

    expect(result.current).toBe(false);
  });

  it('should cleanup timer on unmount', () => {
    const clearTimeoutSpy = vi.spyOn(globalThis, 'clearTimeout');

    const { unmount } = renderHook(() => useDataLoading(300));

    unmount();

    expect(clearTimeoutSpy).toHaveBeenCalled();
  });

  it('should update timer when minLoadingTime parameter changes', async () => {
    const { result, rerender } = renderHook(
      ({ time }) => useDataLoading(time),
      { initialProps: { time: 100 } }
    );

    expect(result.current).toBe(true);

    // Change to a different loading time before first completes
    rerender({ time: 200 });

    // Fast-forward to original time (100ms) - should still be loading
    await act(async () => {
      await vi.advanceTimersByTimeAsync(100);
    });

    // Should still be loading (new timeout is 200ms)
    expect(result.current).toBe(true);

    // Fast-forward remaining time
    await act(async () => {
      await vi.advanceTimersByTimeAsync(100);
    });

    // Now should be done
    expect(result.current).toBe(false);
  });
});
