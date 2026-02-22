// ============================================================================
// Portfolio Analytics Page (Part 1)
// Displays pre-computed stratifications, credit metrics, performance curves, and insights
// ============================================================================

import { data } from '@/lib/data/loader';
import { VintagePerformanceChart } from '@/components/VintagePerformanceChart';
import { CumulativeCurvesChart } from '@/components/CumulativeCurvesChart';
import { CreditMetricsCard } from '@/components/CreditMetricsCard';
import { RollRateMatrix } from '@/components/RollRateMatrix';
import { StratificationTable } from '@/components/StratificationTable';
import { InsightsPanel } from '@/components/InsightsPanel';

// Format helpers
function formatCurrency(value: number): string {
  if (value >= 1e9) return `$${(value / 1e9).toFixed(2)}B`;
  if (value >= 1e6) return `$${(value / 1e6).toFixed(1)}M`;
  if (value >= 1e3) return `$${(value / 1e3).toFixed(0)}K`;
  return `$${value.toLocaleString()}`;
}

function formatPercent(value: number): string {
  return `${(value * 100).toFixed(2)}%`;
}

// KPI Cards Component
function KPICards() {
  const kpis = [
    { label: 'Total UPB', value: formatCurrency(data.summary.total_upb), color: 'blue' },
    { label: 'Loan Count', value: data.summary.loan_count.toLocaleString(), color: 'green' },
    { label: 'Avg Loan Size', value: formatCurrency(data.summary.avg_loan_size), color: 'purple' },
    { label: 'WAC', value: formatPercent(data.creditMetrics.wac), color: 'indigo' },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
      {kpis.map((kpi) => (
        <div key={kpi.label} className="bg-white rounded-lg shadow p-5">
          <p className="text-sm text-gray-500">{kpi.label}</p>
          <p className={`text-2xl font-bold text-${kpi.color}-600 mt-2`}>{kpi.value}</p>
        </div>
      ))}
    </div>
  );
}

// Main Portfolio Analytics Page
export function PortfolioAnalytics() {
  return (
    <div className="space-y-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Portfolio Analytics</h1>
        <p className="text-gray-600">Overview of portfolio composition, credit metrics, and performance</p>
      </div>

      <KPICards />
      <StratificationTable />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <CreditMetricsCard creditMetrics={data.creditMetrics} />
      </div>
      <VintagePerformanceChart data={data.performance.vintageCurves} />
      <CumulativeCurvesChart data={data.performance.cumulativeCurves} />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-lg shadow p-6">
          <RollRateMatrix />
        </div>
        <InsightsPanel insights={data.insights.insights} title="Portfolio Insights" />
      </div>
    </div>
  );
}
