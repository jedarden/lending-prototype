import { rollRates } from '@/lib/data/loader';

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
 */
export function RollRateMatrix() {
  const distribution = rollRates.distribution;

  // Aggregate late statuses (30dpd, 60dpd, 90dpd) into single "Late" category
  const lateTotal = (distribution['30dpd'] || 0) + (distribution['60dpd'] || 0) + (distribution['90dpd'] || 0);

  const segments: RollRateSegment[] = [
    {
      label: 'Fully Paid',
      percentage: distribution.paid_off * 100,
      colorClass: 'text-green-700 dark:text-green-400',
      bgColor: 'bg-green-500',
    },
    {
      label: 'Current',
      percentage: distribution.current * 100,
      colorClass: 'text-blue-700 dark:text-blue-400',
      bgColor: 'bg-blue-500',
    },
    {
      label: 'Late',
      percentage: lateTotal * 100,
      colorClass: 'text-yellow-700 dark:text-yellow-400',
      bgColor: 'bg-yellow-500',
    },
    {
      label: 'Charged Off',
      percentage: distribution.charged_off * 100,
      colorClass: 'text-red-700 dark:text-red-400',
      bgColor: 'bg-red-500',
    },
  ].sort((a, b) => b.percentage - a.percentage); // Sort by percentage descending

  // Verify percentages sum to approximately 100%
  const totalPercentage = segments.reduce((sum, seg) => sum + seg.percentage, 0);
  // Assert that total is close to 100% (within 0.1% tolerance)
  if (Math.abs(totalPercentage - 100) > 0.1) {
    console.warn(`RollRateMatrix: Percentages sum to ${totalPercentage.toFixed(1)}%, expected 100%`);
  }

  return (
    <div className="w-full space-y-4">
      {/* Header with title and disclaimer */}
      <div className="flex items-start justify-between">
        <div>
          <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            Loan Status Distribution
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Portfolio snapshot by loan status
          </p>
        </div>
        <div className="flex items-start gap-1.5 px-3 py-2 bg-amber-50 dark:bg-amber-950 border border-amber-200 dark:border-amber-800 rounded-md max-w-[240px]">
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

        {/* Verification - Total Percentage (hidden in production, useful for debugging) */}
        {/* Uncomment to verify percentages sum to 100% */}
        {/* <div className="text-xs text-slate-500">
          Total: {totalPercentage.toFixed(1)}% {Math.abs(totalPercentage - 100) < 0.1 ? '✓' : '⚠'}
        </div> */}
      </div>
    </div>
  );
}

export interface RollRateMatrixProps {
  // Reserved for future customizability
}
