// ============================================================================
// Vintage Performance Chart Component
// Grouped bar chart showing CDR and CPR by vintage quarter
// ============================================================================

import { BarChart, Bar, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer, CartesianGrid } from 'recharts';
import { useState } from 'react';
import { InfoTooltip } from './ui/InfoTooltip';

interface VintageDataPoint {
  vintage: string;
  cdr: number;
  cpr: number;
}

export interface VintagePerformanceChartProps {
  data: Record<string, {
    originated: number;
    cdr: number;
    cpr: number;
    loan_count: number;
  }>;
}

const transformVintageData = (
  vintageCurves: Record<string, { cdr: number; cpr: number }>
): VintageDataPoint[] => {
  return Object.entries(vintageCurves)
    .map(([vintage, metrics]) => ({
      vintage,
      cdr: metrics.cdr * 100,
      cpr: metrics.cpr * 100,
    }))
    .sort((a, b) => a.vintage.localeCompare(b.vintage));
};

export function VintagePerformanceChart({ data }: VintagePerformanceChartProps) {
  const [hiddenSeries, setHiddenSeries] = useState<Set<string>>(new Set());
  const vintageData = transformVintageData(data);

  // Handle legend click to toggle series visibility
  const handleLegendClick = (data: any) => {
    const dataKey = data?.dataKey || data?.value;
    if (!dataKey || typeof dataKey !== 'string') return;

    setHiddenSeries(prev => {
      const newSet = new Set(prev);
      if (newSet.has(dataKey)) {
        newSet.delete(dataKey);
      } else {
        newSet.add(dataKey);
      }
      return newSet;
    });
  };

  return (
    <div className="bg-white rounded-lg shadow p-4 sm:p-6">
      <h2 className="text-base sm:text-lg font-semibold mb-4 flex items-center gap-2">
        Vintage Performance
        <InfoTooltip content="Performance metrics grouped by loan origination quarter. CDR (Constant Default Rate) measures defaults; CPR (Constant Prepayment Rate) measures early payoffs." />
      </h2>

      <div
        className="w-full h-[250px] sm:h-[300px]"
        role="img"
        aria-label="Grouped bar chart showing CDR (default rate) and CPR (prepayment rate) by vintage quarter. Each vintage displays two bars comparing default and prepayment performance."
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={vintageData} margin={{ top: 20, right: 10, left: 0, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis
              dataKey="vintage"
              tick={{ fontSize: 10 }}
              angle={-45}
              textAnchor="end"
              height={60}
              interval="preserveStartEnd"
            />
          <YAxis
            tickFormatter={(v) => `${v}%`}
            domain={[0, 'auto']}
          />
          <Tooltip
            formatter={(value?: number) => value !== undefined ? [`${value.toFixed(1)}%`, ''] : ['', '']}
            labelFormatter={(label) => `Vintage: ${label}`}
            contentStyle={{
              backgroundColor: '#fff',
              border: '1px solid #ccc',
              borderRadius: '4px',
            }}
          />
          <Legend
            wrapperStyle={{ cursor: 'pointer' }}
            onClick={handleLegendClick}
          />
          {!hiddenSeries.has('cdr') && (
            <Bar
              dataKey="cdr"
              name="CDR (Default)"
              fill="#ef4444"
              radius={[4, 4, 0, 0]}
            />
          )}
          {!hiddenSeries.has('cpr') && (
            <Bar
              dataKey="cpr"
              name="CPR (Prepay)"
              fill="#22c55e"
              radius={[4, 4, 0, 0]}
            />
          )}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
