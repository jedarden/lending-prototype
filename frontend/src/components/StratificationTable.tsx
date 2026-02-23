// ============================================================================
// Stratification Table Component
// Displays portfolio stratification with sortable columns and distribution bars
// ============================================================================

import { useState, useMemo, useRef } from 'react';
import { InfoTooltip } from './ui/InfoTooltip';
import { ExportButtons } from './ui/ExportButtons';
import { data } from '@/lib/data/loader';

// Format vintage labels (e.g., "2007.0Q2.0" -> "2007 Q2")
function formatVintageLabel(label: string): string {
  return label.replace('.0', ' ').replace('Q', 'Q');
}

// Dimension type for stratification
export type Dimension = 'grade' | 'term' | 'purpose' | 'state' | 'vintage';

// Stratification row data type
export interface StratificationRow {
  segment: string;
  upb: number;
  count: number;
  pct_of_pool: number;
  avg_rate: number;
  avg_fico: number;
  cdr: number;
}

// Sortable fields type
type SortField = 'segment' | 'upb' | 'count' | 'pct_of_pool' | 'avg_rate' | 'cdr';

// Column definitions with tooltips
const COLUMNS: Array<{
  key: SortField;
  label: string;
  tooltip?: string;
  align: 'left' | 'right';
  width?: string;
}> = [
  { key: 'segment', label: 'Segment', align: 'left' },
  { key: 'upb', label: 'UPB', align: 'right' },
  { key: 'count', label: 'Count', align: 'right' },
  { key: 'pct_of_pool', label: '% of Pool', align: 'right', tooltip: 'Percentage of total portfolio outstanding balance' },
  { key: 'avg_rate', label: 'Avg Rate', align: 'right', tooltip: 'Weighted average interest rate for loans in this segment' },
  { key: 'cdr', label: 'CDR', align: 'right', tooltip: 'Cumulative Default Rate - Percentage of loans that have charged off' },
];

// Format helpers
function formatCurrency(value: number): string {
  if (value >= 1e9) return `$${(value / 1e9).toFixed(2)}B`;
  if (value >= 1e6) return `$${(value / 1e6).toFixed(1)}M`;
  if (value >= 1e3) return `$${(value / 1e3).toFixed(0)}K`;
  return `$${value.toLocaleString()}`;
}

// Format decimal as percentage (multiply by 100)
function formatPercent(value: number): string {
  return `${(value * 100).toFixed(2)}%`;
}

// Format value that's already a percentage
function formatPercentageValue(value: number): string {
  return `${value.toFixed(2)}%`;
}

// Dimension labels for dropdown
const DIMENSION_LABELS: Record<Dimension, string> = {
  grade: 'By Grade',
  term: 'By Term',
  purpose: 'By Purpose',
  state: 'By State',
  vintage: 'By Vintage',
};

// Distribution Bar Component
function DistributionBar({ value, max }: { value: number; max: number }) {
  const width = (value / max) * 100;
  return (
    <div className="w-full bg-gray-100 dark:bg-gray-700 rounded h-4 overflow-hidden">
      <div
        className="bg-blue-500 dark:bg-blue-600 h-full rounded transition-all"
        style={{ width: `${width}%` }}
      />
    </div>
  );
}

// Sort icon component - shows both arrows with active direction highlighted
function SortIcon({ direction }: { direction: 'asc' | 'desc' | null }) {
  return (
    <div className="flex flex-col gap-0 -my-1">
      {/* Up arrow */}
      <svg
        className={`w-3 h-3 ${direction === 'asc' ? 'text-blue-600' : 'text-gray-400'}`}
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 15l7-7 7 7" />
      </svg>
      {/* Down arrow */}
      <svg
        className={`w-3 h-3 ${direction === 'desc' ? 'text-blue-600' : 'text-gray-400'}`}
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M19 9l-7 7-7-7" />
      </svg>
    </div>
  );
}

export function StratificationTable() {
  const [dimension, setDimension] = useState<Dimension>('grade');
  const [sortField, setSortField] = useState<SortField>('pct_of_pool');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');
  const tableRef = useRef<HTMLDivElement>(null);

  // Get stratification data for current dimension
  const stratData = data.stratifications[dimension] as StratificationRow[];

  // Sort data based on current sort field and direction
  const sortedData = useMemo(() => {
    const sorted = [...stratData].sort((a, b) => {
      const aVal = a[sortField];
      const bVal = b[sortField];

      let cmp: number;
      if (typeof aVal === 'string') {
        cmp = aVal.localeCompare(bVal as string);
      } else {
        cmp = (aVal as number) - (bVal as number);
      }

      return sortDirection === 'asc' ? cmp : -cmp;
    });

    // Format vintage labels for display
    if (dimension === 'vintage') {
      return sorted.map(row => ({
        ...row,
        segment: formatVintageLabel(row.segment)
      }));
    }

    return sorted;
  }, [stratData, sortField, sortDirection, dimension]);

  // Calculate max value for distribution bar (100% = full pool)
  const maxPctOfPool = 100;

  // Handle column header click
  const handleSort = (field: SortField) => {
    if (sortField === field) {
      // Toggle direction if clicking same field
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      // Set new field and default to desc
      setSortField(field);
      setSortDirection('desc');
    }
  };

  // Verify percentages sum to ~100%
  const totalPercentage = stratData.reduce((sum, row) => sum + row.pct_of_pool, 0);
  if (Math.abs(totalPercentage - 100) > 0.5) {
    console.warn(`StratificationTable[${dimension}]: Percentages sum to ${totalPercentage.toFixed(2)}%, expected 100%`);
  }

  // Prepare export data
  const exportData = sortedData.map((row) => ({
    Segment: row.segment,
    'UPB ($)': row.upb,
    'Loan Count': row.count,
    '% of Pool': row.pct_of_pool,
    'Average Rate (%)': row.avg_rate * 100,
    'Average FICO': row.avg_fico,
    'CDR (%)': row.cdr,
  }));

  return (
    <div ref={tableRef} className="bg-white dark:bg-gray-800 rounded-lg shadow p-4 sm:p-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 gap-3">
        <h2 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
          Pool Stratification
          <InfoTooltip content="This table breaks down the portfolio by different characteristics (grade, term, purpose, state, vintage). For each segment, it shows: unpaid principal balance (UPB), loan count, percentage of total pool, weighted average interest rate, and cumulative default rate (CDR). Click column headers to sort. Use the dropdown to switch between dimensions." />
        </h2>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <ExportButtons
            chartRef={tableRef}
            data={exportData}
            filename={`pool-stratification-${dimension}`}
            showPNG={true}
            showCSV={true}
            showJSON={true}
          />
          <select
          value={dimension}
          onChange={(e) => {
            setDimension(e.target.value as Dimension);
            // Reset sort when dimension changes
            setSortField('pct_of_pool');
            setSortDirection('desc');
          }}
          className="w-full sm:w-auto rounded border border-gray-300 dark:border-gray-600 px-3 py-2.5 text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 min-h-[44px]"
        >
          {(Object.entries(DIMENSION_LABELS) as [Dimension, string][]).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        </div>
      </div>

      <div className="overflow-x-auto -mx-4 sm:mx-0">
        <div className="inline-block min-w-full align-middle">
          <div className="overflow-hidden">
            <table className="min-w-full text-sm">
          <thead>
            <tr className="border-b border-gray-200 dark:border-gray-700">
              {COLUMNS.map((col) => (
                <th
                  key={col.key}
                  className={`py-3 px-3 sm:px-2 ${col.align === 'right' ? 'text-right' : 'text-left'} cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors select-none min-h-[44px]`}
                  onClick={() => handleSort(col.key)}
                >
                  <div className={`flex items-center gap-1 ${col.align === 'right' ? 'justify-end' : 'justify-start'}`}>
                    <span className="font-medium text-gray-700 dark:text-gray-300">{col.label}</span>
                    <SortIcon direction={sortField === col.key ? sortDirection : null} />
                    {col.tooltip && <InfoTooltip content={col.tooltip} position="bottom" />}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sortedData.map((row) => (
              <tr key={row.segment} className="border-b border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-750 transition-colors">
                <td className="py-3 px-3 sm:px-2 font-medium text-gray-900 dark:text-gray-100 whitespace-nowrap">{row.segment}</td>
                <td className="py-3 px-3 sm:px-2 text-right text-gray-700 dark:text-gray-300 whitespace-nowrap">{formatCurrency(row.upb)}</td>
                <td className="py-3 px-3 sm:px-2 text-right text-gray-700 dark:text-gray-300 whitespace-nowrap">{row.count.toLocaleString()}</td>
                <td className="py-3 px-3 sm:px-2 text-right">
                  <div className="flex items-center justify-end gap-2">
                    <span className="text-gray-700 dark:text-gray-300 w-16">{formatPercentageValue(row.pct_of_pool)}</span>
                    <div className="w-20">
                      <DistributionBar value={row.pct_of_pool} max={maxPctOfPool} />
                    </div>
                  </div>
                </td>
                <td className="py-3 px-3 sm:px-2 text-right text-gray-700 dark:text-gray-300 whitespace-nowrap">{formatPercent(row.avg_rate)}</td>
                <td className="py-3 px-3 sm:px-2 text-right text-gray-700 dark:text-gray-300 whitespace-nowrap">{formatPercentageValue(row.cdr)}</td>
              </tr>
            ))}
          </tbody>
        </table>
          </div>
        </div>
      </div>
    </div>
  );
}
