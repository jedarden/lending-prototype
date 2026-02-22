// ============================================================================
// Portfolio Analytics Page (Part 1)
// Displays pre-computed stratifications, credit metrics, performance curves, and insights
// ============================================================================

import { data } from '@/lib/data/loader';
import { InfoTooltip } from '@/components/ui/InfoTooltip';
import { VintagePerformanceChart } from '@/components/VintagePerformanceChart';
import { CreditMetricsCard } from '@/components/CreditMetricsCard';
import { useState } from 'react';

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

// Stratification Table Component
function StratificationTable() {
  const [stratType, setStratType] = useState<'grade' | 'term' | 'purpose' | 'state' | 'vintage'>('grade');
  const stratData = data.stratifications[stratType];
  const maxUpb = Math.max(...stratData.map(s => s.upb));

  return (
    <div className="bg-white rounded-lg shadow p-6 mb-6">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-lg font-semibold">Pool Stratification</h2>
        <select
          value={stratType}
          onChange={(e) => setStratType(e.target.value as any)}
          className="rounded border px-3 py-2 text-sm"
        >
          <option value="grade">By Grade</option>
          <option value="term">By Term</option>
          <option value="purpose">By Purpose</option>
          <option value="state">By State</option>
          <option value="vintage">By Vintage</option>
        </select>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-left">
              <th className="py-2">Segment</th>
              <th className="py-2 text-right">UPB</th>
              <th className="py-2 w-32">Distribution</th>
              <th className="py-2 text-right">Count</th>
              <th className="py-2 text-right">% Pool</th>
              <th className="py-2 text-right">Avg Rate</th>
              <th className="py-2 text-right">CDR</th>
            </tr>
          </thead>
          <tbody>
            {stratData.map((row) => (
              <tr key={row.segment} className="border-b hover:bg-gray-50">
                <td className="py-2 font-medium">{row.segment}</td>
                <td className="py-2 text-right">{formatCurrency(row.upb)}</td>
                <td className="py-2">
                  <div className="h-3 bg-gray-100 rounded overflow-hidden">
                    <div
                      className="h-full bg-blue-500"
                      style={{ width: `${(row.upb / maxUpb) * 100}%` }}
                    />
                  </div>
                </td>
                <td className="py-2 text-right">{row.count.toLocaleString()}</td>
                <td className="py-2 text-right">{formatPercent(row.pct_of_pool)}</td>
                <td className="py-2 text-right">{formatPercent(row.avg_rate)}</td>
                <td className="py-2 text-right">{formatPercent(row.cdr)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// Credit Metrics Card
// Displays 6 key portfolio metrics in a responsive card layout
// Layout: 2x3 grid on desktop (lg), 3x2 on tablet (md), 6x1 on mobile
const CREDIT_METRICS = [
  { label: 'WAC', value: formatPercent(data.creditMetrics.wac), description: 'Weighted Average Coupon - The average interest rate of all loans, weighted by loan balance' },
  { label: 'WAM', value: `${data.creditMetrics.wam.toFixed(1)} mo`, description: 'Weighted Average Maturity - The average remaining term of all loans, weighted by loan balance' },
  { label: 'WALA', value: `${data.creditMetrics.wala.toFixed(1)} mo`, description: 'Weighted Average Loan Age - The average age (months since origination) of all loans, weighted by loan balance' },
  { label: 'Avg FICO', value: data.creditMetrics.avg_fico.toFixed(0), description: 'Average FICO Score - The average credit score of borrowers, weighted by loan balance' },
  { label: 'Avg DTI', value: formatPercent(data.creditMetrics.avg_dti), description: 'Average Debt-to-Income Ratio - The average ratio of debt payments to income, weighted by loan balance' },
  { label: 'Avg Size', value: formatCurrency(data.creditMetrics.avg_loan_size), description: 'Average Loan Size - The average principal amount of loans in the portfolio' },
];

function CreditMetricsCard() {
  return (
    <div className="bg-white rounded-lg shadow p-6 mb-6">
      <h2 className="text-lg font-semibold mb-4">Credit Metrics</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {CREDIT_METRICS.map((metric) => (
          <div key={metric.label} className="text-center p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
            <div className="flex items-center justify-center gap-1">
              <p className="text-2xl font-bold text-gray-800">{metric.value}</p>
              <InfoTooltip content={metric.description} />
            </div>
            <p className="text-sm font-medium text-gray-600 mt-1">{metric.label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

// Status Distribution
function StatusDistribution() {
  const { distribution, limitation } = data.performance.rollRates;

  const STATUS_COLORS: Record<string, string> = {
    current: '#22c55e',
    '30dpd': '#fbbf24',
    '60dpd': '#f97316',
    '90dpd': '#ef4444',
    charged_off: '#7f1d1d',
    paid_off: '#6366f1',
    other: '#9ca3af',
  };

  const STATUS_LABELS: Record<string, string> = {
    current: 'Current',
    '30dpd': '30 DPD',
    '60dpd': '60 DPD',
    '90dpd': '90+ DPD',
    charged_off: 'Charged Off',
    paid_off: 'Paid Off',
    other: 'Other',
  };

  const sortedEntries = Object.entries(distribution).sort((a, b) => b[1] - a[1]);

  return (
    <div className="bg-white rounded-lg shadow p-6 mb-6">
      <div className="flex items-center justify-between mb-2">
        <h2 className="text-lg font-semibold">Loan Status Distribution</h2>
      </div>
      <p className="text-xs text-gray-500 mb-4">{limitation}</p>

      <div className="h-8 flex rounded overflow-hidden mb-4">
        {sortedEntries.map(([status, pct]) => (
          <div
            key={status}
            style={{
              width: `${pct * 100}%`,
              backgroundColor: STATUS_COLORS[status] || '#9ca3af',
            }}
            title={`${STATUS_LABELS[status] || status}: ${formatPercent(pct)}`}
          />
        ))}
      </div>

      <div className="flex flex-wrap gap-4 text-sm">
        {sortedEntries.map(([status, pct]) => (
          <div key={status} className="flex items-center gap-2">
            <div
              className="w-3 h-3 rounded"
              style={{ backgroundColor: STATUS_COLORS[status] || '#9ca3af' }}
            />
            <span>{STATUS_LABELS[status] || status}: {formatPercent(pct)}</span>
          </div>
        ))}
      </div>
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
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <StratificationTable />
        <CreditMetricsCard />
      </div>
      <VintagePerformanceChart data={data.performance.vintageCurves} />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <StatusDistribution />
        <InsightsPanel />
      </div>
    </div>
  );
}
