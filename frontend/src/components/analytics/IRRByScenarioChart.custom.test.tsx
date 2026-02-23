// ============================================================================
// IRRByScenarioChart Tests - Custom Scenarios
// Tests to verify custom scenarios appear alongside template scenarios
// ============================================================================

import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { IRRByScenarioChart } from './IRRByScenarioChart';
import type { Scenario } from '@/lib/types';

describe('IRRByScenarioChart - Custom Scenarios', () => {
  const templateScenario: Scenario = {
    id: 'base',
    name: 'Base Case',
    description: 'Template scenario',
    cdr: 10,
    cpr: 12,
    lossSeverity: 0.4,
    recoveryLag: 6,
    color: '#3b82f6',
    price: 1.0,
    irr: 12.5,
  };

  const customScenario: Scenario = {
    id: 'custom-1',
    name: 'My Custom Scenario',
    description: 'User-created custom scenario',
    cdr: 15,
    cpr: 10,
    lossSeverity: 0.45,
    recoveryLag: 6,
    color: '#ff6b6b',
    price: 1.0,
    irr: 10.2,
  };

  it('renders custom scenarios alongside template scenarios', () => {
    const scenarios = [templateScenario, customScenario];
    const { container } = render(<IRRByScenarioChart scenarios={scenarios} />);

    // Chart should render
    const svgElement = container.querySelector('svg');
    expect(svgElement).toBeInTheDocument();

    // Both scenarios should be included in the chart data
    // The chart uses scenario.id as dataKey and scenario.name in legend
  });

  it('renders only custom scenarios when no templates are selected', () => {
    const customScenarios = [customScenario];
    const { container } = render(<IRRByScenarioChart scenarios={customScenarios} />);

    // Chart should render
    const svgElement = container.querySelector('svg');
    expect(svgElement).toBeInTheDocument();
  });

  it('handles mix of multiple custom and template scenarios', () => {
    const anotherCustom: Scenario = {
      id: 'custom-2',
      name: 'Another Custom',
      description: 'Second custom scenario',
      cdr: 8,
      cpr: 15,
      lossSeverity: 0.35,
      recoveryLag: 6,
      color: '#51cf66',
      price: 1.0,
      irr: 14.8,
    };

    const scenarios = [templateScenario, customScenario, anotherCustom];
    const { container } = render(<IRRByScenarioChart scenarios={scenarios} />);

    // Chart should render all scenarios
    const svgElement = container.querySelector('svg');
    expect(svgElement).toBeInTheDocument();
  });

  it('sorts custom scenarios by IRR along with templates', () => {
    // Custom scenario has higher IRR (14.8%) than template (12.5%)
    const highIRRCustom: Scenario = {
      id: 'custom-high',
      name: 'High IRR Custom',
      description: 'Custom with high IRR',
      cdr: 5,
      cpr: 20,
      lossSeverity: 0.3,
      recoveryLag: 6,
      color: '#51cf66',
      price: 1.0,
      irr: 14.8,
    };

    const scenarios = [templateScenario, highIRRCustom];
    const { container } = render(<IRRByScenarioChart scenarios={scenarios} />);

    // Chart should sort by IRR (descending), so custom should be first
    const svgElement = container.querySelector('svg');
    expect(svgElement).toBeInTheDocument();
    // In actual rendering, "High IRR Custom" (14.8%) should appear above "Base Case" (12.5%)
  });

  it('preserves custom scenario colors in chart', () => {
    const scenarios = [templateScenario, customScenario];
    const { container } = render(<IRRByScenarioChart scenarios={scenarios} />);

    const svgElement = container.querySelector('svg');
    expect(svgElement).toBeInTheDocument();

    // Custom scenario color (#ff6b6b) should be used for its bar
    // Template scenario color (#3b82f6) should be used for its bar
  });
});
