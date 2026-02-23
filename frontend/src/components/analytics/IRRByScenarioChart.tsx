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
import { useRef, useState } from 'react';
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
  const [showDataTable, setShowDataTable] = useState(false);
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

      {/* Data Table Toggle */}
      <div className="mt-4 border-t pt-4">
        <button
          onClick={() => setShowDataTable(!showDataTable)}
          className="flex items-center gap-2 text-sm font-medium text-gray-700 hover:text-gray-900 transition-colors"
          aria-expanded={showDataTable}
          aria-controls="irr-scenario-data-table"
        >
          <svg
            className={`w-4 h-4 transition-transform ${showDataTable ? 'rotate-90' : ''}`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
          {showDataTable ? 'Hide' : 'Show'} Data Table
        </button>

        {showDataTable && (
          <div id="irr-scenario-data-table" className="mt-4 overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <caption className="sr-only">
                IRR by Scenario - Tabular data showing Internal Rate of Return for each scenario with target comparison
              </caption>
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50">
                  <th className="py-3 px-4 text-left font-medium text-gray-700">Scenario</th>
                  <th className="py-3 px-4 text-right font-medium text-gray-700">IRR (%)</th>
                  <th className="py-3 px-4 text-right font-medium text-gray-700">vs. Target</th>
                </tr>
              </thead>
              <tbody>
                {chartData.map((item, index) => {
                  const vsTarget = item.irr - targetIRRPercent;
                  const meetsTarget = item.irr >= targetIRRPercent;
                  return (
                    <tr key={index} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="py-3 px-4 text-gray-900 flex items-center gap-2">
                        <span
                          className="inline-block w-3 h-3 rounded-sm"
                          style={{ backgroundColor: item.color }}
                          aria-hidden="true"
                        />
                        {item.name}
                      </td>
                      <td className="py-3 px-4 text-right text-gray-700 font-medium">
                        {item.irr.toFixed(2)}%
                      </td>
                      <td className={`py-3 px-4 text-right font-medium ${meetsTarget ? 'text-green-600' : 'text-red-600'}`}>
                        {vsTarget >= 0 ? '+' : ''}{vsTarget.toFixed(2)}%
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="bg-gray-50 font-medium">
                  <td className="py-3 px-4 text-gray-700">Target IRR</td>
                  <td className="py-3 px-4 text-right text-gray-900">{targetIRRPercent.toFixed(1)}%</td>
                  <td className="py-3 px-4"></td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
