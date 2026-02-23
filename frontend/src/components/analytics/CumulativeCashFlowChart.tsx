// ============================================================================
// Cumulative Cash Flow Chart Component
// Multi-line chart showing cumulative cash received over time by scenario
// ============================================================================

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  ReferenceLine,
  Legend,
} from 'recharts';
import { useRef, useState } from 'react';
import { InfoTooltip } from '../ui/InfoTooltip';
import { ExportButtons } from '../ui/ExportButtons';
import { projectCashFlows } from '@/lib/calculations/cashflow';
import type { Scenario } from '@/lib/types';

export interface CumulativeCashFlowChartProps {
  scenarios: Scenario[];
  upb: number;      // Unpaid principal balance
  wac: number;      // Weighted avg coupon (annual decimal, e.g., 0.125 for 12.5%)
  wam: number;      // Weighted avg maturity (months)
}

interface ChartDataPoint {
  month: number;
  [scenarioId: string]: number; // Dynamic keys for each scenario
}

/**
 * Calculate cumulative cash flows for all scenarios
 */
function calculateCumulativeCashFlows(
  scenarios: Scenario[],
  upb: number,
  wac: number,
  wam: number
): { data: ChartDataPoint[]; purchasePrice: number } {
  // Calculate purchase price from first scenario (assuming same price for all)
  const purchasePrice = upb * (scenarios[0]?.price || 1.0);

  // Project cash flows for each scenario
  const scenarioCashFlows = scenarios.map((scenario) => {
    const cashFlows = projectCashFlows({
      upb,
      wac,
      wam,
      cdr: scenario.cdr / 100, // Convert percentage to decimal
      cpr: scenario.cpr / 100,
      lossSeverity: scenario.lossSeverity,
      recoveryLag: scenario.recoveryLag,
    });

    // Calculate cumulative cash flows
    let cumulative = 0;
    return cashFlows.map((cf) => {
      cumulative += cf.netCashFlow;
      return {
        month: cf.month,
        cumulative,
      };
    });
  });

  // Merge all scenario data into single data points (keyed by month)
  const maxMonths = 60;
  const chartData: ChartDataPoint[] = [];

  for (let month = 0; month <= maxMonths; month++) {
    const dataPoint: ChartDataPoint = { month };

    scenarios.forEach((scenario, index) => {
      const scenarioData = scenarioCashFlows[index];

      if (month === 0) {
        // Month 0: no cash received yet
        dataPoint[scenario.id] = 0;
      } else {
        // Find the cash flow for this month (or use last available)
        const cfPoint = scenarioData.find((cf) => cf.month === month);
        const lastCfPoint = scenarioData[scenarioData.length - 1];

        // Use the cash flow if found, otherwise use the last value (fully paid out)
        dataPoint[scenario.id] = cfPoint ? cfPoint.cumulative : (lastCfPoint?.cumulative || 0);
      }
    });

    chartData.push(dataPoint);
  }

  return { data: chartData, purchasePrice };
}

/**
 * Custom tooltip showing cumulative cash for each scenario at a given month
 */
const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div className="bg-white border border-gray-300 rounded p-3 shadow-lg">
      <p className="font-semibold mb-2">Month {label}</p>
      {payload.map((entry: any) => (
        <p key={entry.dataKey} className="text-sm" style={{ color: entry.stroke }}>
          {entry.name}: ${(entry.value / 1000).toFixed(1)}K
        </p>
      ))}
    </div>
  );
};

export function CumulativeCashFlowChart({
  scenarios,
  upb,
  wac,
  wam,
}: CumulativeCashFlowChartProps) {
  const chartRef = useRef<HTMLDivElement>(null);
  const [showDataTable, setShowDataTable] = useState(false);
  const { data, purchasePrice } = calculateCumulativeCashFlows(scenarios, upb, wac, wam);

  // Prepare export data with scenario names instead of IDs
  const exportData = data.map((dataPoint) => {
    const row: any = { Month: dataPoint.month };
    scenarios.forEach((scenario) => {
      row[scenario.name] = dataPoint[scenario.id];
    });
    return row;
  });

  return (
    <div ref={chartRef} className="bg-white rounded-lg shadow p-4 sm:p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-base sm:text-lg font-semibold flex items-center gap-2">
          Cumulative Cash Flow by Scenario
          <InfoTooltip content="Cumulative cash received over time for each scenario. Horizontal line shows purchase price (break-even point)." />
        </h2>
        <ExportButtons
          chartRef={chartRef}
          data={exportData}
          filename="cumulative-cash-flow"
          showPNG={true}
          showCSV={true}
          showJSON={true}
        />
      </div>

      <div
        role="img"
        aria-label={`Multi-line chart showing cumulative cash flow received over time for ${scenarios.length} scenarios. Horizontal reference line indicates purchase price (break-even point). X-axis shows months (0-60), Y-axis shows cumulative cash in dollars.`}
      >
        <ResponsiveContainer width="100%" height={400}>
          <LineChart
            data={data}
            margin={{ top: 20, right: 30, left: 60, bottom: 20 }}
          >
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />

          <XAxis
            dataKey="month"
            label={{
              value: 'Months',
              position: 'insideBottom',
              offset: -10,
            }}
            domain={[0, 60]}
          />

          <YAxis
            tickFormatter={(v) => `$${(v / 1000).toFixed(0)}K`}
            label={{
              value: 'Cumulative Cash ($)',
              angle: -90,
              position: 'insideLeft',
              offset: 10,
            }}
          />

          <Tooltip content={<CustomTooltip />} />

          <Legend
            wrapperStyle={{ paddingTop: '20px' }}
            formatter={(value) => {
              const scenario = scenarios.find((s) => s.id === value);
              return scenario?.name || value;
            }}
          />

          {/* Purchase price reference line (break-even) */}
          <ReferenceLine
            y={purchasePrice}
            stroke="#6b7280"
            strokeDasharray="5 5"
            strokeWidth={2}
            label={{
              value: `Purchase Price: $${(purchasePrice / 1000).toFixed(0)}K`,
              position: 'right',
              fill: '#6b7280',
              fontSize: 12,
            }}
          />

          {/* Draw a line for each scenario */}
          {scenarios.map((scenario) => (
            <Line
              key={scenario.id}
              type="monotone"
              dataKey={scenario.id}
              stroke={scenario.color}
              strokeWidth={2}
              dot={false}
              name={scenario.name}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
      </div>

      {/* Data Table Toggle */}
      <div className="mt-4 border-t pt-4">
        <button
          onClick={() => setShowDataTable(!showDataTable)}
          className="flex items-center gap-2 text-sm font-medium text-gray-700 hover:text-gray-900 transition-colors"
          aria-expanded={showDataTable}
          aria-controls="cumulative-cashflow-data-table"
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
          <div id="cumulative-cashflow-data-table" className="mt-4 overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <caption className="sr-only">
                Cumulative Cash Flow by Scenario - Tabular data showing cumulative cash received over time for each scenario
              </caption>
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50">
                  <th className="py-3 px-4 text-left font-medium text-gray-700">Month</th>
                  {scenarios.map((scenario) => (
                    <th key={scenario.id} className="py-3 px-4 text-right font-medium text-gray-700">
                      <div className="flex items-center justify-end gap-2">
                        <span
                          className="inline-block w-3 h-3 rounded-full"
                          style={{ backgroundColor: scenario.color }}
                          aria-hidden="true"
                        />
                        {scenario.name}
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.filter((_, index) => index % 6 === 0 || index === data.length - 1).map((row) => (
                  <tr key={row.month} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-3 px-4 text-gray-900">{row.month}</td>
                    {scenarios.map((scenario) => {
                      const value = row[scenario.id];
                      const meetsTarget = value >= purchasePrice;
                      return (
                        <td
                          key={scenario.id}
                          className={`py-3 px-4 text-right ${meetsTarget ? 'text-green-700' : 'text-gray-700'}`}
                        >
                          ${(value / 1000).toFixed(1)}K
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-gray-50 font-medium">
                  <td className="py-3 px-4 text-gray-700">Purchase Price (Break-even)</td>
                  <td colSpan={scenarios.length} className="py-3 px-4 text-right text-gray-900">
                    ${(purchasePrice / 1000).toFixed(1)}K
                  </td>
                </tr>
              </tfoot>
            </table>
            <p className="text-xs text-gray-500 mt-2">
              Note: Table shows every 6th month for readability. Export CSV for full data.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
