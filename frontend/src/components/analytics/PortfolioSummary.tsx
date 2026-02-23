import { data } from '@/lib/data/loader';
import { InfoTooltip } from '@/components/ui/InfoTooltip';

/**
 * Format currency with B/M/K notation
 */
function formatCurrency(value: number): string {
  if (value >= 1e9) return `$${(value / 1e9).toFixed(2)}B`;
  if (value >= 1e6) return `$${(value / 1e6).toFixed(1)}M`;
  return `$${value.toLocaleString()}`;
}

/**
 * Format number with K/M notation
 */
function formatNumber(value: number): string {
  if (value >= 1e6) return `${(value / 1e6).toFixed(2)}M`;
  if (value >= 1e3) return `${(value / 1e3).toFixed(1)}K`;
  return value.toLocaleString();
}

/**
 * Format date range for display
 * @example formatDateRange("2007-06-01", "2018-12-01") // "2007-06 to 2018-12"
 */
function formatDateRange(startDate: string, endDate: string): string {
  const start = startDate.substring(0, 7); // YYYY-MM
  const end = endDate.substring(0, 7);     // YYYY-MM
  return `${start} to ${end}`;
}

/**
 * Format percentage with 2 decimal places
 */
function formatPercent(value: number): string {
  return `${(value * 100).toFixed(2)}%`;
}

/**
 * PortfolioSummary Component
 * Displays key portfolio metrics and KPI cards with info tooltips
 */
export function PortfolioSummary() {
  const kpis = [
    // Primary portfolio metrics
    {
      label: 'Total UPB',
      value: formatCurrency(data.summary.total_upb),
      tooltip: 'Unpaid Principal Balance - Total outstanding loan principal in the portfolio'
    },
    {
      label: 'Loan Count',
      value: formatNumber(data.summary.loan_count),
      tooltip: 'Total number of individual loans in the portfolio'
    },
    {
      label: 'Avg Loan Size',
      value: formatCurrency(data.summary.avg_loan_size),
      tooltip: 'Average loan principal = Total UPB ÷ Loan Count'
    },
    {
      label: 'Date Range',
      value: formatDateRange(data.summary.date_range.start, data.summary.date_range.end),
      tooltip: 'Time period covered by the loan portfolio data'
    },
    // Credit risk metrics
    {
      label: 'CDR',
      value: formatPercent(data.creditMetrics.cdr),
      tooltip: 'Cumulative Default Rate - Annualized percentage of loans expected to default'
    },
    {
      label: 'CPR',
      value: formatPercent(data.creditMetrics.cpr),
      tooltip: 'Cumulative Prepayment Rate - Annualized percentage of loans expected to prepay'
    },
    {
      label: 'Expected Loss',
      value: formatPercent(data.creditMetrics.expected_loss),
      tooltip: 'Expected Loss Rate - Probability of Default × Loss Given Default'
    },
    {
      label: 'Delinquency Rate',
      value: formatPercent(data.creditMetrics.delinquency_rate),
      tooltip: 'Percentage of loans with recent delinquencies or late payments'
    },
    // Performance metrics
    {
      label: 'Risk-Adj Yield',
      value: formatPercent(data.creditMetrics.risk_adjusted_yield),
      tooltip: 'Risk-Adjusted Yield - WAC minus Expected Loss, representing net yield after credit losses'
    },
    {
      label: 'Recovery Rate',
      value: formatPercent(data.creditMetrics.recovery_rate),
      tooltip: 'Recovery Rate - Expected percentage of principal recovered on defaulted loans'
    },
    {
      label: 'Loss Severity',
      value: formatPercent(data.creditMetrics.loss_severity),
      tooltip: 'Loss Severity (LGD) - Expected percentage of principal lost on defaulted loans (1 - Recovery Rate)'
    },
    {
      label: 'Grade HHI',
      value: data.creditMetrics.grade_hhi.toFixed(4),
      tooltip: 'Grade Concentration (Herfindahl-Hirschman Index) - Measures portfolio concentration across loan grades. Lower values indicate better diversification.'
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
      {kpis.map((kpi) => (
        <div key={kpi.label} className="bg-white rounded-lg shadow p-4 sm:p-5">
          <div className="flex items-center gap-1.5">
            <p className="text-xs sm:text-sm text-gray-500">{kpi.label}</p>
            <InfoTooltip content={kpi.tooltip} position="top" />
          </div>
          <p className="text-xl sm:text-2xl font-bold text-gray-900 mt-1 sm:mt-2">{kpi.value}</p>
        </div>
      ))}
    </div>
  );
}
