// ============================================================================
// Vintage Performance Chart Component
// Grouped bar chart showing CDR and CPR by vintage quarter
// ============================================================================

import { BarChart, Bar, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { InfoTooltip } from '@/components/ui/InfoTooltip';

export interface VintagePerformanceChartProps {
  data: Record<string, {
    cdr: number;
    cpr: number;
    loan_count?: number;
  }>;
  className?: string;
}

export function VintagePerformanceChart({ data, className = '' }: VintagePerformanceChartProps) {
  const vintageData = Object.entries(data)
    .map(([vintage, metrics]) => ({
      vintage,
      cdr: metrics.cdr * 100,
      cpr: metrics.cpr * 100,
    }))
    .sort((a, b) => a.vintage.localeCompare(b.vintage));

  return (
    <div className={`bg-white rounded-lg shadow p-6 ${className}`}>
      <h2 className="text-lg font-semibold flex items-center gap-2 mb-4">
        Vintage Performance
        <InfoTooltip content="Performance metrics grouped by loan origination quarter" />
      </h2>

      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={vintageData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
          <XAxis
            dataKey="vintage"
            tick={{ fontSize: 12 }}
            angle={-45}
            textAnchor="end"
            height={60}
          />
          <YAxis
            tickFormatter={(v) => `${v}%`}
            domain={[0, 'auto']}
          />
          <Tooltip
            formatter={(value: number) => `${value.toFixed(1)}%`}
            labelFormatter={(label) => `Vintage: ${label}`}
          />
          <Legend />
          <Bar
            dataKey="cdr"
            name="CDR (Default)"
            fill="#ef4444"
            radius={[4, 4, 0, 0]}
          />
          <Bar
            dataKey="cpr"
            name="CPR (Prepay)"
            fill="#22c55e"
            radius={[4, 4, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
