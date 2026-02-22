// ============================================================================
// Portfolio Summary Component
// Displays 4 key portfolio KPI cards in a responsive layout
// Layout: 4 columns on desktop (xl), 2x2 on tablet (md), stacked on mobile
// ============================================================================

import { InfoTooltip } from './ui/InfoTooltip';
import type { Summary } from '@/lib/types';

export interface PortfolioSummaryProps {
  summary: Summary;
}

// Format helpers
function formatCurrency(value: number): string {
  if (value >= 1e9) return `$${(value / 1e9).toFixed(2)}B`;
  if (value >= 1e6) return `$${(value / 1e6).toFixed(1)}M`;
  if (value >= 1e3) return `$${(value / 1e3).toFixed(1)}K`;
  return `$${value.toLocaleString()}`;
}

function formatNumber(value: number): string {
  if (value >= 1e6) return `${(value / 1e6).toFixed(2)}M`;
  if (value >= 1e3) return `${(value / 1e3).toFixed(1)}K`;
  return value.toLocaleString();
}

function formatDateRange(dateRange: { start: string; end: string }): string {
  // Parse dates and format as "YYYY-MM to YYYY-MM"
  const startDate = new Date(dateRange.start);
  const endDate = new Date(dateRange.end);
  const start = `${startDate.getFullYear()}-${String(startDate.getMonth() + 1).padStart(2, '0')}`;
  const end = `${endDate.getFullYear()}-${String(endDate.getMonth() + 1).padStart(2, '0')}`;
  return `${start} to ${end}`;
}

// KPI definitions with descriptions
const getKPIs = (summary: Summary) => [
  {
    label: 'Total UPB',
    value: formatCurrency(summary.total_upb),
    description: 'Unpaid Principal Balance - Total outstanding loan principal in the portfolio',
  },
  {
    label: 'Loan Count',
    value: formatNumber(summary.loan_count),
    description: 'Total number of individual loans in the portfolio',
  },
  {
    label: 'Avg Loan Size',
    value: formatCurrency(summary.avg_loan_size),
    description: 'Average loan principal = Total UPB ÷ Loan Count',
  },
  {
    label: 'Date Range',
    value: formatDateRange(summary.date_range),
    description: 'Date range of loan originations in the portfolio',
  },
];

export function PortfolioSummary({ summary }: PortfolioSummaryProps) {
  const kpis = getKPIs(summary);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
      {kpis.map((kpi) => (
        <div
          key={kpi.label}
          className="bg-white rounded-lg shadow p-6 hover:shadow-md transition-shadow"
        >
          <div className="flex items-center justify-center gap-1 mb-2">
            <h3 className="text-3xl font-bold text-gray-800">{kpi.value}</h3>
            <InfoTooltip content={kpi.description} />
          </div>
          <p className="text-sm font-medium text-gray-600 text-center">{kpi.label}</p>
        </div>
      ))}
    </div>
  );
}
