// ============================================================================
// ScenarioComparison Component Tests
// ============================================================================

import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ScenarioComparison } from './ScenarioComparison';
import type { Scenario } from '@/lib/types';

// Mock scenarios for testing
const mockScenarios: Scenario[] = [
  {
    id: 'base',
    name: 'Base Case',
    description: 'Historical average performance',
    cdr: 10.5,
    cpr: 12.0,
    lossSeverity: 0.40,
    recoveryLag: 6,
    color: '#3b82f6',
    price: 1.0,
    irr: 12.5, // Above 10% target
  },
  {
    id: 'stress',
    name: 'Stress Case',
    description: 'Elevated defaults',
    cdr: 18.0,
    cpr: 8.0,
    lossSeverity: 0.50,
    recoveryLag: 6,
    color: '#ef4444',
    price: 1.0,
    irr: 7.2, // Below 10% target
  },
  {
    id: 'upside',
    name: 'Upside Case',
    description: 'Low defaults',
    cdr: 6.0,
    cpr: 18.0,
    lossSeverity: 0.35,
    recoveryLag: 6,
    color: '#10b981',
    price: 1.0,
    irr: 15.8, // Above 10% target
  },
];

describe('ScenarioComparison', () => {
  describe('Rendering', () => {
    it('renders table with scenarios', () => {
      render(<ScenarioComparison scenarios={mockScenarios} />);

      // Check title
      expect(screen.getByText('Scenario Comparison')).toBeInTheDocument();

      // Check all scenarios are displayed
      expect(screen.getByText('Base Case')).toBeInTheDocument();
      expect(screen.getByText('Stress Case')).toBeInTheDocument();
      expect(screen.getByText('Upside Case')).toBeInTheDocument();
    });

    it('renders all column headers', () => {
      render(<ScenarioComparison scenarios={mockScenarios} />);

      expect(screen.getByText('Scenario')).toBeInTheDocument();
      expect(screen.getByText('CDR')).toBeInTheDocument();
      expect(screen.getByText('CPR')).toBeInTheDocument();
      expect(screen.getByText('Severity')).toBeInTheDocument();
      expect(screen.getByText('IRR')).toBeInTheDocument();
    });

    it('displays scenario data correctly', () => {
      render(<ScenarioComparison scenarios={mockScenarios} />);

      // Check unique CDR values
      expect(screen.getByText('10.50%')).toBeInTheDocument();
      expect(screen.getByText('6.00%')).toBeInTheDocument();

      // Check unique CPR values
      expect(screen.getByText('12.00%')).toBeInTheDocument();
      expect(screen.getByText('8.00%')).toBeInTheDocument();

      // Check that 18.00% appears twice (once for CDR, once for CPR)
      const eighteenPercent = screen.getAllByText('18.00%');
      expect(eighteenPercent).toHaveLength(2);

      // Check IRR values (unique)
      expect(screen.getByText('12.50%')).toBeInTheDocument();
      expect(screen.getByText('7.20%')).toBeInTheDocument();
      expect(screen.getByText('15.80%')).toBeInTheDocument();

      // Check severity values
      expect(screen.getByText('40%')).toBeInTheDocument();
      expect(screen.getByText('50%')).toBeInTheDocument();
      expect(screen.getByText('35%')).toBeInTheDocument();
    });

    it('renders empty state when no scenarios provided', () => {
      render(<ScenarioComparison scenarios={[]} />);

      expect(screen.getByText('No scenarios selected')).toBeInTheDocument();
      expect(screen.getByText('Select scenarios to compare their performance')).toBeInTheDocument();
    });
  });

  describe('IRR Color Coding', () => {
    it('colors IRR green when above target', () => {
      render(<ScenarioComparison scenarios={mockScenarios} targetIRR={0.10} />);

      // Base Case: 12.5% > 10% (green)
      const baseIRR = screen.getByText('12.50%');
      expect(baseIRR).toHaveClass('text-green-600');
      expect(baseIRR).toHaveClass('font-bold');

      // Upside Case: 15.8% > 10% (green)
      const upsideIRR = screen.getByText('15.80%');
      expect(upsideIRR).toHaveClass('text-green-600');
      expect(upsideIRR).toHaveClass('font-bold');
    });

    it('colors IRR red when below target', () => {
      render(<ScenarioComparison scenarios={mockScenarios} targetIRR={0.10} />);

      // Stress Case: 7.2% < 10% (red)
      const stressIRR = screen.getByText('7.20%');
      expect(stressIRR).toHaveClass('text-red-600');
      expect(stressIRR).toHaveClass('font-bold');
    });

    it('uses custom target IRR for color coding', () => {
      render(<ScenarioComparison scenarios={mockScenarios} targetIRR={0.13} />);

      // With 13% target:
      // Base Case: 12.5% < 13% (should be red)
      const baseIRR = screen.getByText('12.50%');
      expect(baseIRR).toHaveClass('text-red-600');

      // Upside Case: 15.8% > 13% (should be green)
      const upsideIRR = screen.getByText('15.80%');
      expect(upsideIRR).toHaveClass('text-green-600');
    });

    it('displays target IRR in footer', () => {
      render(<ScenarioComparison scenarios={mockScenarios} targetIRR={0.10} />);

      expect(screen.getByText('Target IRR: 10.0%')).toBeInTheDocument();
    });
  });

  describe('Sorting', () => {
    it('sorts by IRR descending by default', () => {
      render(<ScenarioComparison scenarios={mockScenarios} />);

      const rows = screen.getAllByRole('row');
      // Skip header row (index 0)
      // Expect: Upside (15.8%) > Base (12.5%) > Stress (7.2%)
      expect(rows[1]).toHaveTextContent('Upside Case');
      expect(rows[2]).toHaveTextContent('Base Case');
      expect(rows[3]).toHaveTextContent('Stress Case');
    });

    it('sorts by scenario name when name column clicked', () => {
      render(<ScenarioComparison scenarios={mockScenarios} />);

      const nameHeader = screen.getByText('Scenario').closest('th')!;
      fireEvent.click(nameHeader);

      const rows = screen.getAllByRole('row');
      // Expect alphabetical: Base, Stress, Upside
      expect(rows[1]).toHaveTextContent('Base Case');
      expect(rows[2]).toHaveTextContent('Stress Case');
      expect(rows[3]).toHaveTextContent('Upside Case');
    });

    it('toggles sort direction when clicking same column', () => {
      render(<ScenarioComparison scenarios={mockScenarios} />);

      const irrHeader = screen.getByText('IRR').closest('th')!;

      // First click: already sorted desc by IRR (Upside > Base > Stress)
      let rows = screen.getAllByRole('row');
      expect(rows[1]).toHaveTextContent('Upside Case');

      // Second click: toggle to ascending (Stress < Base < Upside)
      fireEvent.click(irrHeader);
      rows = screen.getAllByRole('row');
      expect(rows[1]).toHaveTextContent('Stress Case');
      expect(rows[2]).toHaveTextContent('Base Case');
      expect(rows[3]).toHaveTextContent('Upside Case');

      // Third click: toggle back to descending
      fireEvent.click(irrHeader);
      rows = screen.getAllByRole('row');
      expect(rows[1]).toHaveTextContent('Upside Case');
    });

    it('sorts by CDR when CDR column clicked', () => {
      render(<ScenarioComparison scenarios={mockScenarios} />);

      const cdrHeader = screen.getByText('CDR').closest('th')!;
      fireEvent.click(cdrHeader);

      const rows = screen.getAllByRole('row');
      // Expect descending: Stress (18%) > Base (10.5%) > Upside (6%)
      expect(rows[1]).toHaveTextContent('Stress Case');
      expect(rows[2]).toHaveTextContent('Base Case');
      expect(rows[3]).toHaveTextContent('Upside Case');
    });

    it('sorts by CPR when CPR column clicked', () => {
      render(<ScenarioComparison scenarios={mockScenarios} />);

      const cprHeader = screen.getByText('CPR').closest('th')!;
      fireEvent.click(cprHeader);

      const rows = screen.getAllByRole('row');
      // Expect descending: Upside (18%) > Base (12%) > Stress (8%)
      expect(rows[1]).toHaveTextContent('Upside Case');
      expect(rows[2]).toHaveTextContent('Base Case');
      expect(rows[3]).toHaveTextContent('Stress Case');
    });

    it('sorts by severity when Severity column clicked', () => {
      render(<ScenarioComparison scenarios={mockScenarios} />);

      const severityHeader = screen.getByText('Severity').closest('th')!;
      fireEvent.click(severityHeader);

      const rows = screen.getAllByRole('row');
      // Expect descending: Stress (50%) > Base (40%) > Upside (35%)
      expect(rows[1]).toHaveTextContent('Stress Case');
      expect(rows[2]).toHaveTextContent('Base Case');
      expect(rows[3]).toHaveTextContent('Upside Case');
    });
  });

  describe('Display Updates', () => {
    it('updates when scenarios prop changes', () => {
      const { rerender } = render(<ScenarioComparison scenarios={[mockScenarios[0]]} />);

      // Initially only Base Case
      expect(screen.getByText('Base Case')).toBeInTheDocument();
      expect(screen.queryByText('Stress Case')).not.toBeInTheDocument();

      // Update to show all scenarios
      rerender(<ScenarioComparison scenarios={mockScenarios} />);

      expect(screen.getByText('Base Case')).toBeInTheDocument();
      expect(screen.getByText('Stress Case')).toBeInTheDocument();
      expect(screen.getByText('Upside Case')).toBeInTheDocument();
    });

    it('shows empty state when scenarios become empty', () => {
      const { rerender } = render(<ScenarioComparison scenarios={mockScenarios} />);

      expect(screen.getByText('Base Case')).toBeInTheDocument();

      rerender(<ScenarioComparison scenarios={[]} />);

      expect(screen.getByText('No scenarios selected')).toBeInTheDocument();
      expect(screen.queryByText('Base Case')).not.toBeInTheDocument();
    });
  });

  describe('Accessibility', () => {
    it('renders as a table with proper structure', () => {
      render(<ScenarioComparison scenarios={mockScenarios} />);

      const table = screen.getByRole('table');
      expect(table).toBeInTheDocument();

      const headers = screen.getAllByRole('columnheader');
      expect(headers).toHaveLength(5);
    });

    it('has clickable column headers for sorting', () => {
      render(<ScenarioComparison scenarios={mockScenarios} />);

      const headers = screen.getAllByRole('columnheader');
      headers.forEach((header) => {
        expect(header).toHaveClass('cursor-pointer');
      });
    });
  });

  describe('Loss Severity Display', () => {
    it('displays loss severity as percentage', () => {
      render(<ScenarioComparison scenarios={mockScenarios} />);

      // lossSeverity is stored as decimal (0.40, 0.50, 0.35)
      // Should display as 40%, 50%, 35%
      expect(screen.getByText('40%')).toBeInTheDocument();
      expect(screen.getByText('50%')).toBeInTheDocument();
      expect(screen.getByText('35%')).toBeInTheDocument();
    });
  });
});
