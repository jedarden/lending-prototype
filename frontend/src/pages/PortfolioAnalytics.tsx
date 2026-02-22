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

// Insights Panel
function InsightsPanel() {
  const { insights } = data.insights;

  const SEVERITY_STYLES: Record<string, { bg: string; border: string; icon: string; text: string }> = {
    info: { bg: 'bg-blue-50', border: 'border-blue-200', icon: 'ℹ️', text: 'text-blue-800' },
    warning: { bg: 'bg-yellow-50', border: 'border-yellow-200', icon: '⚠️', text: 'text-yellow-800' },
    critical: { bg: 'bg-red-50', border: 'border-red-200', icon: '🚨', text: 'text-red-800' },
  };

  if (insights.length === 0) {
    return (
      <div className="bg-green-50 border border-green-200 rounded-lg p-4">
        <p className="text-green-800">✓ No significant issues detected in this portfolio.</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <h2 className="text-lg font-semibold mb-4">Portfolio Insights</h2>
      <div className="space-y-4">
        {insights.map((insight: any, i: number) => {
          const style = SEVERITY_STYLES[insight.severity];
          return (
            <div
              key={i}
              className={`${style.bg} border ${style.border} rounded-lg p-4`}
            >
              <div className="flex items-start gap-3">
                <span className="text-xl">{style.icon}</span>
                <div className="flex-1">
                  <h3 className={`font-semibold ${style.text}`}>{insight.title}</h3>
                  <p className="text-sm text-gray-600 mt-1">{insight.description}</p>
                  <p className="text-sm font-medium mt-2 text-gray-700">
                    Recommendation: {insight.recommendation}
                  </p>
                </div>
                <span className="text-xs text-gray-400 uppercase">{insight.category}</span>
              </div>
            </div>
          );
        })}
      </div>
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
        <InsightsPanel />
      </div>
    </div>
  );
}
