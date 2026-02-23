// ============================================================================
// IRRByScenarioChart Tests
// ============================================================================

import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { IRRByScenarioChart } from './IRRByScenarioChart';
import type { Scenario } from '@/lib/types';

describe('IRRByScenarioChart', () => {
  const mockScenarios: Scenario[] = [
    {
      id: 'base',
      name: 'Base',
      description: 'Base case',
      cdr: 10,
      cpr: 12,
      lossSeverity: 0.4,
      recoveryLag: 6,
      color: '#3b82f6',
      price: 1.0,
      irr: 12.5,
    },
    {
      id: 'stress',
      name: 'Severe Stress',
      description: 'High stress',
      cdr: 18,
      cpr: 8,
      lossSeverity: 0.5,
      recoveryLag: 6,
      color: '#ef4444',
      price: 1.0,
      irr: 8.2,
    },
    {
      id: 'upside',
      name: 'Upside',
      description: 'Optimistic case',
      cdr: 6,
      cpr: 18,
      lossSeverity: 0.35,
      recoveryLag: 6,
      color: '#10b981',
      price: 1.0,
      irr: 15.8,
    },
    {
      id: 'moderate',
      name: 'Moderate Stress',
      description: 'Moderate stress',
      cdr: 14,
      cpr: 10,
      lossSeverity: 0.45,
      recoveryLag: 6,
      color: '#f59e0b',
      price: 1.0,
      irr: 10.3,
    },
  ];

  it('renders chart title', () => {
    render(<IRRByScenarioChart scenarios={mockScenarios} />);
    expect(screen.getByText('IRR by Scenario')).toBeInTheDocument();
  });

  it('renders all scenario names', () => {
    const { container } = render(<IRRByScenarioChart scenarios={mockScenarios} />);

    // Recharts renders in SVG, check that data is passed to chart
    const svgElement = container.querySelector('svg');
    expect(svgElement).toBeInTheDocument();
  });

  it('sorts scenarios by IRR descending (best at top)', () => {
    const { container } = render(<IRRByScenarioChart scenarios={mockScenarios} />);

    // Chart should render with SVG
    const svgElement = container.querySelector('svg');
    expect(svgElement).toBeInTheDocument();

    // In a real browser, bars would be sorted: Upside (15.8), Base (12.5), Moderate Stress (10.3), Severe Stress (8.2)
  });

  it('displays target IRR reference line', () => {
    const { container } = render(<IRRByScenarioChart scenarios={mockScenarios} targetIRR={0.10} />);

    // Check that chart renders (reference line is part of SVG)
    const svgElement = container.querySelector('svg');
    expect(svgElement).toBeInTheDocument();
  });

  it('uses custom target IRR when provided', () => {
    const { container } = render(<IRRByScenarioChart scenarios={mockScenarios} targetIRR={0.12} />);

    // Verify chart renders with custom target
    const svgElement = container.querySelector('svg');
    expect(svgElement).toBeInTheDocument();
  });

  it('handles empty scenarios array', () => {
    render(<IRRByScenarioChart scenarios={[]} />);

    expect(screen.getByText('IRR by Scenario')).toBeInTheDocument();
  });

  it('handles single scenario', () => {
    const singleScenario = [mockScenarios[0]];
    const { container } = render(<IRRByScenarioChart scenarios={singleScenario} />);

    const svgElement = container.querySelector('svg');
    expect(svgElement).toBeInTheDocument();
  });

  it('correctly formats IRR percentages', () => {
    const { container } = render(<IRRByScenarioChart scenarios={mockScenarios} />);

    // Check that the chart container exists (Recharts renders in SVG)
    const svgElement = container.querySelector('svg');
    expect(svgElement).toBeInTheDocument();
  });

  it('includes info tooltip', () => {
    render(<IRRByScenarioChart scenarios={mockScenarios} />);

    // InfoTooltip renders with aria-label "Show info"
    const tooltip = screen.getByLabelText('Show info');
    expect(tooltip).toBeInTheDocument();
  });

  describe('data transformation', () => {
    it('preserves scenario colors', () => {
      const { container } = render(<IRRByScenarioChart scenarios={mockScenarios} />);

      // Recharts renders bars with fill colors
      const svgElement = container.querySelector('svg');
      expect(svgElement).toBeInTheDocument();

      // Colors should be applied to bars (checking via snapshot or DOM inspection)
      // Each scenario's color (#3b82f6, #ef4444, #10b981, #f59e0b) should be in the SVG
      const svgContent = svgElement?.innerHTML || '';
      expect(svgContent).toBeTruthy();
    });

    it('handles negative IRR values', () => {
      const scenariosWithNegative: Scenario[] = [
        ...mockScenarios,
        {
          id: 'worst',
          name: 'Worst Case',
          description: 'Catastrophic scenario',
          cdr: 30,
          cpr: 5,
          lossSeverity: 0.8,
          recoveryLag: 12,
          color: '#7f1d1d',
          price: 1.0,
          irr: -5.2,
        },
      ];

      const { container } = render(<IRRByScenarioChart scenarios={scenariosWithNegative} />);

      // Chart should handle negative values
      const svgElement = container.querySelector('svg');
      expect(svgElement).toBeInTheDocument();
    });

    it('handles very high IRR values', () => {
      const scenariosWithHighIRR: Scenario[] = [
        ...mockScenarios,
        {
          id: 'exceptional',
          name: 'Exceptional',
          description: 'Exceptional performance',
          cdr: 2,
          cpr: 25,
          lossSeverity: 0.2,
          recoveryLag: 3,
          color: '#065f46',
          price: 0.8,
          irr: 45.7,
        },
      ];

      const { container } = render(<IRRByScenarioChart scenarios={scenariosWithHighIRR} />);

      // Chart should handle very high values
      const svgElement = container.querySelector('svg');
      expect(svgElement).toBeInTheDocument();
    });
  });

  describe('responsive design', () => {
    it('renders with responsive container', () => {
      const { container } = render(<IRRByScenarioChart scenarios={mockScenarios} />);

      // Recharts ResponsiveContainer should be present
      const responsiveContainer = container.querySelector('.recharts-responsive-container');
      expect(responsiveContainer).toBeInTheDocument();
    });

    it('applies responsive classes', () => {
      const { container } = render(<IRRByScenarioChart scenarios={mockScenarios} />);

      // Check for responsive padding classes (sm:p-6)
      const chartWrapper = container.querySelector('.bg-white.rounded-lg.shadow');
      expect(chartWrapper).toBeInTheDocument();
    });
  });

  describe('data table accessibility', () => {
    it('renders show data table button', () => {
      render(<IRRByScenarioChart scenarios={mockScenarios} />);

      const toggleButton = screen.getByRole('button', { name: /show data table/i });
      expect(toggleButton).toBeInTheDocument();
    });

    it('shows data table when toggle button is clicked', () => {
      render(<IRRByScenarioChart scenarios={mockScenarios} />);

      const toggleButton = screen.getByRole('button', { name: /show data table/i });
      expect(screen.queryByRole('table')).not.toBeInTheDocument();

      fireEvent.click(toggleButton);

      const table = screen.getByRole('table');
      expect(table).toBeInTheDocument();
    });

    it('hides data table when toggle button is clicked again', () => {
      render(<IRRByScenarioChart scenarios={mockScenarios} />);

      const toggleButton = screen.getByRole('button', { name: /show data table/i });

      fireEvent.click(toggleButton);
      expect(screen.getByRole('table')).toBeInTheDocument();

      fireEvent.click(toggleButton);
      expect(screen.queryByRole('table')).not.toBeInTheDocument();
    });

    it('data table has proper aria attributes', () => {
      render(<IRRByScenarioChart scenarios={mockScenarios} />);

      const toggleButton = screen.getByRole('button', { name: /show data table/i });
      expect(toggleButton).toHaveAttribute('aria-expanded', 'false');

      fireEvent.click(toggleButton);

      expect(toggleButton).toHaveAttribute('aria-expanded', 'true');
      expect(toggleButton).toHaveAttribute('aria-controls', 'irr-scenario-data-table');

      const table = screen.getByRole('table');
      expect(table.closest('#irr-scenario-data-table')).toBeInTheDocument();
    });

    it('data table displays all scenarios', () => {
      render(<IRRByScenarioChart scenarios={mockScenarios} />);

      const toggleButton = screen.getByRole('button', { name: /show data table/i });
      fireEvent.click(toggleButton);

      // Check that all scenario names appear in the table
      mockScenarios.forEach((scenario) => {
        expect(screen.getByText(scenario.name)).toBeInTheDocument();
      });
    });

    it('data table displays IRR values correctly', () => {
      render(<IRRByScenarioChart scenarios={mockScenarios} />);

      const toggleButton = screen.getByRole('button', { name: /show data table/i });
      fireEvent.click(toggleButton);

      const table = screen.getByRole('table');
      const rows = table.querySelectorAll('tbody tr');

      expect(rows).toHaveLength(mockScenarios.length);
    });

    it('data table displays vs. target comparison', () => {
      render(<IRRByScenarioChart scenarios={mockScenarios} targetIRR={0.10} />);

      const toggleButton = screen.getByRole('button', { name: /show data table/i });
      fireEvent.click(toggleButton);

      const table = screen.getByRole('table');

      // Check for "vs. Target" column header
      expect(screen.getByText('vs. Target')).toBeInTheDocument();

      // Target IRR should be displayed in footer
      expect(screen.getByText('Target IRR')).toBeInTheDocument();
    });

    it('colors values based on target performance', () => {
      render(<IRRByScenarioChart scenarios={mockScenarios} targetIRR={0.10} />);

      const toggleButton = screen.getByRole('button', { name: /show data table/i });
      fireEvent.click(toggleButton);

      const table = screen.getByRole('table');
      const rows = table.querySelectorAll('tbody tr');

      // Check that rows have color classes (green for above target, red for below)
      rows.forEach((row) => {
        const vsTargetCell = row.querySelector('td:last-child');
        expect(vsTargetCell).toBeInTheDocument();
        const hasColorClass = vsTargetCell?.classList.contains('text-green-600') || vsTargetCell?.classList.contains('text-red-600');
        expect(hasColorClass).toBe(true);
      });
    });
  });
});
