// ============================================================================
// Cash Flow Chart Component
// Stacked area chart showing monthly cash flows by category
// ============================================================================

import { AreaChart, Area, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer, CartesianGrid } from 'recharts';
import { useState, useRef, useCallback, useEffect } from 'react';
import { InfoTooltip } from '../ui/InfoTooltip';
import { ExportButtons } from '../ui/ExportButtons';
import type { MonthlyCashFlow } from '@/lib/types';
import { trackChartRender } from '@/lib/performance';

export interface CashFlowChartProps {
  cashFlows: MonthlyCashFlow[];
}

interface ChartDataPoint {
  month: number;
  principal: number;
  interest: number;
  prepay: number;
  recovery: number;
  defaults: number;
}

/**
 * Transform cash flow data for stacked area chart
 * Defaults are negated to show below axis
 */
function transformCashFlowData(cashFlows: MonthlyCashFlow[]): ChartDataPoint[] {
  return cashFlows.map(cf => ({
    month: cf.month,
    principal: cf.scheduledPrincipal,
    interest: cf.scheduledInterest,
    prepay: cf.prepayment,
    recovery: cf.recovery,
    defaults: -cf.defaultPrincipal, // Negative for below-axis rendering
  }));
}

/**
 * Custom tooltip formatter that handles negative values for defaults
 */
const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload) return null;

  return (
    <div className="bg-white border border-gray-300 rounded p-3 shadow-lg">
      <p className="font-semibold mb-2">Month {label}</p>
      {payload.map((entry: any, index: number) => {
        // For defaults, show absolute value with negative sign in label
        const value = entry.dataKey === 'defaults' ? Math.abs(entry.value) : entry.value;
        const isNegative = entry.dataKey === 'defaults' && entry.value < 0;

        return (
          <p key={`item-${index}`} style={{ color: entry.color }} className="text-sm">
            {entry.name}: {isNegative ? '-' : ''}${value.toLocaleString('en-US', {
              minimumFractionDigits: 0,
              maximumFractionDigits: 0
            })}
          </p>
        );
      })}
      <p className="text-sm font-semibold mt-2 pt-2 border-t">
        Net: ${payload.reduce((sum: number, p: any) => sum + p.value, 0).toLocaleString('en-US', {
          minimumFractionDigits: 0,
          maximumFractionDigits: 0
        })}
      </p>
    </div>
  );
};

export function CashFlowChart({ cashFlows }: CashFlowChartProps) {
  const [hiddenSeries, setHiddenSeries] = useState<Set<string>>(new Set());
  const [showDataTable, setShowDataTable] = useState(false);
  const chartRef = useRef<HTMLDivElement>(null);

  const chartData = transformCashFlowData(cashFlows);

  // Track chart render performance
  useEffect(() => {
    const startTime = performance.now();

    // Use requestAnimationFrame to measure after render is complete
    requestAnimationFrame(() => {
      const duration = performance.now() - startTime;
      trackChartRender('CashFlowChart', duration, {
        data_points: chartData.length,
        hidden_series_count: hiddenSeries.size,
      });
    });
  }, [chartData.length, hiddenSeries.size]);

  // Handle legend click to toggle series visibility
  const handleLegendClick = useCallback((dataKey: string) => {
    setHiddenSeries(prev => {
      const newSet = new Set(prev);
      if (newSet.has(dataKey)) {
        newSet.delete(dataKey);
      } else {
        newSet.add(dataKey);
      }
      return newSet;
    });
  }, []);

  // Custom legend renderer with strikethrough for hidden series
  const renderCustomLegend = useCallback((props: any) => {
    const { payload } = props;
    if (!payload) return null;

    return (
      <ul className="flex flex-wrap justify-center gap-4 pt-2">
        {payload.map((entry: any, index: number) => {
          const isHidden = hiddenSeries.has(entry.dataKey);
          return (
            <li
              key={`legend-${index}`}
              className="flex items-center gap-2 cursor-pointer select-none"
              onClick={() => handleLegendClick(entry.dataKey)}
            >
              <span
                className="inline-block w-3 h-3 rounded-sm"
                style={{ backgroundColor: entry.color }}
              />
              <span
                className={`text-sm ${isHidden ? 'line-through text-gray-400' : 'text-gray-700'}`}
              >
                {entry.value}
              </span>
            </li>
          );
        })}
      </ul>
    );
  }, [hiddenSeries, handleLegendClick]);

  // Calculate Y-axis domain to accommodate both positive and negative values
  const maxPositive = Math.max(
    ...chartData.map(d =>
      (hiddenSeries.has('principal') ? 0 : d.principal) +
      (hiddenSeries.has('interest') ? 0 : d.interest) +
      (hiddenSeries.has('prepay') ? 0 : d.prepay) +
      (hiddenSeries.has('recovery') ? 0 : d.recovery)
    )
  );
  const maxNegative = Math.min(
    ...chartData.map(d => hiddenSeries.has('defaults') ? 0 : d.defaults)
  );

  // Add 10% padding
  const yDomain = [
    Math.floor(maxNegative * 1.1),
    Math.ceil(maxPositive * 1.1)
  ];

  // Prepare export data with proper formatting
  const exportData = cashFlows.map((cf) => ({
    Month: cf.month,
    'Scheduled Principal': cf.scheduledPrincipal,
    'Scheduled Interest': cf.scheduledInterest,
    Prepayment: cf.prepayment,
    Recovery: cf.recovery,
    'Default Principal': cf.defaultPrincipal,
    'Net Cash Flow':
      cf.scheduledPrincipal +
      cf.scheduledInterest +
      cf.prepayment +
      cf.recovery -
      cf.defaultPrincipal,
  }));

  return (
    <div ref={chartRef} className="bg-white rounded-lg shadow p-6 relative z-10">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold flex items-center gap-2">
          Monthly Cash Flows
          <InfoTooltip content="Stacked area chart showing cash flow components. Principal (blue), Interest (green), Prepayment (purple), Recovery (teal) stack above axis. Defaults (red) appear below axis as outflows." />
        </h2>
        <ExportButtons
          chartRef={chartRef}
          data={exportData}
          filename="monthly-cash-flows"
          showPNG={true}
          showCSV={true}
          showJSON={true}
        />
      </div>

      <div
        role="img"
        aria-label="Stacked area chart showing monthly cash flows by category. Positive flows (Principal, Interest, Prepayment, Recovery) stack above the axis, while Defaults appear below as outflows."
      >
        <ResponsiveContainer width="100%" height={400}>
          <AreaChart
            data={chartData}
            margin={{ top: 20, right: 30, left: 20, bottom: 40 }}
            stackOffset="sign"
          >
          <defs>
            <linearGradient id="colorPrincipal" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.8}/>
              <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.3}/>
            </linearGradient>
            <linearGradient id="colorInterest" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#22c55e" stopOpacity={0.8}/>
              <stop offset="95%" stopColor="#22c55e" stopOpacity={0.3}/>
            </linearGradient>
            <linearGradient id="colorPrepay" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#a855f7" stopOpacity={0.8}/>
              <stop offset="95%" stopColor="#a855f7" stopOpacity={0.3}/>
            </linearGradient>
            <linearGradient id="colorRecovery" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#14b8a6" stopOpacity={0.8}/>
              <stop offset="95%" stopColor="#14b8a6" stopOpacity={0.3}/>
            </linearGradient>
            <linearGradient id="colorDefaults" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3}/>
              <stop offset="95%" stopColor="#ef4444" stopOpacity={0.8}/>
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis
            dataKey="month"
            label={{ value: 'Month', position: 'insideBottom', offset: -10 }}
            tick={{ fontSize: 12 }}
          />
          <YAxis
            label={{ value: 'Cash Flow ($)', angle: -90, position: 'insideLeft' }}
            tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`}
            domain={yDomain}
          />
          <Tooltip content={<CustomTooltip />} />
          <Legend
            wrapperStyle={{ paddingTop: '10px' }}
            content={renderCustomLegend}
          />

          {/* Positive cash flows - stack above axis */}
          <Area
            type="monotone"
            dataKey="principal"
            name="Principal"
            stackId="positive"
            stroke="#3b82f6"
            fill="url(#colorPrincipal)"
            hide={hiddenSeries.has('principal')}
          />
          <Area
            type="monotone"
            dataKey="interest"
            name="Interest"
            stackId="positive"
            stroke="#22c55e"
            fill="url(#colorInterest)"
            hide={hiddenSeries.has('interest')}
          />
          <Area
            type="monotone"
            dataKey="prepay"
            name="Prepayment"
            stackId="positive"
            stroke="#a855f7"
            fill="url(#colorPrepay)"
            hide={hiddenSeries.has('prepay')}
          />
          <Area
            type="monotone"
            dataKey="recovery"
            name="Recovery"
            stackId="positive"
            stroke="#14b8a6"
            fill="url(#colorRecovery)"
            hide={hiddenSeries.has('recovery')}
          />

          {/* Negative cash flows - stack below axis */}
          <Area
            type="monotone"
            dataKey="defaults"
            name="Defaults"
            stackId="negative"
            stroke="#ef4444"
            fill="url(#colorDefaults)"
            hide={hiddenSeries.has('defaults')}
          />
        </AreaChart>
      </ResponsiveContainer>
      </div>

      {/* Data Table Toggle */}
      <div className="mt-4 border-t pt-4">
        <button
          onClick={() => setShowDataTable(!showDataTable)}
          className="flex items-center gap-2 text-sm font-medium text-gray-700 hover:text-gray-900 transition-colors"
          aria-expanded={showDataTable}
          aria-controls="cashflow-data-table"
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
          <div id="cashflow-data-table" className="mt-4 overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <caption className="sr-only">
                Monthly Cash Flows - Tabular data showing all cash flow components by month
              </caption>
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50">
                  <th className="py-3 px-4 text-left font-medium text-gray-700">Month</th>
                  <th className="py-3 px-4 text-right font-medium text-gray-700">Principal</th>
                  <th className="py-3 px-4 text-right font-medium text-gray-700">Interest</th>
                  <th className="py-3 px-4 text-right font-medium text-gray-700">Prepayment</th>
                  <th className="py-3 px-4 text-right font-medium text-gray-700">Recovery</th>
                  <th className="py-3 px-4 text-right font-medium text-gray-700">Defaults</th>
                  <th className="py-3 px-4 text-right font-medium text-gray-700">Net Cash Flow</th>
                </tr>
              </thead>
              <tbody>
                {cashFlows.map((cf) => {
                  const netCashFlow = cf.scheduledPrincipal + cf.scheduledInterest + cf.prepayment + cf.recovery - cf.defaultPrincipal;
                  return (
                    <tr key={cf.month} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="py-3 px-4 text-gray-900">{cf.month}</td>
                      <td className="py-3 px-4 text-right text-gray-700">
                        ${cf.scheduledPrincipal.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
                      </td>
                      <td className="py-3 px-4 text-right text-gray-700">
                        ${cf.scheduledInterest.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
                      </td>
                      <td className="py-3 px-4 text-right text-gray-700">
                        ${cf.prepayment.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
                      </td>
                      <td className="py-3 px-4 text-right text-gray-700">
                        ${cf.recovery.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
                      </td>
                      <td className="py-3 px-4 text-right text-red-600">
                        -${cf.defaultPrincipal.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
                      </td>
                      <td className="py-3 px-4 text-right text-gray-900 font-medium">
                        ${netCashFlow.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
