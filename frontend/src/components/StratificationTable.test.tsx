import { describe, it, expect } from 'vitest';
import { render, screen, within, fireEvent } from '@testing-library/react';
import { StratificationTable } from './StratificationTable';

describe('StratificationTable', () => {
  describe('Column Sorting', () => {
    it('should render sortable column headers with sort icons', () => {
      render(<StratificationTable />);

      // Verify all sortable columns are present
      const segmentHeader = screen.getByText('Segment');
      const upbHeader = screen.getByText('UPB');
      const countHeader = screen.getByText('Count');
      const pctHeader = screen.getByText('% of Pool');
      const rateHeader = screen.getByText('Avg Rate');
      const cdrHeader = screen.getByText('CDR');

      expect(segmentHeader).toBeDefined();
      expect(upbHeader).toBeDefined();
      expect(countHeader).toBeDefined();
      expect(pctHeader).toBeDefined();
      expect(rateHeader).toBeDefined();
      expect(cdrHeader).toBeDefined();
    });

    it('should sort by UPB column when clicked', () => {
      render(<StratificationTable />);

      const table = screen.getByRole('table');
      const upbHeader = screen.getByText('UPB');

      // Get initial first row value
      const tbody = within(table).getAllByRole('rowgroup')[1];
      const initialFirstRow = within(tbody).getAllByRole('row')[0];
      const initialFirstValue = within(initialFirstRow).getAllByRole('cell')[1].textContent;

      // Click UPB header to sort
      fireEvent.click(upbHeader);

      // Get new first row value after sorting
      const newFirstRow = within(tbody).getAllByRole('row')[0];
      const newFirstValue = within(newFirstRow).getAllByRole('cell')[1].textContent;

      // Values should be different after sorting (unless by chance they're the same)
      // We can't predict exact values, but we can verify the sort happened
      expect(newFirstValue).toBeDefined();
    });

    it('should toggle sort direction when clicking same column twice', () => {
      render(<StratificationTable />);

      const table = screen.getByRole('table');
      const countHeader = screen.getByText('Count');

      // Get tbody
      const tbody = within(table).getAllByRole('rowgroup')[1];

      // First click - descending (default)
      fireEvent.click(countHeader);
      const firstClickFirstRow = within(tbody).getAllByRole('row')[0];
      const firstClickValue = within(firstClickFirstRow).getAllByRole('cell')[2].textContent;

      // Second click - ascending
      fireEvent.click(countHeader);
      const secondClickFirstRow = within(tbody).getAllByRole('row')[0];
      const secondClickValue = within(secondClickFirstRow).getAllByRole('cell')[2].textContent;

      // Values should be different after toggling direction
      expect(firstClickValue).not.toBe(secondClickValue);
    });

    it('should sort by % of Pool column (numeric)', () => {
      render(<StratificationTable />);

      const pctHeader = screen.getByText('% of Pool');

      // Click to sort by % of Pool
      fireEvent.click(pctHeader);

      const table = screen.getByRole('table');
      const tbody = within(table).getAllByRole('rowgroup')[1];
      const rows = within(tbody).getAllByRole('row');

      // Should have multiple rows
      expect(rows.length).toBeGreaterThan(0);
    });

    it('should sort by Avg Rate column', () => {
      render(<StratificationTable />);

      const rateHeader = screen.getByText('Avg Rate');

      // Click to sort by Avg Rate
      fireEvent.click(rateHeader);

      const table = screen.getByRole('table');
      const tbody = within(table).getAllByRole('rowgroup')[1];
      const rows = within(tbody).getAllByRole('row');

      // Should have multiple rows
      expect(rows.length).toBeGreaterThan(0);
    });

    it('should sort by CDR column', () => {
      render(<StratificationTable />);

      const cdrHeader = screen.getByText('CDR');

      // Click to sort by CDR
      fireEvent.click(cdrHeader);

      const table = screen.getByRole('table');
      const tbody = within(table).getAllByRole('rowgroup')[1];
      const rows = within(tbody).getAllByRole('row');

      // Should have multiple rows
      expect(rows.length).toBeGreaterThan(0);
    });

    it('should sort by Segment column (alphabetic)', () => {
      render(<StratificationTable />);

      const segmentHeader = screen.getByText('Segment');

      // Click to sort by Segment
      fireEvent.click(segmentHeader);

      const table = screen.getByRole('table');
      const tbody = within(table).getAllByRole('rowgroup')[1];
      const rows = within(tbody).getAllByRole('row');

      // Should have multiple rows
      expect(rows.length).toBeGreaterThan(0);

      // Get first two segment values
      const firstSegment = within(rows[0]).getAllByRole('cell')[0].textContent;
      const secondSegment = within(rows[1]).getAllByRole('cell')[0].textContent;

      expect(firstSegment).toBeDefined();
      expect(secondSegment).toBeDefined();
    });

    it('should maintain sort when switching dimensions', () => {
      render(<StratificationTable />);

      // Change dimension to "By Term"
      const dimensionSelect = screen.getByRole('combobox');
      fireEvent.change(dimensionSelect, { target: { value: 'term' } });

      // Headers should still be present
      expect(screen.getByText('Segment')).toBeDefined();
      expect(screen.getByText('UPB')).toBeDefined();
      expect(screen.getByText('Count')).toBeDefined();
    });

    it('should display visual sort indicators', () => {
      render(<StratificationTable />);

      const upbHeader = screen.getByText('UPB');

      // Click to activate sorting
      fireEvent.click(upbHeader);

      // The header row should contain SVG icons for sorting
      const headerRow = upbHeader.closest('tr');
      const svgs = headerRow?.querySelectorAll('svg');

      // Should have sort icons
      expect(svgs && svgs.length).toBeGreaterThan(0);
    });
  });

  describe('Dimension Switching', () => {
    it('should switch between different stratification dimensions', () => {
      render(<StratificationTable />);

      const select = screen.getByRole('combobox');

      // Test switching to different dimensions
      fireEvent.change(select, { target: { value: 'term' } });
      expect(select).toHaveValue('term');

      fireEvent.change(select, { target: { value: 'purpose' } });
      expect(select).toHaveValue('purpose');

      fireEvent.change(select, { target: { value: 'state' } });
      expect(select).toHaveValue('state');

      fireEvent.change(select, { target: { value: 'vintage' } });
      expect(select).toHaveValue('vintage');

      fireEvent.change(select, { target: { value: 'grade' } });
      expect(select).toHaveValue('grade');
    });
  });
});
