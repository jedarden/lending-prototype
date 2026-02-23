// ============================================================================
// Cumulative Curves Chart Component
// Multi-line chart showing cumulative CDR/CPR over loan age by vintage
// ============================================================================

import { LineChart, Line, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer, CartesianGrid, type LegendProps } from 'recharts';
import { useState, useRef, useEffect } from 'react';
import { InfoTooltip } from './ui/InfoTooltip';
import { ExportButtons } from './ui/ExportButtons';
import type { CumulativeCurves } from '@/lib/types';
import { trackChartRender } from '@/lib/performance';

interface ChartDataPoint {
  month: number;
  [vintage: string]: number | string;
}

export interface CumulativeCurvesChartProps {
  data: CumulativeCurves;
}

// Color palette for vintages - distinct colors for multiple lines
const VINTAGE_COLORS = [
  '#2563eb', // blue
  '#dc2626', // red
  '#16a34a', // green
  '#9333ea', // purple
  '#ea580c', // orange
  '#0891b2', // cyan
  '#db2777', // pink
  '#ca8a04', // yellow
  '#4b5563', // gray
  '#7c3aed', // violet
];

// Format vintage labels for display (e.g., "2014.0Q1.0" -> "2014 Q1")
function formatVintageLabel(vintage: string): string {
  return vintage.replace('.0Q', ' Q').replace('.0', '');
}

/**
 * Custom legend renderer that shows strikethrough for hidden series
 */
interface CustomLegendProps extends LegendProps {
  payload?: readonly any[];
  hiddenVintages: Set<string>;
  onLegendClick: (dataKey: string) => void;
}

function CustomLegend({ payload, hiddenVintages, onLegendClick }: CustomLegendProps) {
  if (!payload) return null;

  return (
    <div className="flex flex-wrap justify-center gap-4 pt-3">
      {payload.map((entry: any, index: number) => {
        const dataKey = entry.dataKey;
        const displayName = entry.value;
        if (!dataKey) return null;
        const isHidden = hiddenVintages.has(String(dataKey));
        return (
          <button
            key={`legend-${index}`}
            onClick={() => onLegendClick(String(dataKey))}
            className="flex items-center gap-2 cursor-pointer hover:opacity-80 transition-opacity"
            style={{ textDecoration: isHidden ? 'line-through' : 'none' }}
          >
            <span
              className="w-4 h-0.5"
              style={{ backgroundColor: entry.color }}
            />
            <span
              className="text-sm"
              style={{
                color: isHidden ? '#9ca3af' : '#374151',
                textDecoration: isHidden ? 'line-through' : 'none'
              }}
            >
              {formatVintageLabel(String(displayName))}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/**
 * Transform cumulative curves data for Recharts line chart
 * Each vintage becomes a series, with month as x-axis
 */
function transformCumulativeData(
  cumulativeCurves: CumulativeCurves,
  metric: 'cdr' | 'cpr'
): ChartDataPoint[] {
  // Get all unique month values across all vintages
  const allMonths = new Set<number>();
  Object.values(cumulativeCurves).forEach(vintage => {
    vintage.monthly_curves.forEach(point => {
      allMonths.add(point.month);
    });
  });

  // Sort months and create data points
  const sortedMonths = Array.from(allMonths).sort((a, b) => a - b);

  // Map each vintage to a key in the data
  return sortedMonths.map(month => {
    const dataPoint: ChartDataPoint = { month };

    Object.entries(cumulativeCurves).forEach(([vintage, vintageData]) => {
      const curvePoint = vintageData.monthly_curves.find(p => p.month === month);
      const value = metric === 'cdr'
        ? curvePoint?.cumulative_cdr
        : curvePoint?.cumulative_cpr;
      dataPoint[vintage] = value ?? 0;
    });

    return dataPoint;
  });
}

export function CumulativeCurvesChart({ data }: CumulativeCurvesChartProps) {
  const [metric, setMetric] = useState<'cdr' | 'cpr'>('cdr');
  const [hiddenVintages, setHiddenVintages] = useState<Set<string>>(new Set());
  const chartRef = useRef<HTMLDivElement>(null);

  const chartData = transformCumulativeData(data, metric);
  const vintages = Object.keys(data).sort();

  // Track chart render performance
  useEffect(() => {
    const startTime = performance.now();

    // Use requestAnimationFrame to measure after render is complete
    requestAnimationFrame(() => {
      const duration = performance.now() - startTime;
      trackChartRender('CumulativeCurvesChart', duration, {
        metric,
        data_points: chartData.length,
        vintages_count: vintages.length,
        hidden_count: hiddenVintages.size,
      });
    });
  }, [chartData, metric, vintages.length, hiddenVintages.size]);

  const metricDescription = metric === 'cdr'
    ? 'Cumulative Default Rate shows the total percentage of loans that have defaulted over time.'
    : 'Cumulative Prepayment Rate shows the total percentage of loans that have paid off early over time.';

  // Handle legend click to toggle vintage visibility
  const handleLegendClick = (dataKey: string) => {
    if (!dataKey || typeof dataKey !== 'string') return;

    setHiddenVintages(prev => {
      const newSet = new Set(prev);
      if (newSet.has(dataKey)) {
        newSet.delete(dataKey);
      } else {
        newSet.add(dataKey);
      }
      return newSet;
    });
  };

  // Enable all vintages
  const handleEnableAll = () => {
    setHiddenVintages(new Set());
  };

  // Disable all vintages
  const handleDisableAll = () => {
    setHiddenVintages(new Set(vintages));
  };

  // Prepare export data
  const exportData = chartData.map((point) => {
    const row: Record<string, any> = { 'Loan Age (months)': point.month };
    vintages.forEach((vintage) => {
      const formattedVintage = formatVintageLabel(vintage);
      row[`${formattedVintage} ${metric.toUpperCase()} (%)`] = point[vintage];
    });
    return row;
  });

  return (
    <div ref={chartRef} className="bg-white rounded-lg shadow p-4 sm:p-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-4 gap-3">
        <h2 className="text-base sm:text-lg font-semibold flex items-center gap-2">
          Cumulative {metric.toUpperCase()} Curves
          <InfoTooltip content={metricDescription} />
        </h2>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <ExportButtons
            chartRef={chartRef}
            data={exportData}
            filename={`cumulative-${metric}-curves`}
            showPNG={true}
            showCSV={true}
            showJSON={true}
          />
          <div className="flex items-center gap-2">
            <span className="text-xs sm:text-sm text-gray-600">Metric:</span>
            <div className="flex rounded border overflow-hidden">
              <button
                onClick={() => setMetric('cdr')}
                className={`px-4 py-2 text-xs sm:text-sm font-medium transition-colors min-h-[44px] ${
                  metric === 'cdr'
                    ? 'bg-blue-600 text-white'
                    : 'bg-white text-gray-700 hover:bg-gray-50'
                }`}
                aria-pressed={metric === 'cdr'}
              >
                CDR
              </button>
              <button
                onClick={() => setMetric('cpr')}
                className={`px-4 py-2 text-xs sm:text-sm font-medium transition-colors min-h-[44px] ${
                  metric === 'cpr'
                    ? 'bg-blue-600 text-white'
                    : 'bg-white text-gray-700 hover:bg-gray-50'
                }`}
                aria-pressed={metric === 'cpr'}
              >
                CPR
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs sm:text-sm text-gray-600">Series:</span>
            <div className="flex gap-2">
              <button
                onClick={handleEnableAll}
                className="px-3 py-2 text-xs sm:text-sm font-medium bg-white text-gray-700 border border-gray-300 rounded hover:bg-gray-50 transition-colors min-h-[44px]"
                title="Show all vintage series"
              >
                Enable All
              </button>
              <button
                onClick={handleDisableAll}
                className="px-3 py-2 text-xs sm:text-sm font-medium bg-white text-gray-700 border border-gray-300 rounded hover:bg-gray-50 transition-colors min-h-[44px]"
                title="Hide all vintage series"
              >
                Disable All
              </button>
            </div>
          </div>
        </div>
      </div>

      <div
        className="w-full h-[250px] sm:h-[350px]"
        role="img"
        aria-label={`Line chart showing cumulative ${metric.toUpperCase()} curves by vintage over loan age. Displays ${vintages.length} vintage groups.`}
      >
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={chartData}
            margin={{ top: 20, right: 10, left: 0, bottom: 50 }}
          >
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis
              dataKey="month"
              label={{ value: 'Loan Age (months)', position: 'insideBottom', offset: -10, style: { fontSize: '12px', fill: '#4b5563' } }}
              tick={{ fontSize: 10, fill: '#4b5563' }}
            />
          <YAxis
            label={{ value: 'Cumulative Rate (%)', angle: -90, position: 'insideLeft', style: { fill: '#4b5563' } }}
            tick={{ fill: '#4b5563' }}
            tickFormatter={(v) => `${v}%`}
            domain={[0, 25]}
          />
          <Tooltip
            formatter={(value?: number, name?: string) => {
              if (value === undefined || !name) return ['', ''];
              const vintageLabel = formatVintageLabel(name);
              return [`${value.toFixed(2)}%`, vintageLabel];
            }}
            labelFormatter={(label) => `Loan Age: ${label} months`}
            contentStyle={{
              backgroundColor: '#fff',
              border: '1px solid #ccc',
              borderRadius: '4px',
            }}
          />
          <Legend
            content={(props) => (
              <CustomLegend
                {...props}
                hiddenVintages={hiddenVintages}
                onLegendClick={handleLegendClick}
              />
            )}
          />
          {vintages.map((vintage, index) => {
            const isHidden = hiddenVintages.has(vintage);
            return (
              <Line
                key={vintage}
                dataKey={vintage}
                name={vintage}
                stroke={VINTAGE_COLORS[index % VINTAGE_COLORS.length]}
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 5 }}
                connectNulls={false}
                hide={isHidden}
              />
            );
          })}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
