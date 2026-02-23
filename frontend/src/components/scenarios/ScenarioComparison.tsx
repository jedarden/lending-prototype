// ============================================================================
// Scenario Comparison Table Component
// Side-by-side comparison of scenarios with color-coded IRR
// ============================================================================

import { useState, useMemo, useRef } from 'react';
import type { Scenario } from '@/lib/types';
import { InfoTooltip } from '../ui/InfoTooltip';
import { ExportButtons } from '../ui/ExportButtons';

export interface ScenarioComparisonProps {
  /** Array of scenarios to compare (only selected scenarios) */
  scenarios: Scenario[];
  /** Target IRR threshold for color coding (as decimal, e.g., 0.10 for 10%) */
  targetIRR?: number;
  /** Optional CSS class name */
  className?: string;
}

type SortColumn = 'name' | 'cdr' | 'cpr' | 'lossSeverity' | 'irr';
type SortDirection = 'asc' | 'desc';

/**
 * ScenarioComparison - Side-by-side table of scenarios
 *
 * Features:
 * - Color-coded IRR (green = above target, red = below)
 * - Sortable by any column
 * - Only shows selected scenarios (passed as props)
 * - Responsive design with horizontal scroll
 */
export function ScenarioComparison({
  scenarios,
  targetIRR = 0.10,
  className = '',
}: ScenarioComparisonProps) {
  const [sortColumn, setSortColumn] = useState<SortColumn>('irr');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');
  const tableRef = useRef<HTMLDivElement>(null);

  // Sort scenarios based on current sort state
  const sortedScenarios = useMemo(() => {
    const sorted = [...scenarios].sort((a, b) => {
      let aVal: number | string;
      let bVal: number | string;

      switch (sortColumn) {
        case 'name':
          aVal = a.name.toLowerCase();
          bVal = b.name.toLowerCase();
          break;
        case 'cdr':
          aVal = a.cdr;
          bVal = b.cdr;
          break;
        case 'cpr':
          aVal = a.cpr;
          bVal = b.cpr;
          break;
        case 'lossSeverity':
          aVal = a.lossSeverity;
          bVal = b.lossSeverity;
          break;
        case 'irr':
          aVal = a.irr;
          bVal = b.irr;
          break;
        default:
          return 0;
      }

      if (aVal < bVal) return sortDirection === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortDirection === 'asc' ? 1 : -1;
      return 0;
    });

    return sorted;
  }, [scenarios, sortColumn, sortDirection]);

  /**
   * Handle column header click for sorting
   */
  const handleSort = (column: SortColumn) => {
    if (sortColumn === column) {
      // Toggle direction if clicking same column
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      // Default to descending for numbers, ascending for name
      setSortColumn(column);
      setSortDirection(column === 'name' ? 'asc' : 'desc');
    }
  };

  /**
   * Get color class for IRR value based on target threshold
   */
  const getIRRColorClass = (irr: number): string => {
    const targetPercent = targetIRR * 100;
    if (irr >= targetPercent) {
      return 'text-green-600 font-bold';
    } else {
      return 'text-red-600 font-bold';
    }
  };

  /**
   * Render sort indicator icon - shows both arrows with active direction highlighted
   */
  const SortIcon = ({ column }: { column: SortColumn }) => {
    const isActive = sortColumn === column;
    const direction = isActive ? sortDirection : null;

    return (
      <div className="flex flex-col gap-0 -my-1">
        {/* Up arrow */}
        <svg
          className={`w-3 h-3 ${isActive && direction === 'asc' ? 'text-blue-600' : 'text-gray-400'}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 15l7-7 7 7" />
        </svg>
        {/* Down arrow */}
        <svg
          className={`w-3 h-3 ${isActive && direction === 'desc' ? 'text-blue-600' : 'text-gray-400'}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M19 9l-7 7-7-7" />
        </svg>
      </div>
    );
  };

  // Handle empty state
  if (scenarios.length === 0) {
    return (
      <div className={`bg-white rounded-lg shadow p-6 ${className}`}>
        <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
          Scenario Comparison
          <InfoTooltip content="Compare selected scenarios side-by-side with color-coded IRR thresholds. Click column headers to sort." />
        </h2>
        <div className="text-center py-12">
          <svg className="w-12 h-12 mx-auto text-gray-400 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          <p className="text-gray-600 font-medium">No scenarios selected</p>
          <p className="text-sm text-gray-500 mt-1">Select scenarios to compare their performance</p>
        </div>
      </div>
    );
  }

  // Prepare export data
  const exportData = sortedScenarios.map((scenario) => ({
    Scenario: scenario.name,
    Description: scenario.description,
    'CDR (%)': scenario.cdr,
    'CPR (%)': scenario.cpr,
    'Loss Severity (%)': scenario.lossSeverity * 100,
    'IRR (%)': scenario.irr,
  }));

  return (
    <div ref={tableRef} className={`bg-white rounded-lg shadow ${className}`}>
      <div className="px-4 sm:px-6 py-4 border-b border-gray-200 flex items-center justify-between">
        <h2 className="text-base sm:text-lg font-semibold flex items-center gap-2">
          Scenario Comparison
          <InfoTooltip content="Compare selected scenarios side-by-side. IRR is color-coded: green = above target, red = below. Click column headers to sort." />
        </h2>
        <ExportButtons
          chartRef={tableRef}
          data={exportData}
          filename="scenario-comparison"
          showPNG={true}
          showCSV={true}
          showJSON={true}
        />
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              {/* Scenario Name */}
              <th
                className="px-4 py-3 text-left font-medium text-gray-600 cursor-pointer hover:bg-gray-100 transition-colors"
                onClick={() => handleSort('name')}
              >
                <div className="flex items-center gap-2">
                  <span>Scenario</span>
                  <SortIcon column="name" />
                </div>
              </th>

              {/* CDR */}
              <th
                className="px-4 py-3 text-center font-medium text-gray-600 cursor-pointer hover:bg-gray-100 transition-colors"
                onClick={() => handleSort('cdr')}
              >
                <div className="flex items-center justify-center gap-2">
                  <span>CDR</span>
                  <SortIcon column="cdr" />
                </div>
              </th>

              {/* CPR */}
              <th
                className="px-4 py-3 text-center font-medium text-gray-600 cursor-pointer hover:bg-gray-100 transition-colors"
                onClick={() => handleSort('cpr')}
              >
                <div className="flex items-center justify-center gap-2">
                  <span>CPR</span>
                  <SortIcon column="cpr" />
                </div>
              </th>

              {/* Loss Severity */}
              <th
                className="px-4 py-3 text-center font-medium text-gray-600 cursor-pointer hover:bg-gray-100 transition-colors"
                onClick={() => handleSort('lossSeverity')}
              >
                <div className="flex items-center justify-center gap-2">
                  <span>Severity</span>
                  <SortIcon column="lossSeverity" />
                </div>
              </th>

              {/* IRR */}
              <th
                className="px-4 py-3 text-right font-medium text-gray-600 cursor-pointer hover:bg-gray-100 transition-colors"
                onClick={() => handleSort('irr')}
              >
                <div className="flex items-center justify-end gap-2">
                  <span>IRR</span>
                  <SortIcon column="irr" />
                </div>
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-gray-100">
            {sortedScenarios.map((scenario) => (
              <tr key={scenario.id} className="hover:bg-gray-50 transition-colors">
                {/* Scenario Name with Color Indicator */}
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <div
                      className="w-3 h-3 rounded-full border border-gray-300 flex-shrink-0"
                      style={{ backgroundColor: scenario.color }}
                      title={scenario.color}
                    />
                    <div>
                      <div className="font-medium text-gray-900">{scenario.name}</div>
                      <div className="text-xs text-gray-500">{scenario.description}</div>
                    </div>
                  </div>
                </td>

                {/* CDR */}
                <td className="px-4 py-3 text-center text-gray-700">
                  {scenario.cdr.toFixed(2)}%
                </td>

                {/* CPR */}
                <td className="px-4 py-3 text-center text-gray-700">
                  {scenario.cpr.toFixed(2)}%
                </td>

                {/* Loss Severity */}
                <td className="px-4 py-3 text-center text-gray-700">
                  {(scenario.lossSeverity * 100).toFixed(0)}%
                </td>

                {/* IRR - Color coded */}
                <td className="px-4 py-3 text-right">
                  <span className={getIRRColorClass(scenario.irr)}>
                    {scenario.irr.toFixed(2)}%
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Footer with legend */}
      <div className="px-4 sm:px-6 py-3 bg-gray-50 border-t border-gray-200 text-xs text-gray-600">
        <div className="flex items-center gap-4 justify-end">
          <span>Target IRR: {(targetIRR * 100).toFixed(1)}%</span>
          <div className="flex items-center gap-2">
            <span className="text-green-600 font-semibold">●</span>
            <span>Above target</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-red-600 font-semibold">●</span>
            <span>Below target</span>
          </div>
        </div>
      </div>
    </div>
  );
}
