import { FiWifiOff, FiRefreshCw } from 'react-icons/fi';

/**
 * Offline fallback page shown when user is offline and tries to access an uncached page
 */
export function Offline() {
  const handleRetry = () => {
    window.location.reload();
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100 px-4">
      <div className="max-w-md w-full bg-white rounded-lg shadow-lg p-8 text-center">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gray-100 mb-4">
          <FiWifiOff className="w-8 h-8 text-gray-600" />
        </div>

        <h1 className="text-2xl font-bold text-gray-900 mb-2">
          You're Offline
        </h1>

        <p className="text-gray-600 mb-6">
          It looks like you've lost your internet connection. Don't worry - your cached data is still available.
        </p>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
          <p className="text-sm text-blue-800">
            <strong>Available offline:</strong> Previously viewed portfolio analytics, cash flow projections, and scenario analyses.
          </p>
        </div>

        <button
          onClick={handleRetry}
          className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
        >
          <FiRefreshCw className="w-4 h-4" />
          Try Again
        </button>

        <div className="mt-6 pt-6 border-t border-gray-200">
          <p className="text-sm text-gray-500">
            Go back to{' '}
            <a href="/analytics" className="text-blue-600 hover:text-blue-700 font-medium">
              Portfolio Analytics
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}
