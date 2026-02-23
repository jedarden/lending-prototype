import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Agentation } from 'agentation';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Layout } from './components/layout/Layout';
import { PortfolioAnalytics } from './pages/PortfolioAnalytics';
import { CashFlowProjection } from './pages/CashFlowProjection';
import { ScenarioAnalysis } from './pages/ScenarioAnalysis';

// Show Agentation in dev mode OR when ?feedback=true is in URL
const showFeedback = import.meta.env.DEV || new URLSearchParams(window.location.search).has('feedback');

export default function App() {
  return (
    <>
      <ErrorBoundary>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Layout />}>
              <Route index element={<Navigate to="/analytics" replace />} />
              <Route path="analytics" element={<PortfolioAnalytics />} />
              <Route path="cashflow" element={<CashFlowProjection />} />
              <Route path="scenarios" element={<ScenarioAnalysis />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </ErrorBoundary>
      {showFeedback && <Agentation />}
    </>
  );
}
