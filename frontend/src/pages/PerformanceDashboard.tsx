import { PerformanceMonitor } from '../components/PerformanceMonitor';

export function PerformanceDashboard() {
  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Performance Dashboard</h1>
        <p className="mt-2 text-gray-600">
          Monitor application performance metrics including Core Web Vitals, IRR calculations, chart renders, and user interactions.
        </p>
      </div>

      <div className="space-y-6">
        {/* Core Web Vitals Info */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <h2 className="text-lg font-semibold text-blue-900 mb-2">About Core Web Vitals</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 text-sm text-blue-800">
            <div>
              <strong>LCP (Largest Contentful Paint)</strong>
              <p className="text-blue-600">Measures loading performance. Good: &lt; 2.5s</p>
            </div>
            <div>
              <strong>INP (Interaction to Next Paint)</strong>
              <p className="text-blue-600">Measures interactivity. Good: &lt; 200ms</p>
            </div>
            <div>
              <strong>CLS (Cumulative Layout Shift)</strong>
              <p className="text-blue-600">Measures visual stability. Good: &lt; 0.1</p>
            </div>
            <div>
              <strong>FCP (First Contentful Paint)</strong>
              <p className="text-blue-600">Measures perceived load speed. Good: &lt; 1.8s</p>
            </div>
            <div>
              <strong>TTFB (Time to First Byte)</strong>
              <p className="text-blue-600">Measures server response time. Good: &lt; 800ms</p>
            </div>
          </div>
        </div>

        {/* Performance Monitor */}
        <PerformanceMonitor />

        {/* Additional Info */}
        <div className="bg-gray-50 rounded-lg p-4">
          <h3 className="text-sm font-semibold text-gray-700 mb-2">How to Use This Dashboard</h3>
          <ul className="text-sm text-gray-600 space-y-1 list-disc list-inside">
            <li>Navigate through the application to collect performance metrics</li>
            <li>Metrics are collected automatically for IRR calculations, chart renders, and user interactions</li>
            <li>Auto-refresh updates the table every 5 seconds with new data</li>
            <li>P95 and P99 percentiles indicate the worst-case performance for most users</li>
            <li>Performance budgets show target thresholds for each metric type</li>
            <li>Critical status indicates metrics exceeding performance budgets</li>
          </ul>
        </div>

        {/* Performance Tips */}
        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <h3 className="text-sm font-semibold text-green-900 mb-2">Performance Optimization Tips</h3>
          <ul className="text-sm text-green-800 space-y-1 list-disc list-inside">
            <li><strong>IRR Calculation:</strong> Reduce scenario count or simplify cashflow models if calculations exceed 100ms</li>
            <li><strong>Chart Rendering:</strong> Limit data points displayed or use data aggregation for large datasets</li>
            <li><strong>Bundle Size:</strong> Enable code splitting and lazy loading for routes (already implemented)</li>
            <li><strong>User Interactions:</strong> Debounce slider inputs and optimize re-renders with React.memo</li>
            <li><strong>Network:</strong> Enable compression, use CDN, and implement service worker caching (PWA enabled)</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
