import { useRef } from 'react';
import { rollRates } from '@/lib/data/loader';
import { ExportButtons } from './ui/ExportButtons';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';

interface RollRateSegment {
  label: string;
  percentage: number;
  colorClass: string;
  bgColor: string;
  color: string; // Hex color for Recharts
}

/**
 * LoanStatusDistribution - Displays portfolio breakdown by final loan status
 *
 * IMPORTANT: This is NOT a roll rate transition matrix.
 *
 * A true roll rate matrix would show transition probabilities between states
 * (e.g., "30% of 30-day delinquent loans become 60-day delinquent each month").
 * That calculation requires loan-level monthly payment history, which the
 * Lending Club public dataset does not provide.
 *
 * This component instead shows the portfolio's final status distribution
 * at the data snapshot date - useful for understanding portfolio composition,
 * but not for modeling delinquency transitions.
 *
 * Categories (from roll-rates.json):
 * - Current (blue): Loans that are current on payments
 * - In Grace (green): Loans in grace period
 * - Late 16-30 (yellow): Loans 16-30 days past due
 * - Late 31-120 (orange): Loans 31-120 days past due
 * - Default (red): Loans that have defaulted/charged off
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
      color: '#3b82f6', // blue-500
    },
    {
      label: 'In Grace',
      percentage: (distribution['In_Grace'] ?? 0) * 100,
      colorClass: 'text-green-700 dark:text-green-400',
      bgColor: 'bg-green-500',
      color: '#22c55e', // green-500
    },
    {
      label: 'Late 16-30',
      percentage: (distribution['Late_16_30'] ?? 0) * 100,
      colorClass: 'text-yellow-700 dark:text-yellow-400',
      bgColor: 'bg-yellow-500',
      color: '#eab308', // yellow-500
    },
    {
      label: 'Late 31-120',
      percentage: (distribution['Late_31_120'] ?? 0) * 100,
      colorClass: 'text-orange-700 dark:text-orange-400',
      bgColor: 'bg-orange-500',
      color: '#f97316', // orange-500
    },
    {
      label: 'Default',
      percentage: (distribution['Default'] ?? 0) * 100,
      colorClass: 'text-red-700 dark:text-red-400',
      bgColor: 'bg-red-500',
      color: '#ef4444', // red-500
    },
  ].sort((a, b) => b.percentage - a.percentage); // Sort by percentage descending

  // Verify percentages sum to approximately 100%
  const totalPercentage = segments.reduce((sum, seg) => sum + seg.percentage, 0);
  // Assert that total is close to 100% (within 1% tolerance due to rounding in source data)
  if (Math.abs(totalPercentage - 100) > 1) {
    console.warn(`RollRateMatrix: Percentages sum to ${totalPercentage.toFixed(1)}%, expected 100%`);
  }

  // Prepare chart data for Recharts
  const chartData = segments.map((segment) => ({
    name: segment.label,
    value: segment.percentage,
    color: segment.color,
  }));

  // Prepare export data
  const exportData = segments.map((segment) => ({
    Status: segment.label,
    'Percentage (%)': parseFloat(segment.percentage.toFixed(2)),
  }));

  // Custom tooltip component
  const CustomTooltip = ({ active, payload }: any) => {
    if (!active || !payload || !payload[0]) return null;
    const data = payload[0];
    return (
      <div className="bg-white border border-gray-300 rounded p-3 shadow-lg">
        <p className="font-semibold mb-1">{data.name}</p>
        <p className="text-sm" style={{ color: data.payload.color }}>
          {data.value.toFixed(1)}%
        </p>
      </div>
    );
  };

  // Custom legend component
  const renderLegend = () => {
    return (
      <div className="flex flex-wrap justify-center gap-x-6 gap-y-2 mt-4">
        {segments.map((segment) => (
          <div key={segment.label} className="flex items-center gap-2">
            <div
              className={`w-3 h-3 rounded-sm`}
              style={{ backgroundColor: segment.color }}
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
    );
  };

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
        <div className="flex items-start gap-1.5 px-3 py-2 bg-amber-50 dark:bg-amber-950 border border-amber-200 dark:border-amber-800 rounded-md shrink-0 max-w-xs">
          <span className="text-amber-600 dark:text-amber-400 text-sm mt-0.5 shrink-0" aria-label="Note">
            ℹ
          </span>
          <p className="text-xs text-amber-800 dark:text-amber-300">
            Final status distribution, not a transition matrix. Monthly payment history required for roll rates is unavailable in this dataset.
          </p>
        </div>
      </div>

      {/* Donut Chart */}
      <div className="w-full h-80">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={chartData}
              cx="50%"
              cy="50%"
              innerRadius="60%"
              outerRadius="80%"
              paddingAngle={2}
              dataKey="value"
              label={({ name, value }) => `${name}: ${value.toFixed(1)}%`}
              labelLine={true}
            >
              {chartData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip content={<CustomTooltip />} />
          </PieChart>
        </ResponsiveContainer>
      </div>

      {/* Legend */}
      {renderLegend()}
    </div>
  );
}

export interface RollRateMatrixProps {
  // Reserved for future customizability
}
