// ============================================================================
// Export Utilities
// Functions for exporting charts and data to various formats
// ============================================================================

import html2canvas from 'html2canvas';

/**
 * Export a DOM element (chart) as PNG image
 * @param element - DOM element to export (usually a chart container)
 * @param filename - Name for the downloaded file (without extension)
 */
export async function exportChartToPNG(
  element: HTMLElement,
  filename: string = 'chart'
): Promise<void> {
  try {
    // Generate canvas from DOM element
    const canvas = await html2canvas(element, {
      backgroundColor: '#ffffff',
      scale: 2, // Higher resolution
      logging: false,
      useCORS: true, // Allow cross-origin images
    });

    // Convert to blob and download
    canvas.toBlob((blob) => {
      if (!blob) {
        throw new Error('Failed to create image blob');
      }

      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${filename}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    }, 'image/png');
  } catch (error) {
    console.error('Failed to export chart as PNG:', error);
    throw error;
  }
}

/**
 * Export data as CSV file
 * @param data - Array of objects to export
 * @param filename - Name for the downloaded file (without extension)
 * @param columns - Optional column configuration (label and key)
 */
export function exportToCSV<T extends Record<string, any>>(
  data: T[],
  filename: string = 'data',
  columns?: { label: string; key: keyof T }[]
): void {
  try {
    if (data.length === 0) {
      throw new Error('No data to export');
    }

    // Determine columns from data if not provided
    const cols = columns || Object.keys(data[0]).map((key) => ({
      label: key,
      key: key as keyof T,
    }));

    // Create CSV header
    const header = cols.map((col) => escapeCSVValue(col.label)).join(',');

    // Create CSV rows
    const rows = data.map((row) =>
      cols
        .map((col) => {
          const value = row[col.key];
          return escapeCSVValue(formatValue(value));
        })
        .join(',')
    );

    // Combine header and rows
    const csv = [header, ...rows].join('\n');

    // Download CSV file
    downloadFile(csv, `${filename}.csv`, 'text/csv;charset=utf-8;');
  } catch (error) {
    console.error('Failed to export CSV:', error);
    throw error;
  }
}

/**
 * Export data as JSON file
 * @param data - Data to export (object or array)
 * @param filename - Name for the downloaded file (without extension)
 * @param pretty - Whether to pretty-print JSON (default: true)
 */
export function exportToJSON(
  data: any,
  filename: string = 'data',
  pretty: boolean = true
): void {
  try {
    const json = pretty ? JSON.stringify(data, null, 2) : JSON.stringify(data);
    downloadFile(json, `${filename}.json`, 'application/json;charset=utf-8;');
  } catch (error) {
    console.error('Failed to export JSON:', error);
    throw error;
  }
}

/**
 * Escape CSV values (handle commas, quotes, newlines)
 */
function escapeCSVValue(value: string): string {
  if (value == null) return '';

  const stringValue = String(value);

  // If value contains comma, quote, or newline, wrap in quotes and escape quotes
  if (
    stringValue.includes(',') ||
    stringValue.includes('"') ||
    stringValue.includes('\n')
  ) {
    return `"${stringValue.replace(/"/g, '""')}"`;
  }

  return stringValue;
}

/**
 * Format value for CSV export
 */
function formatValue(value: any): string {
  if (value == null) return '';
  if (typeof value === 'number') {
    return value.toString();
  }
  if (typeof value === 'boolean') {
    return value ? 'true' : 'false';
  }
  if (typeof value === 'object') {
    return JSON.stringify(value);
  }
  return String(value);
}

/**
 * Download file with given content
 */
function downloadFile(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
