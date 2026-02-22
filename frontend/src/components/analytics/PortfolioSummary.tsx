import { data, formatCurrency, formatNumber } from '@/lib/data/loader';

/**
 * PortfolioSummary Component
 * Displays key portfolio metrics and KPI cards
 */
export function PortfolioSummary() {
  const kpis = [
    {
      label: 'Total UPB',
      value: formatCurrency(data.summary.total_upb),
      color: 'blue',
      description: 'Unpaid Principal Balance'
    },
    {
      label: 'Loan Count',
      value: formatNumber(data.summary.loan_count),
      color: 'green',
      description: 'Total number of loans'
    },
    {
      label: 'Avg Loan Size',
      value: formatCurrency(data.summary.avg_loan_size),
      color: 'purple',
      description: 'Average loan balance'
    },
    {
      label: 'WAC',
      value: `${(data.creditMetrics.wac * 100).toFixed(2)}%`,
      color: 'indigo',
      description: 'Weighted Average Coupon'
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {kpis.map((kpi) => (
        <div key={kpi.label} className="bg-white rounded-lg shadow p-5">
          <p className="text-sm text-gray-500">{kpi.label}</p>
          <p className={`text-2xl font-bold text-${kpi.color}-600 mt-2`}>{kpi.value}</p>
          <p className="text-xs text-gray-400 mt-1">{kpi.description}</p>
        </div>
      ))}
    </div>
  );
}
