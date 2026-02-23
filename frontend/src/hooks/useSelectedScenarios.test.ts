/**
 * Tests for useSelectedScenarios hook
 */

import { renderHook, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { useSelectedScenarios } from './useSelectedScenarios';
import { getScenarioTemplates } from '../lib/data/scenarios';

const STORAGE_KEY = 'lending-scenarios';

describe('useSelectedScenarios', () => {
  beforeEach(() => {
    // Clear localStorage before each test
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('should return template scenarios when localStorage is empty', () => {
    const { result } = renderHook(() => useSelectedScenarios());

    const templates = getScenarioTemplates();
    expect(result.current).toHaveLength(templates.length);
    expect(result.current[0].name).toBe(templates[0].name);
  });

  it('should load selected scenarios from localStorage', async () => {
    const templates = getScenarioTemplates();
    const selectedIds = [templates[0].id, templates[1].id];

    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      customScenarios: [],
      selectedIds
    }));

    const { result } = renderHook(() => useSelectedScenarios());

    await waitFor(() => {
      expect(result.current).toHaveLength(2);
      expect(result.current.map(s => s.id)).toEqual(selectedIds);
    }, { timeout: 2000 });
  });

  it('should include custom scenarios from localStorage', async () => {
    const templates = getScenarioTemplates();
    const customScenario = {
      id: 'custom-1',
      name: 'Custom Scenario',
      description: 'Test custom scenario',
      cdr: templates[0].cdr,
      cpr: templates[0].cpr,
      color: '#FF0000',
      price: 95,
      irr: 0
    };

    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      customScenarios: [customScenario],
      selectedIds: ['custom-1']
    }));

    const { result } = renderHook(() => useSelectedScenarios());

    await waitFor(() => {
      expect(result.current).toHaveLength(1);
      expect(result.current[0].name).toBe('Custom Scenario');
    }, { timeout: 2000 });
  });

  it('should handle invalid JSON in localStorage gracefully', () => {
    // Suppress expected console.error from JSON.parse failure
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    localStorage.setItem(STORAGE_KEY, 'invalid-json{');

    const { result } = renderHook(() => useSelectedScenarios());

    const templates = getScenarioTemplates();
    // Should fall back to templates immediately
    expect(result.current).toHaveLength(templates.length);

    // Verify error was logged (but suppressed from test output)
    expect(consoleErrorSpy).toHaveBeenCalledWith(
      'Failed to load scenarios:',
      expect.any(SyntaxError)
    );

    consoleErrorSpy.mockRestore();
  });

  it('should update when custom event is fired', async () => {
    const { result } = renderHook(() => useSelectedScenarios());

    const templates = getScenarioTemplates();

    // Update localStorage and dispatch event within waitFor to ensure act() compliance
    await waitFor(() => {
      const selectedIds = [templates[2].id];
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        customScenarios: [],
        selectedIds
      }));

      // Dispatch custom event
      window.dispatchEvent(new Event('scenarios-updated'));

      expect(result.current).toHaveLength(1);
      expect(result.current[0].id).toBe(templates[2].id);
    }, { timeout: 2000 });
  });

  it('should poll localStorage periodically and update', async () => {
    const { result } = renderHook(() => useSelectedScenarios());

    const templates = getScenarioTemplates();

    // Update localStorage without firing events
    const selectedIds = [templates[0].id];
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      customScenarios: [],
      selectedIds
    }));

    // Wait for polling interval to pick up changes (polls every 1 second)
    await waitFor(() => {
      expect(result.current.length).toBe(1);
    }, { timeout: 2000 });
  });

  it('should cleanup event listeners on unmount', () => {
    const removeEventListenerSpy = vi.spyOn(window, 'removeEventListener');
    const clearIntervalSpy = vi.spyOn(globalThis, 'clearInterval');

    const { unmount } = renderHook(() => useSelectedScenarios());
    unmount();

    expect(removeEventListenerSpy).toHaveBeenCalledWith('storage', expect.any(Function));
    expect(removeEventListenerSpy).toHaveBeenCalledWith('scenarios-updated', expect.any(Function));
    expect(clearIntervalSpy).toHaveBeenCalled();
  });

  it('should filter to only selected scenarios when both template and custom exist', async () => {
    const templates = getScenarioTemplates();
    const customScenario = {
      id: 'custom-1',
      name: 'Custom Scenario',
      description: 'Test',
      cdr: templates[0].cdr,
      cpr: templates[0].cpr,
      color: '#FF0000',
      price: 95,
      irr: 0
    };

    // Select only template[0] and custom-1, exclude other templates
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      customScenarios: [customScenario],
      selectedIds: [templates[0].id, 'custom-1']
    }));

    const { result } = renderHook(() => useSelectedScenarios());

    await waitFor(() => {
      expect(result.current).toHaveLength(2);
      const ids = result.current.map(s => s.id);
      expect(ids).toContain(templates[0].id);
      expect(ids).toContain('custom-1');
    }, { timeout: 2000 });
  });

  it('should handle missing selectedIds in localStorage', async () => {
    const templates = getScenarioTemplates();

    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      customScenarios: []
      // selectedIds missing
    }));

    const { result } = renderHook(() => useSelectedScenarios());

    await waitFor(() => {
      // Should default to all templates when selectedIds is missing
      expect(result.current).toHaveLength(templates.length);
    }, { timeout: 2000 });
  });

  it('should handle missing customScenarios in localStorage', async () => {
    const templates = getScenarioTemplates();

    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      // customScenarios missing
      selectedIds: [templates[0].id]
    }));

    const { result } = renderHook(() => useSelectedScenarios());

    await waitFor(() => {
      expect(result.current).toHaveLength(1);
      expect(result.current[0].id).toBe(templates[0].id);
    }, { timeout: 2000 });
  });
});
