import { useMemo } from 'react';
import type { Insight } from '../lib/types';

export interface InsightsPanelProps {
  insights: Insight[];
  title?: string;
  className?: string;
}

const SEVERITY_ORDER = { critical: 0, warning: 1, info: 2 };

const SEVERITY_ICONS = {
  info: 'ℹ️',
  warning: '⚠️',
  critical: '🚨',
};

const SEVERITY_COLORS = {
  info: {
    bg: 'bg-blue-50',
    border: 'border-blue-200',
    text: 'text-blue-800',
    title: 'text-blue-900',
  },
  warning: {
    bg: 'bg-yellow-50',
    border: 'border-yellow-200',
    text: 'text-yellow-900',
    title: 'text-yellow-900',
  },
  critical: {
    bg: 'bg-red-50',
    border: 'border-red-200',
    text: 'text-red-800',
    title: 'text-red-900',
  },
};

/**
 * InsightsPanel displays AI-generated portfolio observations as alert cards.
 * Cards are automatically sorted by severity (critical > warning > info).
 */
export function InsightsPanel({
  insights,
  title = 'Key Insights',
  className = '',
}: InsightsPanelProps) {
  // Sort insights by severity (critical first, then warning, then info)
  const sortedInsights = useMemo(() => {
    return [...insights].sort(
      (a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity]
    );
  }, [insights]);

  if (sortedInsights.length === 0) {
    return null;
  }

  return (
    <div className={`bg-white rounded-lg border border-gray-200 p-4 sm:p-6 ${className}`}>
      <h2 className="text-base sm:text-lg font-semibold text-gray-900 mb-3">{title}</h2>
      <div className="space-y-2 sm:space-y-3">
        {sortedInsights.map((insight, idx) => (
          <InsightCard key={idx} insight={insight} />
        ))}
      </div>
    </div>
  );
}

interface InsightCardProps {
  insight: Insight;
}

function InsightCard({ insight }: InsightCardProps) {
  const colors = SEVERITY_COLORS[insight.severity];
  const icon = SEVERITY_ICONS[insight.severity];

  return (
    <div
      className={`p-4 rounded-lg border ${colors.bg} ${colors.border} ${colors.text}`}
    >
      <div className="flex items-start gap-2 mb-2">
        <span className="text-lg" role="img" aria-label={insight.severity}>
          {icon}
        </span>
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-medium uppercase opacity-70">
              {insight.category}
            </span>
          </div>
          <h3 className={`font-semibold ${colors.title}`}>{insight.title}</h3>
        </div>
      </div>
      <p className="text-sm opacity-90 mb-2">{insight.description}</p>
      <div className="flex items-start gap-1 text-xs opacity-75">
        <span className="font-medium">Recommendation:</span>
        <span>{insight.recommendation}</span>
      </div>
    </div>
  );
}

// Example insights for testing and demonstration
export const EXAMPLE_INSIGHTS: Insight[] = [
  {
    severity: 'warning',
    category: 'Concentration Risk',
    title: 'CA represents 16.2% of pool',
    description: 'California loans represent a significant portion of the portfolio by unpaid principal balance.',
    recommendation: 'Consider geographic diversification or stress testing specific to California economic conditions.',
  },
  {
    severity: 'warning',
    category: 'Purpose Concentration',
    title: 'Debt consolidation is 58.2% of pool',
    description: 'Debt consolidation represents over half of all loans by purpose, creating concentration risk.',
    recommendation: 'Monitor performance trends for debt consolidation loans and consider caps for new originations.',
  },
  {
    severity: 'critical',
    category: 'Performance Trend',
    title: 'CDR increasing in recent quarters',
    description: 'Constant Default Rate has shown a consistent upward trend of +1.2% per quarter over the last 4 quarters.',
    recommendation: 'Review underwriting standards for recent vintages and increase reserve coverage for potential losses.',
  },
];
