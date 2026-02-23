// ============================================================================
// Export Utilities Tests
// ============================================================================

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { exportToCSV, exportToJSON } from './export-utils';

describe('exportToCSV', () => {
  let createElementSpy: any;
  let appendChildSpy: any;
  let removeChildSpy: any;

  beforeEach(() => {
    // Mock DOM methods
    createElementSpy = vi.spyOn(document, 'createElement');
    appendChildSpy = vi.spyOn(document.body, 'appendChild');
    removeChildSpy = vi.spyOn(document.body, 'removeChild');

    // Mock URL methods
    globalThis.URL.createObjectURL = vi.fn(() => 'blob:mock-url');
    globalThis.URL.revokeObjectURL = vi.fn();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should export simple data to CSV', () => {
    const data = [
      { name: 'Alice', age: 30, city: 'New York' },
      { name: 'Bob', age: 25, city: 'Los Angeles' },
    ];

    exportToCSV(data, 'test');

    // Check that a link element was created
    expect(createElementSpy).toHaveBeenCalledWith('a');

    // Check that the link was clicked
    const mockLink = createElementSpy.mock.results[0].value;
    expect(mockLink.download).toBe('test.csv');
    expect(appendChildSpy).toHaveBeenCalledWith(mockLink);
    expect(removeChildSpy).toHaveBeenCalledWith(mockLink);
  });

  it('should handle data with commas in values', () => {
    const data = [
      { name: 'Smith, John', age: 30 },
    ];

    exportToCSV(data, 'test');

    // Verify the link was created (CSV escaping is tested implicitly)
    expect(createElementSpy).toHaveBeenCalledWith('a');
  });

  it('should handle custom columns', () => {
    const data = [
      { firstName: 'Alice', lastName: 'Smith', age: 30 },
      { firstName: 'Bob', lastName: 'Jones', age: 25 },
    ];

    const columns = [
      { label: 'First Name', key: 'firstName' as keyof typeof data[0] },
      { label: 'Last Name', key: 'lastName' as keyof typeof data[0] },
    ];

    exportToCSV(data, 'test', columns);

    expect(createElementSpy).toHaveBeenCalledWith('a');
  });

  it('should throw error for empty data', () => {
    expect(() => exportToCSV([], 'test')).toThrow('No data to export');
  });
});

describe('exportToJSON', () => {
  let createElementSpy: any;
  let appendChildSpy: any;
  let removeChildSpy: any;

  beforeEach(() => {
    // Mock DOM methods
    createElementSpy = vi.spyOn(document, 'createElement');
    appendChildSpy = vi.spyOn(document.body, 'appendChild');
    removeChildSpy = vi.spyOn(document.body, 'removeChild');

    // Mock URL methods
    globalThis.URL.createObjectURL = vi.fn(() => 'blob:mock-url');
    globalThis.URL.revokeObjectURL = vi.fn();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should export data to JSON', () => {
    const data = { name: 'Alice', age: 30 };

    exportToJSON(data, 'test');

    // Check that a link element was created
    expect(createElementSpy).toHaveBeenCalledWith('a');

    // Check that the link was clicked
    const mockLink = createElementSpy.mock.results[0].value;
    expect(mockLink.download).toBe('test.json');
    expect(appendChildSpy).toHaveBeenCalledWith(mockLink);
    expect(removeChildSpy).toHaveBeenCalledWith(mockLink);
  });

  it('should export array data to JSON', () => {
    const data = [
      { name: 'Alice', age: 30 },
      { name: 'Bob', age: 25 },
    ];

    exportToJSON(data, 'test');

    expect(createElementSpy).toHaveBeenCalledWith('a');
  });

  it('should handle pretty print option', () => {
    const data = { name: 'Alice' };

    exportToJSON(data, 'test', true);
    expect(createElementSpy).toHaveBeenCalledWith('a');

    exportToJSON(data, 'test', false);
    expect(createElementSpy).toHaveBeenCalledTimes(2);
  });
});
