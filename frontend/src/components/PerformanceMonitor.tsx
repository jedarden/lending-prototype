import { useEffect, useState } from 'react';
import { performanceStore, PERFORMANCE_BUDGETS } from '../lib/performance';

interface PerformanceMetric {
  name: string;
  value: number;
  timestamp: number;
  metadata?: Record<string, unknown>;
}

interface MetricStats {
  name: string;
  count: number;
  avg: number;
  min: number;
  max: number;
  p50: number;
  p95: number;
  p99: number;
  rating: 'good' | 'warning' | 'critical';
}

function calculatePercentile(values: number[], percentile: number): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const index = Math.ceil((percentile / 100) * sorted.length) - 1;
  return sorted[Math.max(0, index)];
}

function calculateStats(metrics: PerformanceMetric[]): MetricStats[] {
  const metricsByName = new Map<string, number[]>();

  for (const metric of metrics) {
    if (!metricsByName.has(metric.name)) {
      metricsByName.set(metric.name, []);
    }
    metricsByName.get(metric.name)!.push(metric.value);
  }

  const stats: MetricStats[] = [];

  for (const [name, values] of metricsByName.entries()) {
    if (values.length === 0) continue;

    const sum = values.reduce((a, b) => a + b, 0);
    const avg = sum / values.length;
    const min = Math.min(...values);
    const max = Math.max(...values);
    const p50 = calculatePercentile(values, 50);
    const p95 = calculatePercentile(values, 95);
    const p99 = calculatePercentile(values, 99);

    // Determine rating based on budget
    let rating: 'good' | 'warning' | 'critical' = 'good';
    const budget = PERFORMANCE_BUDGETS[name as keyof typeof PERFORMANCE_BUDGETS];
    if (budget) {
      if (p95 > budget.critical) rating = 'critical';
      else if (p95 > budget.warning) rating = 'warning';
    }

    stats.push({
      name,
      count: values.length,
      avg,
      min,
      max,
      p50,
      p95,
      p99,
      rating,
    });
  }

  return stats.sort((a, b) => a.name.localeCompare(b.name));
}

function formatMetricName(name: string): string {
  return name
    .split('_')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

function getRatingColor(rating: 'good' | 'warning' | 'critical'): string {
  switch (rating) {
    case 'good': return 'text-green-600 bg-green-50';
    case 'warning': return 'text-yellow-600 bg-yellow-50';
    case 'critical': return 'text-red-600 bg-red-50';
  }
}

function getRatingBadge(rating: 'good' | 'warning' | 'critical'): string {
  switch (rating) {
    case 'good': return '✓';
    case 'warning': return '⚡';
    case 'critical': return '⚠️';
  }
}

export function PerformanceMonitor() {
  const [stats, setStats] = useState<MetricStats[]>([]);
  const [autoRefresh, setAutoRefresh] = useState(true);

  useEffect(() => {
    const updateStats = () => {
      const metrics = performanceStore.getMetrics();
      setStats(calculateStats(metrics));
    };

    updateStats();

    if (autoRefresh) {
      const interval = setInterval(updateStats, 5000); // Update every 5 seconds
      return () => clearInterval(interval);
    }
  }, [autoRefresh]);

  const handleClearMetrics = () => {
    performanceStore.clear();
    setStats([]);
  };

  if (stats.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold mb-4">Performance Monitor</h2>
        <p className="text-gray-500">No performance metrics collected yet. Navigate through the app to collect data.</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow">
      <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
        <h2 className="text-xl font-semibold">Performance Monitor</h2>
        <div className="flex gap-2">
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
              className="rounded"
            />
            Auto-refresh
          </label>
          <button
            onClick={handleClearMetrics}
            className="text-sm px-3 py-1 bg-gray-100 hover:bg-gray-200 rounded transition-colors"
          >
            Clear
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Metric
              </th>
              <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                Count
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                Avg
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                Min
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                P50
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                P95
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                P99
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                Max
              </th>
              <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                Status
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {stats.map((stat) => (
              <tr key={stat.name} className="hover:bg-gray-50">
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                  {formatMetricName(stat.name)}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 text-center">
                  {stat.count}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 text-right">
                  {stat.avg.toFixed(0)}ms
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 text-right">
                  {stat.min.toFixed(0)}ms
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 text-right">
                  {stat.p50.toFixed(0)}ms
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 text-right">
                  {stat.p95.toFixed(0)}ms
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 text-right">
                  {stat.p99.toFixed(0)}ms
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 text-right">
                  {stat.max.toFixed(0)}ms
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-center">
                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getRatingColor(stat.rating)}`}>
                    {getRatingBadge(stat.rating)} {stat.rating}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="px-6 py-4 bg-gray-50 border-t border-gray-200">
        <h3 className="text-sm font-medium text-gray-700 mb-2">Performance Budgets</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          {Object.entries(PERFORMANCE_BUDGETS).map(([key, budget]) => (
            <div key={key} className="bg-white p-3 rounded border">
              <div className="font-medium text-gray-700 mb-1">{formatMetricName(key)}</div>
              <div className="text-gray-500 space-y-0.5">
                <div className="flex justify-between">
                  <span>Good:</span>
                  <span className="text-green-600">&lt; {budget.good}ms</span>
                </div>
                <div className="flex justify-between">
                  <span>Warning:</span>
                  <span className="text-yellow-600">&lt; {budget.warning}ms</span>
                </div>
                <div className="flex justify-between">
                  <span>Critical:</span>
                  <span className="text-red-600">&gt; {budget.critical}ms</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
