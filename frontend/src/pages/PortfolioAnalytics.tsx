// ============================================================================
// Portfolio Analytics Page
// Displays pre-computed stratifications, credit metrics, performance curves, and insights
// ============================================================================

import { lazy, Suspense } from 'react';
import { data } from '@/lib/data/loader';
import { CreditMetricsCard } from '@/components/CreditMetricsCard';
import { RollRateMatrix } from '@/components/RollRateMatrix';
import { StratificationTable } from '@/components/StratificationTable';
import { InsightsPanel } from '@/components/InsightsPanel';
import { PortfolioSummary } from '@/components/analytics/PortfolioSummary';
import { PortfolioAnalyticsLoader } from '@/components/ui/LoadingSkeleton';
import { useDataLoading } from '@/hooks/useDataLoading';
import { useAnalytics } from '@/hooks/useAnalytics';

// Lazy load heavy chart components (Recharts + d3 + react-simple-maps)
const VintagePerformanceChart = lazy(() => import('@/components/VintagePerformanceChart').then(m => ({ default: m.VintagePerformanceChart })));
const CumulativeCurvesChart = lazy(() => import('@/components/CumulativeCurvesChart').then(m => ({ default: m.CumulativeCurvesChart })));
const ChoroplethMap = lazy(() => import('@/components/ChoroplethMap').then(m => ({ default: m.ChoroplethMap })));

// Loading fallback for charts
function ChartLoadingFallback() {
  return (
    <div className="bg-white rounded-lg shadow p-4 sm:p-6">
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-blue-600 border-r-transparent"></div>
          <p className="mt-2 text-sm text-gray-600">Loading chart...</p>
        </div>
      </div>
    </div>
  );
}

// Main Portfolio Analytics Page
export function PortfolioAnalytics() {
  const isLoading = useDataLoading(300);
  // Track page views and interactions (automatically tracks page view on mount)
  useAnalytics();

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
        <Suspense fallback={<ChartLoadingFallback />}>
          <ChoroplethMap stateData={data.stratifications.state} />
        </Suspense>
      </div>
      <Suspense fallback={<ChartLoadingFallback />}>
        <VintagePerformanceChart data={data.performance.vintageCurves} />
      </Suspense>
      <Suspense fallback={<ChartLoadingFallback />}>
        <CumulativeCurvesChart data={data.performance.cumulativeCurves} />
      </Suspense>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        <div className="bg-white rounded-lg shadow p-4 sm:p-6">
          <RollRateMatrix />
        </div>
        <InsightsPanel insights={data.insights.insights} title="Portfolio Insights" />
      </div>
    </div>
  );
}
