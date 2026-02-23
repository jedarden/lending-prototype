import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { lazy, Suspense } from 'react';
import { Agentation } from 'agentation';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Layout } from './components/layout/Layout';
import { PWAUpdatePrompt } from './components/PWAUpdatePrompt';

// Lazy load page components for code splitting
const PortfolioAnalytics = lazy(() => import('./pages/PortfolioAnalytics').then(m => ({ default: m.PortfolioAnalytics })));
const CashFlowProjection = lazy(() => import('./pages/CashFlowProjection').then(m => ({ default: m.CashFlowProjection })));
const ScenarioAnalysis = lazy(() => import('./pages/ScenarioAnalysis').then(m => ({ default: m.ScenarioAnalysis })));
const PerformanceDashboard = lazy(() => import('./pages/PerformanceDashboard').then(m => ({ default: m.PerformanceDashboard })));
const Writeup = lazy(() => import('./pages/Writeup').then(m => ({ default: m.Writeup })));
const Offline = lazy(() => import('./pages/Offline').then(m => ({ default: m.Offline })));

// Show Agentation in dev mode OR when ?feedback=true is in URL
const showFeedback = import.meta.env.DEV || new URLSearchParams(window.location.search).has('feedback');

// Loading fallback for lazy-loaded routes
function RouteLoadingFallback() {
  return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="text-center">
        <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-blue-600 border-r-transparent"></div>
        <p className="mt-4 text-gray-600">Loading...</p>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <>
      <ErrorBoundary>
        <BrowserRouter>
          <Suspense fallback={<RouteLoadingFallback />}>
            <Routes>
              <Route path="/" element={<Layout />}>
                <Route index element={<Navigate to="/analytics" replace />} />
                <Route path="analytics" element={<PortfolioAnalytics />} />
                <Route path="cashflow" element={<CashFlowProjection />} />
                <Route path="scenarios" element={<ScenarioAnalysis />} />
                <Route path="performance" element={<PerformanceDashboard />} />
                <Route path="writeup" element={<Writeup />} />
              </Route>
              <Route path="/offline" element={<Offline />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </ErrorBoundary>
      <PWAUpdatePrompt />
      {showFeedback && <Agentation />}
    </>
  );
}
