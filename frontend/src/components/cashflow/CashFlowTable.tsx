// ============================================================================
// Cash Flow Table Component
// Detailed table showing monthly cash flows with summary totals
// ============================================================================

import { useState } from 'react';
import type { MonthlyCashFlow } from '@/lib/types';
import { calculateCashFlowSummary } from '@/lib/calculations/cashflow';

export interface CashFlowTableProps {
  /** Array of monthly cash flows to display */
  cashFlows: MonthlyCashFlow[];
  /** Number of rows to show initially (default: 12) */
  initialRowCount?: number;
  /** Optional CSS class name */
  className?: string;
}

/**
 * Format currency with abbreviated suffixes (K, M)
 */
function formatCurrency(value: number): string {
  if (value >= 1e6) return '$' + (value / 1e6).toFixed(2) + 'M';
  if (value >= 1e3) return '$' + (value / 1e3).toFixed(1) + 'K';
  return '$' + value.toFixed(0);
}

/**
 * CashFlowTable - Detailed monthly cash flow breakdown
 *
 * Features:
 * - Shows first N rows by default (configurable)
 * - "Show All" / "Show Less" toggle button
 * - Summary footer with totals
 * - Responsive with horizontal scroll
 * - Color-coded positive/negative values
 */
export function CashFlowTable({
  cashFlows,
  initialRowCount = 12,
  className = '',
}: CashFlowTableProps) {
  const [showAll, setShowAll] = useState(false);

  // Calculate summary totals
  const summary = calculateCashFlowSummary(cashFlows);

  // Determine which rows to display
  const displayedRows = showAll ? cashFlows : cashFlows.slice(0, initialRowCount);
  const hasMoreRows = cashFlows.length > initialRowCount;

  return (
    <div className={`bg-white rounded-lg border border-gray-200 overflow-hidden ${className}`}>
      {/* Header */}
      <div className="px-4 py-3 border-b border-gray-200 flex items-center justify-between">
        <h3 className="font-semibold text-gray-900">Monthly Cash Flows</h3>
        {hasMoreRows && (
          <button
            onClick={() => setShowAll(!showAll)}
            className="text-sm text-blue-600 hover:text-blue-700 font-medium"
          >
            {showAll ? 'Show Less' : `Show All (${cashFlows.length} months)`}
          </button>
        )}
      </div>

      {/* Table */}
      <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 sticky top-0 z-10">
            <tr>
              <th className="px-3 py-2 text-left font-medium text-gray-600 border-r border-gray-200">
                Mo
              </th>
              <th className="px-3 py-2 text-right font-medium text-gray-600 border-r border-gray-200">
                Beg Balance
              </th>
              <th className="px-3 py-2 text-right font-medium text-gray-600 border-r border-gray-200">
                Principal
              </th>
              <th className="px-3 py-2 text-right font-medium text-gray-600 border-r border-gray-200">
                Interest
              </th>
              <th className="px-3 py-2 text-right font-medium text-gray-600 border-r border-gray-200">
                Prepay
              </th>
              <th className="px-3 py-2 text-right font-medium text-gray-600 border-r border-gray-200">
                Default
              </th>
              <th className="px-3 py-2 text-right font-medium text-gray-600 border-r border-gray-200">
                Recovery
              </th>
              <th className="px-3 py-2 text-right font-medium text-gray-600">
                Net CF
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {displayedRows.map((cf) => (
              <tr key={cf.month} className="hover:bg-gray-50">
                <td className="px-3 py-1.5 text-gray-600 font-medium border-r border-gray-100">
                  {cf.month}
                </td>
                <td className="px-3 py-1.5 text-right text-gray-700 border-r border-gray-100">
                  {formatCurrency(cf.beginningBalance)}
                </td>
                <td className="px-3 py-1.5 text-right text-gray-700 border-r border-gray-100">
                  {formatCurrency(cf.scheduledPrincipal)}
                </td>
                <td className="px-3 py-1.5 text-right text-gray-700 border-r border-gray-100">
                  {formatCurrency(cf.scheduledInterest)}
                </td>
                <td className="px-3 py-1.5 text-right text-green-700 border-r border-gray-100">
                  {formatCurrency(cf.prepayment)}
                </td>
                <td className="px-3 py-1.5 text-right text-red-700 border-r border-gray-100">
                  {formatCurrency(cf.defaultPrincipal)}
                </td>
                <td className="px-3 py-1.5 text-right text-blue-700 border-r border-gray-100">
                  {formatCurrency(cf.recovery)}
                </td>
                <td className="px-3 py-1.5 text-right font-medium text-gray-900">
                  {formatCurrency(cf.netCashFlow)}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot className="bg-gray-50 border-t-2 border-gray-300 sticky bottom-0">
            <tr className="font-semibold">
              <td className="px-3 py-2 text-gray-700 border-r border-gray-300">
                Total
              </td>
              <td className="px-3 py-2 text-right text-gray-700 border-r border-gray-300">
                -
              </td>
              <td className="px-3 py-2 text-right text-gray-900 border-r border-gray-300">
                {formatCurrency(summary.totalPrincipal)}
              </td>
              <td className="px-3 py-2 text-right text-gray-900 border-r border-gray-300">
                {formatCurrency(summary.totalInterest)}
              </td>
              <td className="px-3 py-2 text-right text-green-700 border-r border-gray-300">
                {formatCurrency(summary.totalPrepayment)}
              </td>
              <td className="px-3 py-2 text-right text-red-700 border-r border-gray-300">
                {formatCurrency(summary.totalDefault)}
              </td>
              <td className="px-3 py-2 text-right text-blue-700 border-r border-gray-300">
                {formatCurrency(summary.totalRecovery)}
              </td>
              <td className="px-3 py-2 text-right text-gray-900 font-bold">
                {formatCurrency(summary.totalCashFlow)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      {/* Show button at bottom if collapsed */}
      {hasMoreRows && !showAll && (
        <div className="px-4 py-3 border-t border-gray-200 text-center">
          <button
            onClick={() => setShowAll(true)}
            className="text-sm text-blue-600 hover:text-blue-700 font-medium"
          >
            Show All {cashFlows.length} Months
          </button>
        </div>
      )}
    </div>
  );
}
