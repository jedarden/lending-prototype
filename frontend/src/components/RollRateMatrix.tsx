import { useRef } from 'react';
import { rollRates } from '@/lib/data/loader';
import { ExportButtons } from './ui/ExportButtons';

interface RollRateSegment {
  label: string;
  percentage: number;
  colorClass: string;
  bgColor: string;
}

/**
 * RollRateMatrix - Displays loan status distribution as a horizontal stacked bar
 *
 * NOTE: This is an approximation from snapshot data, not true roll rates.
 * True roll rates require monthly payment history to calculate transition probabilities.
 *
 * Categories (from ETL-generated roll-rates.json):
 * - Current (blue): Loans that are current on payments
 * - In Grace (green): Loans in grace period
 * - Late 16-30 (yellow): Loans 16-30 days past due
 * - Late 31-120 (orange): Loans 31-120 days past due
 * - Default (red): Loans that have defaulted
 */
export function RollRateMatrix() {
  const chartRef = useRef<HTMLDivElement>(null);
  const distribution = rollRates.distribution as Record<string, number>;

  // Map ETL data fields to display segments
  // Keys match ETL output: Current, In_Grace, Late_16_30, Late_31_120, Default
  const segments: RollRateSegment[] = [
    {
      label: 'Current',
      percentage: (distribution['Current'] ?? 0) * 100,
      colorClass: 'text-blue-700 dark:text-blue-400',
      bgColor: 'bg-blue-500',
    },
    {
      label: 'In Grace',
      percentage: (distribution['In_Grace'] ?? 0) * 100,
      colorClass: 'text-green-700 dark:text-green-400',
      bgColor: 'bg-green-500',
    },
    {
      label: 'Late 16-30',
      percentage: (distribution['Late_16_30'] ?? 0) * 100,
      colorClass: 'text-yellow-700 dark:text-yellow-400',
      bgColor: 'bg-yellow-500',
    },
    {
      label: 'Late 31-120',
      percentage: (distribution['Late_31_120'] ?? 0) * 100,
      colorClass: 'text-orange-700 dark:text-orange-400',
      bgColor: 'bg-orange-500',
    },
    {
      label: 'Default',
      percentage: (distribution['Default'] ?? 0) * 100,
      colorClass: 'text-red-700 dark:text-red-400',
      bgColor: 'bg-red-500',
    },
  ].sort((a, b) => b.percentage - a.percentage); // Sort by percentage descending

  // Verify percentages sum to approximately 100%
  const totalPercentage = segments.reduce((sum, seg) => sum + seg.percentage, 0);
  // Assert that total is close to 100% (within 1% tolerance due to rounding in source data)
  if (Math.abs(totalPercentage - 100) > 1) {
    console.warn(`RollRateMatrix: Percentages sum to ${totalPercentage.toFixed(1)}%, expected 100%`);
  }

  // Prepare export data
  const exportData = segments.map((segment) => ({
    Status: segment.label,
    'Percentage (%)': parseFloat(segment.percentage.toFixed(2)),
  }));

  return (
    <div ref={chartRef} className="w-full space-y-4">
      {/* Header with title and disclaimer */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-1">
            <h3 className="text-lg font-semibold text-gray-950 dark:text-white">
              Loan Status Distribution
            </h3>
            <ExportButtons
              chartRef={chartRef}
              data={exportData}
              filename="loan-status-distribution"
              showPNG={true}
              showCSV={true}
              showJSON={true}
              className="inline-block"
            />
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Portfolio snapshot by loan status
          </p>
        </div>
        <div className="flex items-start gap-1.5 px-3 py-2 bg-amber-50 dark:bg-amber-950 border border-amber-200 dark:border-amber-800 rounded-md shrink-0">
          <span className="text-amber-600 dark:text-amber-400 text-sm mt-0.5" aria-label="Warning">
            ⚠
          </span>
          <p className="text-xs text-amber-800 dark:text-amber-300">
            Approximation from snapshot data
          </p>
        </div>
      </div>

      {/* Stacked Bar */}
      <div className="space-y-3">
        <div className="h-8 w-full flex rounded-md overflow-hidden shadow-sm">
          {segments.map((segment) => (
            <div
              key={segment.label}
              className={`${segment.bgColor} transition-all hover:opacity-90`}
              style={{ width: `${segment.percentage}%` }}
              title={`${segment.label}: ${segment.percentage.toFixed(1)}%`}
              aria-label={`${segment.label}: ${segment.percentage.toFixed(1)}%`}
            />
          ))}
        </div>

        {/* Legend */}
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          {segments.map((segment) => (
            <div key={segment.label} className="flex items-center gap-2">
              <div
                className={`w-3 h-3 rounded-sm ${segment.bgColor}`}
                aria-hidden="true"
              />
              <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                {segment.label}
              </span>
              <span className={`text-sm font-semibold ${segment.colorClass}`}>
                {segment.percentage.toFixed(1)}%
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export interface RollRateMatrixProps {
  // Reserved for future customizability
}
