import type { Insight } from '@/lib/types';

/**
 * InsightsPanel Component
 * Displays portfolio insights and recommendations
 */
export function InsightsPanel({ insights, title }: { insights: Insight[]; title?: string }) {
  const getSeverityColor = (severity: Insight['severity']) => {
    switch (severity) {
      case 'critical': return 'bg-red-100 text-red-800 border-red-200';
      case 'warning': return 'bg-yellow-100 text-yellow-900 border-yellow-200';
      case 'info': return 'bg-blue-100 text-blue-800 border-blue-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  return (
    <div className="bg-white rounded-lg shadow">
      {title && (
        <div className="px-6 py-4 border-b">
          <h3 className="text-lg font-semibold">{title}</h3>
        </div>
      )}
      <div className="p-6 space-y-4">
        {insights.length === 0 ? (
          <p className="text-gray-500 text-sm">No insights available</p>
        ) : (
          insights.map((insight, idx) => (
            <div
              key={idx}
              className={`p-4 rounded-lg border ${getSeverityColor(insight.severity)}`}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <p className="font-medium text-sm">{insight.title}</p>
                  <p className="text-xs mt-1 opacity-80">{insight.category}</p>
                </div>
                <span className={`text-xs px-2 py-1 rounded-full uppercase font-semibold ${getSeverityColor(insight.severity)}`}>
                  {insight.severity}
                </span>
              </div>
              <p className="text-sm mt-2">{insight.description}</p>
              {insight.recommendation && (
                <p className="text-sm mt-2 font-medium">Recommendation: {insight.recommendation}</p>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
