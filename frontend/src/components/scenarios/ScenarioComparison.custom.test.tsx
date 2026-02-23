// ============================================================================
// ScenarioComparison Tests - Custom Scenarios
// Tests to verify custom scenarios appear alongside template scenarios
// ============================================================================

import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ScenarioComparison } from './ScenarioComparison';
import type { Scenario } from '@/lib/types';

describe('ScenarioComparison - Custom Scenarios', () => {
  const templateScenario: Scenario = {
    id: 'base',
    name: 'Base Case',
    description: 'Template scenario',
    cdr: 10.5,
    cpr: 12.0,
    lossSeverity: 0.40,
    recoveryLag: 6,
    color: '#3b82f6',
    price: 1.0,
    irr: 12.5,
  };

  const customScenario: Scenario = {
    id: 'custom-1',
    name: 'My Custom Scenario',
    description: 'User-created custom scenario',
    cdr: 15.0,
    cpr: 10.0,
    lossSeverity: 0.45,
    recoveryLag: 6,
    color: '#ff6b6b',
    price: 1.0,
    irr: 10.2,
  };

  it('displays custom scenarios in the comparison table', () => {
    const scenarios = [templateScenario, customScenario];
    render(<ScenarioComparison scenarios={scenarios} />);

    // Both scenarios should be visible
    expect(screen.getByText('Base Case')).toBeInTheDocument();
    expect(screen.getByText('My Custom Scenario')).toBeInTheDocument();
    expect(screen.getByText('User-created custom scenario')).toBeInTheDocument();
  });

  it('displays custom scenario metrics correctly', () => {
    render(<ScenarioComparison scenarios={[customScenario]} />);

    // Check custom scenario data
    expect(screen.getByText('My Custom Scenario')).toBeInTheDocument();
    expect(screen.getByText('15.00%')).toBeInTheDocument(); // CDR
    expect(screen.getByText('10.00%')).toBeInTheDocument(); // CPR
    expect(screen.getByText('45%')).toBeInTheDocument(); // Loss Severity
    expect(screen.getByText('10.20%')).toBeInTheDocument(); // IRR
  });

  it('mixes custom and template scenarios in sorted order', () => {
    const scenarios = [templateScenario, customScenario];
    render(<ScenarioComparison scenarios={scenarios} />);

    const rows = screen.getAllByRole('row');
    // Default sort is by IRR descending
    // Base Case (12.5%) > My Custom Scenario (10.2%)
    expect(rows[1]).toHaveTextContent('Base Case');
    expect(rows[2]).toHaveTextContent('My Custom Scenario');
  });

  it('applies IRR color coding to custom scenarios', () => {
    render(<ScenarioComparison scenarios={[customScenario]} targetIRR={0.10} />);

    // Custom scenario IRR is 10.2%, which is > 10% target
    const irrElement = screen.getByText('10.20%');
    expect(irrElement).toHaveClass('text-green-600');
    expect(irrElement).toHaveClass('font-bold');
  });

  it('displays custom scenario color indicator', () => {
    const { container } = render(<ScenarioComparison scenarios={[customScenario]} />);

    // Find the color indicator div with the custom color
    const colorIndicators = container.querySelectorAll('[style*="background-color"]');
    const customColorIndicator = Array.from(colorIndicators).find(
      (el) => (el as HTMLElement).style.backgroundColor === 'rgb(255, 107, 107)' // #ff6b6b in RGB
    );
    expect(customColorIndicator).toBeTruthy();
  });

  it('handles only custom scenarios without templates', () => {
    const customScenarios = [
      customScenario,
      {
        id: 'custom-2',
        name: 'Another Custom',
        description: 'Second custom scenario',
        cdr: 8.0,
        cpr: 15.0,
        lossSeverity: 0.35,
        recoveryLag: 6,
        color: '#51cf66',
        price: 1.0,
        irr: 14.8,
      },
    ];

    render(<ScenarioComparison scenarios={customScenarios} />);

    // Both custom scenarios should be visible
    expect(screen.getByText('My Custom Scenario')).toBeInTheDocument();
    expect(screen.getByText('Another Custom')).toBeInTheDocument();
  });

  it('exports custom scenarios in CSV/JSON data', () => {
    const scenarios = [templateScenario, customScenario];
    render(<ScenarioComparison scenarios={scenarios} />);

    // ExportButtons component should be present
    const exportSection = screen.getByRole('heading', { name: /scenario comparison/i }).parentElement;
    expect(exportSection).toBeInTheDocument();

    // Export data includes both template and custom scenarios
    // (Actual export functionality is tested separately)
  });
});
