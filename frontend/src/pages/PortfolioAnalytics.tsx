// ============================================================================
// Portfolio Analytics Page
// Displays pre-computed stratifications, credit metrics, performance curves, and insights
// ============================================================================

import { data } from '@/lib/data/loader';
import { VintagePerformanceChart } from '@/components/VintagePerformanceChart';
import { CumulativeCurvesChart } from '@/components/CumulativeCurvesChart';
import { CreditMetricsCard } from '@/components/CreditMetricsCard';
import { RollRateMatrix } from '@/components/RollRateMatrix';
import { StratificationTable } from '@/components/StratificationTable';
import { InsightsPanel } from '@/components/InsightsPanel';
import { PortfolioSummary } from '@/components/analytics/PortfolioSummary';
import { ChoroplethMap } from '@/components/ChoroplethMap';
import { PortfolioAnalyticsLoader } from '@/components/ui/LoadingSkeleton';
import { useDataLoading } from '@/hooks/useDataLoading';

// Main Portfolio Analytics Page
export function PortfolioAnalytics() {
  const isLoading = useDataLoading(300);

  if (isLoading) {
    return <PortfolioAnalyticsLoader />;
  }

  return (
    <div className="p-4 sm:p-6 space-y-6">
      <div className="mb-6">
        <h1 className="text-xl sm:text-2xl font-bold text-gray-900">Portfolio Analytics</h1>
        <p className="text-sm sm:text-base text-gray-600">Overview of portfolio composition, credit metrics, and performance</p>
      </div>

      <PortfolioSummary />
      <StratificationTable />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        <CreditMetricsCard creditMetrics={data.creditMetrics} />
        <ChoroplethMap stateData={data.stratifications.state} />
      </div>
      <VintagePerformanceChart data={data.performance.vintageCurves} />
      <CumulativeCurvesChart data={data.performance.cumulativeCurves} />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        <div className="bg-white rounded-lg shadow p-4 sm:p-6">
          <RollRateMatrix />
        </div>
        <InsightsPanel insights={data.insights.insights} title="Portfolio Insights" />
      </div>
    </div>
  );
}
