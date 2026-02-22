import type { CreditMetrics } from '@/lib/types';

/**
 * CreditMetricsCard Component
 * Displays key credit metrics for the portfolio
 */
export function CreditMetricsCard({ creditMetrics }: { creditMetrics: CreditMetrics }) {
  const metrics = [
    { label: 'WAC', value: `${(creditMetrics.wac * 100).toFixed(2)}%`, description: 'Weighted Avg Coupon' },
    { label: 'WAM', value: `${creditMetrics.wam.toFixed(1)}`, description: 'Weighted Avg Maturity (mo)' },
    { label: 'WALA', value: `${creditMetrics.wala.toFixed(1)}`, description: 'Weighted Avg Loan Age (mo)' },
    { label: 'Avg FICO', value: creditMetrics.avg_fico.toFixed(0), description: 'Average credit score' },
    { label: 'Avg DTI', value: `${creditMetrics.avg_dti.toFixed(1)}%`, description: 'Debt-to-Income ratio' },
    { label: 'Avg Loan Size', value: `$${(creditMetrics.avg_loan_size / 1000).toFixed(0)}K`, description: 'Average balance' },
  ];

  return (
    <div className="bg-white rounded-lg shadow">
      <div className="px-6 py-4 border-b">
        <h3 className="text-lg font-semibold">Credit Metrics</h3>
      </div>
      <div className="p-6">
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {metrics.map((metric) => (
            <div key={metric.label} className="text-center">
              <p className="text-sm text-gray-500">{metric.label}</p>
              <p className="text-xl font-semibold text-gray-900 mt-1">{metric.value}</p>
              <p className="text-xs text-gray-400 mt-1">{metric.description}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
