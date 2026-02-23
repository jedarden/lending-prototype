// ============================================================================
// Export Buttons Component
// Dropdown menu for exporting charts and data to various formats
// ============================================================================

import { useState, useRef, useEffect } from 'react';
import { FiDownload, FiImage, FiFileText } from 'react-icons/fi';
import { exportChartToPNG, exportToCSV, exportToJSON } from '@/lib/export-utils';
import { trackInteractionEvent } from '@/lib/performance';

export interface ExportButtonsProps {
  /** Reference to the chart container element for PNG export */
  chartRef?: React.RefObject<HTMLElement>;
  /** Data to export (for CSV/JSON) */
  data?: any[];
  /** Base filename for exports (without extension) */
  filename?: string;
  /** Column configuration for CSV export */
  columns?: { label: string; key: string }[];
  /** Show PNG export option (default: true if chartRef provided) */
  showPNG?: boolean;
  /** Show CSV export option (default: true if data provided) */
  showCSV?: boolean;
  /** Show JSON export option (default: true if data provided) */
  showJSON?: boolean;
  /** Custom CSS class */
  className?: string;
}

/**
 * ExportButtons - Dropdown menu for exporting charts and data
 *
 * Features:
 * - PNG export for charts (requires chartRef)
 * - CSV export for data tables
 * - JSON export for raw data
 * - Dropdown menu with icons
 * - Click outside to close
 */
export function ExportButtons({
  chartRef,
  data,
  filename = 'export',
  columns,
  showPNG = !!chartRef,
  showCSV = !!data,
  showJSON = !!data,
  className = '',
}: ExportButtonsProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [isOpen]);

  /**
   * Handle PNG export
   */
  const handleExportPNG = async () => {
    if (!chartRef?.current) {
      console.error('Chart reference not available for PNG export');
      return;
    }

    trackInteractionEvent('export_png', { filename, component: 'ExportButtons' });

    setIsExporting(true);
    setIsOpen(false);

    try {
      await exportChartToPNG(chartRef.current, filename);
    } catch (error) {
      console.error('PNG export failed:', error);
      alert('Failed to export chart as PNG. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  /**
   * Handle CSV export
   */
  const handleExportCSV = () => {
    if (!data || data.length === 0) {
      console.error('No data available for CSV export');
      return;
    }

    trackInteractionEvent('export_csv', { filename, component: 'ExportButtons', rows: data.length });

    setIsExporting(true);
    setIsOpen(false);

    try {
      exportToCSV(data, filename, columns);
    } catch (error) {
      console.error('CSV export failed:', error);
      alert('Failed to export data as CSV. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  /**
   * Handle JSON export
   */
  const handleExportJSON = () => {
    if (!data) {
      console.error('No data available for JSON export');
      return;
    }

    trackInteractionEvent('export_json', { filename, component: 'ExportButtons', items: data.length });

    setIsExporting(true);
    setIsOpen(false);

    try {
      exportToJSON(data, filename, true);
    } catch (error) {
      console.error('JSON export failed:', error);
      alert('Failed to export data as JSON. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  // Don't render if no export options are available
  if (!showPNG && !showCSV && !showJSON) {
    return null;
  }

  return (
    <div ref={dropdownRef} className={`relative inline-block ${className}`}>
      {/* Export Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        disabled={isExporting}
        className="inline-flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        aria-label="Export chart or data"
        title="Export chart or data"
      >
        <FiDownload className="w-4 h-4" />
        <span className="hidden sm:inline">Export</span>
        {!isExporting && (
          <svg
            className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        )}
        {isExporting && (
          <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            />
          </svg>
        )}
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div className="absolute right-0 z-10 mt-2 w-48 origin-top-right rounded-md bg-white shadow-lg ring-1 ring-black ring-opacity-5 focus:outline-none">
          <div className="py-1" role="menu">
            {showPNG && (
              <button
                onClick={handleExportPNG}
                className="flex items-center gap-3 w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors"
                role="menuitem"
              >
                <FiImage className="w-4 h-4 text-gray-500" />
                <span>Export as PNG</span>
              </button>
            )}

            {showCSV && (
              <button
                onClick={handleExportCSV}
                className="flex items-center gap-3 w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors"
                role="menuitem"
              >
                <FiFileText className="w-4 h-4 text-gray-500" />
                <span>Export as CSV</span>
              </button>
            )}

            {showJSON && (
              <button
                onClick={handleExportJSON}
                className="flex items-center gap-3 w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors"
                role="menuitem"
              >
                <FiFileText className="w-4 h-4 text-gray-500" />
                <span>Export as JSON</span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
