import type { CreditMetrics } from '@/lib/types';

/**
 * CreditMetricsCard Component
 * Displays key credit metrics for the portfolio
 */
export function CreditMetricsCard({ creditMetrics }: { creditMetrics: CreditMetrics }) {
  const basicMetrics = [
    { label: 'WAC', value: `${(creditMetrics.wac * 100).toFixed(2)}%`, description: 'Weighted Avg Coupon' },
    { label: 'WAM', value: `${creditMetrics.wam.toFixed(1)}`, description: 'Weighted Avg Maturity (mo)' },
    { label: 'WALA', value: `${creditMetrics.wala.toFixed(1)}`, description: 'Weighted Avg Loan Age (mo)' },
    { label: 'Avg FICO', value: creditMetrics.avg_fico.toFixed(0), description: 'Average credit score' },
    { label: 'Avg DTI', value: `${creditMetrics.avg_dti.toFixed(1)}%`, description: 'Debt-to-Income ratio' },
    { label: 'Avg Loan Size', value: `$${(creditMetrics.avg_loan_size / 1000).toFixed(0)}K`, description: 'Average balance' },
    { label: 'Loan-to-Income', value: `${creditMetrics.avg_lti.toFixed(2)}`, description: 'Avg loan / annual income' },
  ];

  const creditProfileMetrics = [
    { label: 'Revol Util', value: `${creditMetrics.avg_revol_util.toFixed(1)}%`, description: 'Revolving credit usage' },
    { label: 'Credit Age', value: `${creditMetrics.avg_credit_age.toFixed(0)} mo`, description: 'Credit history length' },
    { label: 'Total Accounts', value: `${creditMetrics.avg_total_accounts.toFixed(1)}`, description: 'Avg credit lines' },
    { label: 'Open Accounts', value: `${creditMetrics.avg_open_accounts.toFixed(1)}`, description: 'Active credit lines' },
    { label: 'Inquiries (6mo)', value: `${creditMetrics.avg_inquiries.toFixed(1)}`, description: 'Recent hard inquiries' },
    { label: 'Public Records', value: `${creditMetrics.avg_public_records.toFixed(2)}`, description: 'Bankruptcies, liens' },
  ];

  const riskMetrics = [
    { label: 'Default Rate', value: `${(creditMetrics.cdr * 100).toFixed(2)}%`, description: 'Annual CDR' },
    { label: 'Prepay Rate', value: `${(creditMetrics.cpr * 100).toFixed(2)}%`, description: 'Annual CPR' },
    { label: 'Loss Severity', value: `${(creditMetrics.loss_severity * 100).toFixed(2)}%`, description: 'Loss Given Default (LGD)' },
    { label: 'Recovery Rate', value: `${(creditMetrics.recovery_rate * 100).toFixed(2)}%`, description: 'Recovery on defaults' },
    { label: 'Expected Loss', value: `${(creditMetrics.expected_loss * 100).toFixed(2)}%`, description: 'PD × LGD' },
    { label: 'Risk-Adj Yield', value: `${(creditMetrics.risk_adjusted_yield * 100).toFixed(2)}%`, description: 'Yield after expected losses' },
    { label: 'Delinquency Rate', value: `${(creditMetrics.delinquency_rate * 100).toFixed(2)}%`, description: 'Loans with recent delinq' },
  ];

  const concentrationMetrics = [
    { label: 'Grade HHI', value: creditMetrics.grade_hhi.toFixed(3), description: 'Diversification index (lower = more diversified)' },
    { label: 'Largest Vintage', value: `${(creditMetrics.max_vintage_concentration * 100).toFixed(1)}%`, description: `${creditMetrics.max_vintage_name}` },
  ];

  return (
    <div className="bg-white rounded-lg shadow">
      <div className="px-6 py-4 border-b">
        <h3 className="text-lg font-semibold">Credit Metrics</h3>
      </div>
      <div className="p-6">
        {/* Basic Portfolio Metrics */}
        <div className="mb-6">
          <h4 className="text-sm font-medium text-gray-700 mb-3">Portfolio Characteristics</h4>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {basicMetrics.map((metric) => (
              <div key={metric.label} className="text-center">
                <p className="text-sm text-gray-500">{metric.label}</p>
                <p className="text-xl font-semibold text-gray-900 mt-1">{metric.value}</p>
                <p className="text-xs text-gray-600 mt-1">{metric.description}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Credit Profile Metrics */}
        <div className="mb-6">
          <h4 className="text-sm font-medium text-gray-700 mb-3">Credit Profile</h4>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {creditProfileMetrics.map((metric) => (
              <div key={metric.label} className="text-center">
                <p className="text-sm text-gray-500">{metric.label}</p>
                <p className="text-xl font-semibold text-gray-900 mt-1">{metric.value}</p>
                <p className="text-xs text-gray-600 mt-1">{metric.description}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Credit Risk Metrics */}
        <div className="mb-6">
          <h4 className="text-sm font-medium text-gray-700 mb-3">Credit Risk Indicators</h4>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {riskMetrics.map((metric) => (
              <div key={metric.label} className="text-center">
                <p className="text-sm text-gray-500">{metric.label}</p>
                <p className="text-xl font-semibold text-gray-900 mt-1">{metric.value}</p>
                <p className="text-xs text-gray-600 mt-1">{metric.description}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Portfolio Concentration Metrics */}
        <div>
          <h4 className="text-sm font-medium text-gray-700 mb-3">Portfolio Concentration</h4>
          <div className="grid grid-cols-2 md:grid-cols-2 gap-4">
            {concentrationMetrics.map((metric) => (
              <div key={metric.label} className="text-center">
                <p className="text-sm text-gray-500">{metric.label}</p>
                <p className="text-xl font-semibold text-gray-900 mt-1">{metric.value}</p>
                <p className="text-xs text-gray-600 mt-1">{metric.description}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
