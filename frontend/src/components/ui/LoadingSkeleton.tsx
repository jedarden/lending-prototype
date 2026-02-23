/**
 * Loading Skeleton Components
 * Provides visual feedback while data is loading
 */

/**
 * Generic skeleton box with shimmer animation
 * Accessible loading indicator with proper ARIA attributes
 */
export function SkeletonBox({ className = '' }: { className?: string }) {
  return (
    <div
      className={`animate-pulse bg-gray-200 rounded ${className}`}
      role="status"
      aria-live="polite"
      aria-label="Loading content..."
    />
  );
}

/**
 * Skeleton for text lines
 */
export function SkeletonText({ lines = 1, className = '' }: { lines?: number; className?: string }) {
  return (
    <div className={`space-y-2 ${className}`}>
      {Array.from({ length: lines }).map((_, i) => (
        <SkeletonBox
          key={i}
          className={`h-4 ${i === lines - 1 ? 'w-2/3' : 'w-full'}`}
        />
      ))}
    </div>
  );
}

/**
 * Skeleton for cards
 */
export function SkeletonCard({ className = '' }: { className?: string }) {
  return (
    <div className={`bg-white rounded-lg border border-gray-200 p-4 sm:p-6 ${className}`}>
      <div className="animate-pulse space-y-4">
        <SkeletonBox className="h-6 w-1/3" />
        <SkeletonText lines={3} />
        <div className="grid grid-cols-2 gap-4 mt-4">
          <SkeletonBox className="h-20" />
          <SkeletonBox className="h-20" />
        </div>
      </div>
    </div>
  );
}

/**
 * Skeleton for tables
 */
export function SkeletonTable({ rows = 5, cols = 4 }: { rows?: number; cols?: number }) {
  return (
    <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
      <div className="px-4 py-3 border-b border-gray-200">
        <SkeletonBox className="h-6 w-1/4" />
      </div>
      <div className="p-4">
        <div className="space-y-3">
          {/* Header row */}
          <div className="grid gap-4" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
            {Array.from({ length: cols }).map((_, i) => (
              <SkeletonBox key={`header-${i}`} className="h-4" />
            ))}
          </div>
          {/* Data rows */}
          {Array.from({ length: rows }).map((_, rowIndex) => (
            <div
              key={`row-${rowIndex}`}
              className="grid gap-4"
              style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}
            >
              {Array.from({ length: cols }).map((_, colIndex) => (
                <SkeletonBox key={`cell-${rowIndex}-${colIndex}`} className="h-4" />
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/**
 * Skeleton for charts
 */
export function SkeletonChart({ className = '' }: { className?: string }) {
  return (
    <div className={`bg-white rounded-lg border border-gray-200 p-4 sm:p-6 ${className}`}>
      <div className="animate-pulse space-y-4">
        <SkeletonBox className="h-6 w-1/4" />
        <SkeletonBox className="h-64 w-full" />
        <div className="flex justify-center gap-4">
          <SkeletonBox className="h-4 w-20" />
          <SkeletonBox className="h-4 w-20" />
          <SkeletonBox className="h-4 w-20" />
        </div>
      </div>
    </div>
  );
}

/**
 * Full page loading skeleton for Portfolio Analytics
 */
export function PortfolioAnalyticsLoader() {
  return (
    <div className="p-4 sm:p-6 space-y-6">
      {/* Page Header */}
      <div className="mb-6 space-y-2">
        <SkeletonBox className="h-8 w-64" />
        <SkeletonBox className="h-4 w-96" />
      </div>

      {/* Summary Section */}
      <SkeletonCard />

      {/* Stratification Table */}
      <SkeletonTable rows={8} cols={6} />

      {/* Two Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        <SkeletonCard />
        <SkeletonCard />
      </div>

      {/* Charts */}
      <SkeletonChart />
      <SkeletonChart />

      {/* Bottom Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        <SkeletonCard />
        <SkeletonCard />
      </div>
    </div>
  );
}

/**
 * Full page loading skeleton for Cash Flow Projection
 */
export function CashFlowProjectionLoader() {
  return (
    <div className="p-4 sm:p-6 space-y-4 sm:space-y-6">
      {/* Page Header */}
      <div className="space-y-2">
        <SkeletonBox className="h-8 w-64" />
        <SkeletonBox className="h-4 w-80" />
      </div>

      {/* Vintage Selector */}
      <SkeletonCard className="h-24" />

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
        {/* Left Column - Inputs */}
        <div className="lg:col-span-1 space-y-4">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>

        {/* Right Column - Results */}
        <div className="lg:col-span-2 space-y-4">
          {/* Result Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <SkeletonCard className="h-24" />
            <SkeletonCard className="h-24" />
            <SkeletonCard className="h-24" />
            <SkeletonCard className="h-24" />
          </div>

          {/* Summary */}
          <SkeletonCard />

          {/* Cash Flow Table */}
          <SkeletonTable rows={10} cols={8} />
        </div>
      </div>
    </div>
  );
}

/**
 * Full page loading skeleton for Scenario Analysis
 */
export function ScenarioAnalysisLoader() {
  return (
    <div className="p-4 sm:p-6 space-y-6">
      {/* Page Header */}
      <div className="mb-6 space-y-2">
        <SkeletonBox className="h-8 w-64" />
        <SkeletonBox className="h-4 w-96" />
      </div>

      {/* Controls */}
      <SkeletonCard className="h-32" />

      {/* Charts */}
      <SkeletonChart />
      <SkeletonChart />

      {/* Comparison Table */}
      <SkeletonTable rows={6} cols={5} />
    </div>
  );
}
