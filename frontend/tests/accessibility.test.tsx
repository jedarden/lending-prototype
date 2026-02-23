/**
 * Accessibility Tests using axe-core
 * Tests WCAG 2.1 Level AA compliance for all major pages
 */

import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { axe, toHaveNoViolations } from 'jest-axe';
import { PortfolioAnalytics } from '../src/pages/PortfolioAnalytics';
import { CashFlowProjection } from '../src/pages/CashFlowProjection';
import { ScenarioAnalysis } from '../src/pages/ScenarioAnalysis';

expect.extend(toHaveNoViolations);

// Helper to render components with router
function renderWithRouter(component: React.ReactElement) {
  return render(
    <BrowserRouter>
      {component}
    </BrowserRouter>
  );
}

describe('Accessibility - WCAG 2.1 Level AA', () => {
  it('Portfolio Analytics page should have no accessibility violations', async () => {
    const { container } = renderWithRouter(<PortfolioAnalytics />);
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  it('Cash Flow Projection page should have no accessibility violations', async () => {
    const { container } = renderWithRouter(<CashFlowProjection />);
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  it('Scenario Analysis page should have no accessibility violations', async () => {
    const { container } = renderWithRouter(<ScenarioAnalysis />);
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
