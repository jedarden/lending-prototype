import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Agentation } from 'agentation';
import { Layout } from './components/layout/Layout';
import { PortfolioAnalytics } from './pages/PortfolioAnalytics';
import { CashFlowProjection } from './pages/CashFlowProjection';
import { ScenarioAnalysis } from './pages/ScenarioAnalysis';

export default function App() {
  return (
    <>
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
      {import.meta.env.DEV && <Agentation />}
    </>
  );
}
