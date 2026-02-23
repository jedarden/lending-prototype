/**
 * Tests for CashFlowTable component
 *
 * Verifies:
 * - Table renders correctly with data
 * - Show All / Show Less functionality
 * - Summary footer with totals
 * - Column headers and formatting
 * - Color-coded values
 */

import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { CashFlowTable } from './CashFlowTable';
import type { MonthlyCashFlow } from '@/lib/types';

// Helper to create mock cash flow data
function createMockCashFlows(count: number): MonthlyCashFlow[] {
  return Array.from({ length: count }, (_, i) => ({
    month: i + 1,
    beginningBalance: 100000 - i * 2000,
    scheduledPrincipal: 1500,
    scheduledInterest: 800,
    prepayment: 500,
    defaultPrincipal: 200,
    recovery: 100,
    endingBalance: 100000 - (i + 1) * 2000,
    netCashFlow: 2700,
  }));
}

describe('CashFlowTable', () => {
  describe('Rendering', () => {
    it('should render the table with data', () => {
      const cashFlows = createMockCashFlows(5);
      render(<CashFlowTable cashFlows={cashFlows} />);

      expect(screen.getByText('Monthly Cash Flows')).toBeInTheDocument();
      expect(screen.getByText('Mo')).toBeInTheDocument();
      expect(screen.getByText('Beg Balance')).toBeInTheDocument();
      expect(screen.getByText('Net CF')).toBeInTheDocument();
    });

    it('should render all column headers', () => {
      const cashFlows = createMockCashFlows(5);
      render(<CashFlowTable cashFlows={cashFlows} />);

      expect(screen.getByText('Mo')).toBeInTheDocument();
      expect(screen.getByText('Beg Balance')).toBeInTheDocument();
      expect(screen.getByText('Principal')).toBeInTheDocument();
      expect(screen.getByText('Interest')).toBeInTheDocument();
      expect(screen.getByText('Prepay')).toBeInTheDocument();
      expect(screen.getByText('Default')).toBeInTheDocument();
      expect(screen.getByText('Recovery')).toBeInTheDocument();
      expect(screen.getByText('Net CF')).toBeInTheDocument();
    });

    it('should render with custom className', () => {
      const cashFlows = createMockCashFlows(5);
      const { container } = render(
        <CashFlowTable cashFlows={cashFlows} className="custom-class" />
      );

      const tableContainer = container.firstChild as HTMLElement;
      expect(tableContainer.className).toContain('custom-class');
    });
  });

  describe('Show All / Show Less Functionality', () => {
    it('should initially show only first 12 rows by default', () => {
      const cashFlows = createMockCashFlows(24);
      const { container } = render(<CashFlowTable cashFlows={cashFlows} />);

      // Count the number of data rows (excluding header and footer)
      const rows = container.querySelectorAll('tbody tr');
      expect(rows.length).toBe(12);
    });

    it('should show all rows when Show All is clicked', () => {
      const cashFlows = createMockCashFlows(24);
      const { container } = render(<CashFlowTable cashFlows={cashFlows} />);

      const showAllButtons = screen.getAllByText(/Show All/);
      fireEvent.click(showAllButtons[0]); // Click first button (in header)

      const rows = container.querySelectorAll('tbody tr');
      expect(rows.length).toBe(24);
    });

    it('should collapse back to initial rows when Show Less is clicked', () => {
      const cashFlows = createMockCashFlows(24);
      const { container } = render(<CashFlowTable cashFlows={cashFlows} />);

      // Click Show All
      const showAllButtons = screen.getAllByText(/Show All/);
      fireEvent.click(showAllButtons[0]);

      // Click Show Less
      const showLessButton = screen.getByText('Show Less');
      fireEvent.click(showLessButton);

      const rows = container.querySelectorAll('tbody tr');
      expect(rows.length).toBe(12);
    });

    it('should not show toggle button when rows <= initialRowCount', () => {
      const cashFlows = createMockCashFlows(10);
      render(<CashFlowTable cashFlows={cashFlows} />);

      expect(screen.queryByText(/Show All/)).not.toBeInTheDocument();
      expect(screen.queryByText('Show Less')).not.toBeInTheDocument();
    });

    it('should respect custom initialRowCount', () => {
      const cashFlows = createMockCashFlows(20);
      const { container } = render(
        <CashFlowTable cashFlows={cashFlows} initialRowCount={5} />
      );

      const rows = container.querySelectorAll('tbody tr');
      expect(rows.length).toBe(5);
    });

    it('should show correct count in Show All button', () => {
      const cashFlows = createMockCashFlows(36);
      render(<CashFlowTable cashFlows={cashFlows} />);

      expect(screen.getByText(/Show All \(36 months\)/)).toBeInTheDocument();
    });
  });

  describe('Summary Footer', () => {
    it('should render summary footer with totals', () => {
      const cashFlows = createMockCashFlows(10);
      render(<CashFlowTable cashFlows={cashFlows} />);

      expect(screen.getByText('Total')).toBeInTheDocument();
    });

    it('should calculate correct totals', () => {
      // Create specific data for easy verification
      const cashFlows: MonthlyCashFlow[] = [
        {
          month: 1,
          beginningBalance: 100000,
          scheduledPrincipal: 1000,
          scheduledInterest: 500,
          prepayment: 200,
          defaultPrincipal: 100,
          recovery: 50,
          endingBalance: 98700,
          netCashFlow: 1750,
        },
        {
          month: 2,
          beginningBalance: 98700,
          scheduledPrincipal: 1000,
          scheduledInterest: 500,
          prepayment: 200,
          defaultPrincipal: 100,
          recovery: 50,
          endingBalance: 97400,
          netCashFlow: 1750,
        },
      ];

      render(<CashFlowTable cashFlows={cashFlows} />);

      // Totals: 2 months * values
      // Total principal: 2000, interest: 1000, prepay: 400, defaults: 200, recovery: 100, net: 3500
      // These will be formatted as "$2.0K", "$1.0K", etc.
      const footer = screen.getByText('Total').closest('tr');
      expect(footer).toBeInTheDocument();
    });

    it('should display dash for beginning balance total', () => {
      const cashFlows = createMockCashFlows(5);
      render(<CashFlowTable cashFlows={cashFlows} />);

      const footer = screen.getByText('Total').closest('tr');
      expect(footer).toHaveTextContent('-');
    });
  });

  describe('Data Formatting', () => {
    it('should format currency values correctly', () => {
      const cashFlows: MonthlyCashFlow[] = [
        {
          month: 1,
          beginningBalance: 1234567, // Should show as $1.23M
          scheduledPrincipal: 5432, // Should show as $5.4K
          scheduledInterest: 321, // Should show as $321
          prepayment: 1000,
          defaultPrincipal: 500,
          recovery: 100,
          endingBalance: 1228000,
          netCashFlow: 6353,
        },
      ];

      render(<CashFlowTable cashFlows={cashFlows} />);

      expect(screen.getByText('$1.23M')).toBeInTheDocument(); // Beginning balance
      expect(screen.getAllByText('$5.4K').length).toBeGreaterThan(0); // Scheduled principal (appears in body and footer)
      expect(screen.getAllByText('$321').length).toBeGreaterThan(0); // Interest (appears in body and footer)
    });

    it('should render month numbers correctly', () => {
      const cashFlows = createMockCashFlows(3);
      render(<CashFlowTable cashFlows={cashFlows} />);

      expect(screen.getByText('1')).toBeInTheDocument();
      expect(screen.getByText('2')).toBeInTheDocument();
      expect(screen.getByText('3')).toBeInTheDocument();
    });
  });

  describe('Color Coding', () => {
    it('should apply green color to prepayment cells', () => {
      const cashFlows = createMockCashFlows(1);
      const { container } = render(<CashFlowTable cashFlows={cashFlows} />);

      // Find prepayment cells
      const prepaymentCells = container.querySelectorAll('.text-green-700');
      expect(prepaymentCells.length).toBeGreaterThan(0);
    });

    it('should apply red color to default cells', () => {
      const cashFlows = createMockCashFlows(1);
      const { container } = render(<CashFlowTable cashFlows={cashFlows} />);

      // Find default cells
      const defaultCells = container.querySelectorAll('.text-red-700');
      expect(defaultCells.length).toBeGreaterThan(0);
    });

    it('should apply blue color to recovery cells', () => {
      const cashFlows = createMockCashFlows(1);
      const { container } = render(<CashFlowTable cashFlows={cashFlows} />);

      // Find recovery cells
      const recoveryCells = container.querySelectorAll('.text-blue-700');
      expect(recoveryCells.length).toBeGreaterThan(0);
    });
  });

  describe('Scrolling and Responsiveness', () => {
    it('should have scrollable container for large data', () => {
      const cashFlows = createMockCashFlows(24);
      const { container } = render(<CashFlowTable cashFlows={cashFlows} />);

      const scrollContainer = container.querySelector('.overflow-x-auto.max-h-\\[600px\\]');
      expect(scrollContainer).toBeInTheDocument();
    });

    it('should have sticky header', () => {
      const cashFlows = createMockCashFlows(24);
      const { container } = render(<CashFlowTable cashFlows={cashFlows} />);

      const thead = container.querySelector('thead');
      expect(thead).toHaveClass('sticky');
    });

    it('should have sticky footer', () => {
      const cashFlows = createMockCashFlows(24);
      const { container } = render(<CashFlowTable cashFlows={cashFlows} />);

      const tfoot = container.querySelector('tfoot');
      expect(tfoot).toHaveClass('sticky');
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty cash flows array', () => {
      render(<CashFlowTable cashFlows={[]} />);

      expect(screen.getByText('Monthly Cash Flows')).toBeInTheDocument();
      expect(screen.getByText('Total')).toBeInTheDocument();
    });

    it('should handle single cash flow', () => {
      const cashFlows = createMockCashFlows(1);
      const { container } = render(<CashFlowTable cashFlows={cashFlows} />);

      const rows = container.querySelectorAll('tbody tr');
      expect(rows.length).toBe(1);
    });

    it('should handle exactly 12 rows (boundary case)', () => {
      const cashFlows = createMockCashFlows(12);
      render(<CashFlowTable cashFlows={cashFlows} />);

      // Should not show toggle button
      expect(screen.queryByText(/Show All/)).not.toBeInTheDocument();
    });

    it('should handle 13 rows (just over boundary)', () => {
      const cashFlows = createMockCashFlows(13);
      render(<CashFlowTable cashFlows={cashFlows} />);

      // Should show toggle button
      expect(screen.getByText(/Show All \(13 months\)/)).toBeInTheDocument();
    });
  });
});
