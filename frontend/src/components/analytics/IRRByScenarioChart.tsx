// ============================================================================
// IRR by Scenario Chart Component
// Horizontal bar chart showing IRR performance across scenarios
// ============================================================================

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  ReferenceLine,
  Cell,
} from 'recharts';
import { useRef } from 'react';
import { InfoTooltip } from '../ui/InfoTooltip';
import { ExportButtons } from '../ui/ExportButtons';
import type { Scenario } from '@/lib/types';

export interface IRRByScenarioChartProps {
  scenarios: Scenario[];
  targetIRR?: number; // Target IRR as decimal (e.g., 0.10 for 10%)
}

interface ChartDataPoint {
  name: string;
  irr: number;
  color: string;
}

/**
 * Transform scenario data for horizontal bar chart
 * Sorted by IRR (best at top)
 */
function transformScenarioData(scenarios: Scenario[]): ChartDataPoint[] {
  return scenarios
    .map((scenario) => ({
      name: scenario.name,
      irr: scenario.irr,
      color: scenario.color,
    }))
    .sort((a, b) => b.irr - a.irr); // Sort descending (best at top)
}

/**
 * Custom tooltip for IRR values
 */
const CustomTooltip = ({ active, payload }: any) => {
  if (!active || !payload || !payload[0]) return null;

  const data = payload[0].payload;

  return (
    <div className="bg-white border border-gray-300 rounded p-3 shadow-lg">
      <p className="font-semibold mb-1">{data.name}</p>
      <p className="text-sm" style={{ color: data.color }}>
        IRR: {data.irr.toFixed(2)}%
      </p>
    </div>
  );
};

export function IRRByScenarioChart({
  scenarios,
  targetIRR = 0.10,
}: IRRByScenarioChartProps) {
  const chartRef = useRef<HTMLDivElement>(null);
  const chartData = transformScenarioData(scenarios);

  // Calculate domain for better visualization
  const irrValues = chartData.map((d) => d.irr);
  const minIRR = Math.min(...irrValues);
  const maxIRR = Math.max(...irrValues);
  const targetIRRPercent = targetIRR * 100;

  // Extend domain to include target if needed
  const domainMin = Math.min(minIRR, targetIRRPercent) * 0.9;
  const domainMax = Math.max(maxIRR, targetIRRPercent) * 1.1;

  // Prepare export data
  const exportData = chartData.map((item) => ({
    Scenario: item.name,
    'IRR (%)': item.irr,
  }));

  return (
    <div ref={chartRef} className="bg-white rounded-lg shadow p-4 sm:p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-base sm:text-lg font-semibold flex items-center gap-2">
          IRR by Scenario
          <InfoTooltip content="Internal Rate of Return (IRR) for each scenario, sorted from best to worst. Dashed line indicates target IRR." />
        </h2>
        <ExportButtons
          chartRef={chartRef}
          data={exportData}
          filename="irr-by-scenario"
          showPNG={true}
          showCSV={true}
          showJSON={true}
        />
      </div>

      <div
        role="img"
        aria-label={`Horizontal bar chart showing Internal Rate of Return (IRR) for ${scenarios.length} scenarios, sorted from best to worst. Dashed line indicates target IRR of ${(targetIRR * 100).toFixed(1)}%.`}
      >
        <ResponsiveContainer width="100%" height={300}>
          <BarChart
            data={chartData}
            layout="vertical"
            margin={{ top: 20, right: 30, left: 100, bottom: 20 }}
          >
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis
            type="number"
            tickFormatter={(v) => `${v.toFixed(1)}%`}
            domain={[domainMin, domainMax]}
            label={{
              value: 'IRR (%)',
              position: 'insideBottom',
              offset: -10,
            }}
          />
          <YAxis
            type="category"
            dataKey="name"
            tick={{ fontSize: 12 }}
            width={90}
          />
          <Tooltip content={<CustomTooltip />} />

          {/* Target IRR reference line */}
          <ReferenceLine
            x={targetIRRPercent}
            stroke="#6b7280"
            strokeDasharray="5 5"
            strokeWidth={2}
            label={{
              value: `Target: ${targetIRRPercent.toFixed(1)}%`,
              position: 'top',
              fill: '#6b7280',
              fontSize: 12,
            }}
          />

          <Bar dataKey="irr" radius={[0, 4, 4, 0]}>
            {chartData.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.color} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
      </div>
    </div>
  );
}
