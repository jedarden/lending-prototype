// ============================================================================
// Credit Metrics Card Component
// Displays 6 key portfolio metrics in a responsive card layout
// Layout: 2x3 grid on desktop (lg), 3x2 on tablet (md), 6x1 on mobile
// ============================================================================

import { InfoTooltip } from './ui/InfoTooltip';

export interface CreditMetricsCardProps {
  creditMetrics: {
    wac: number;
    wam: number;
    wala: number;
    avg_fico: number;
    avg_dti: number;
    avg_loan_size: number;
  };
}

// Format helpers
function formatPercent(value: number): string {
  return `${(value * 100).toFixed(2)}%`;
}

function formatCurrency(value: number): string {
  if (value >= 1e9) return `$${(value / 1e9).toFixed(2)}B`;
  if (value >= 1e6) return `$${(value / 1e6).toFixed(1)}M`;
  if (value >= 1e3) return `$${(value / 1e3).toFixed(1)}K`;
  return `$${value.toLocaleString()}`;
}

// Metric definitions with descriptions
const getMetrics = (creditMetrics: CreditMetricsCardProps['creditMetrics']) => [
  {
    label: 'WAC',
    value: formatPercent(creditMetrics.wac),
    description: 'Weighted Average Coupon - The average interest rate of all loans, weighted by loan balance',
  },
  {
    label: 'WAM',
    value: `${creditMetrics.wam.toFixed(1)} mo`,
    description: 'Weighted Average Maturity - The average remaining term of all loans, weighted by loan balance',
  },
  {
    label: 'WALA',
    value: `${creditMetrics.wala.toFixed(1)} mo`,
    description: 'Weighted Average Loan Age - The average age (months since origination) of all loans, weighted by loan balance',
  },
  {
    label: 'Avg FICO',
    value: creditMetrics.avg_fico.toFixed(0),
    description: 'Average FICO Score - The average credit score of borrowers, weighted by loan balance',
  },
  {
    label: 'Avg DTI',
    value: formatPercent(creditMetrics.avg_dti),
    description: 'Average Debt-to-Income Ratio - The average ratio of debt payments to income, weighted by loan balance',
  },
  {
    label: 'Avg Size',
    value: formatCurrency(creditMetrics.avg_loan_size),
    description: 'Average Loan Size - The average principal amount of loans in the portfolio',
  },
];

export function CreditMetricsCard({ creditMetrics }: CreditMetricsCardProps) {
  const metrics = getMetrics(creditMetrics);

  return (
    <div className="bg-white rounded-lg shadow p-4 sm:p-6">
      <h2 className="text-base sm:text-lg font-semibold mb-4">Credit Metrics</h2>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-2 gap-3 sm:gap-4">
        {metrics.map((metric) => (
          <div
            key={metric.label}
            className="text-center p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
          >
            <div className="flex items-center justify-center gap-1">
              <p className="text-2xl font-bold text-gray-900">{metric.value}</p>
              <InfoTooltip content={metric.description} />
            </div>
            <p className="text-sm font-medium text-gray-500 mt-1">{metric.label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
