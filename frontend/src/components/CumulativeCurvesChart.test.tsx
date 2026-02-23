/**
 * Tests for CumulativeCurvesChart component
 * Focus: Series toggle functionality (bd-9pa)
 */

import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { CumulativeCurvesChart } from './CumulativeCurvesChart';
import type { CumulativeCurves } from '@/lib/types';

// Mock recharts to avoid canvas rendering issues in tests
vi.mock('recharts', () => ({
  LineChart: ({ children }: any) => <div data-testid="line-chart">{children}</div>,
  Line: ({ dataKey, name }: any) => <div data-testid={`line-${dataKey}`}>{name}</div>,
  XAxis: () => <div data-testid="x-axis" />,
  YAxis: () => <div data-testid="y-axis" />,
  Tooltip: () => <div data-testid="tooltip" />,
  Legend: ({ content }: any) => {
    const mockPayload = [
      { dataKey: '2014.0Q1.0', value: '2014.0Q1.0', color: '#2563eb' },
      { dataKey: '2015.0Q1.0', value: '2015.0Q1.0', color: '#dc2626' },
    ];
    return content({ payload: mockPayload });
  },
  ResponsiveContainer: ({ children }: any) => <div data-testid="responsive-container">{children}</div>,
  CartesianGrid: () => <div data-testid="cartesian-grid" />,
}));

// Mock data for testing
const mockCumulativeCurves: CumulativeCurves = {
  '2014.0Q1.0': {
    originated_upb: 1000000,
    loan_count: 100,
    max_age_months: 3,
    monthly_curves: [
      { month: 1, cumulative_cdr: 0.1, cumulative_cpr: 0.5, remaining_factor: 99.9 },
      { month: 2, cumulative_cdr: 0.2, cumulative_cpr: 1.0, remaining_factor: 99.8 },
      { month: 3, cumulative_cdr: 0.3, cumulative_cpr: 1.5, remaining_factor: 99.7 },
    ],
  },
  '2015.0Q1.0': {
    originated_upb: 1200000,
    loan_count: 120,
    max_age_months: 3,
    monthly_curves: [
      { month: 1, cumulative_cdr: 0.15, cumulative_cpr: 0.6, remaining_factor: 99.85 },
      { month: 2, cumulative_cdr: 0.25, cumulative_cpr: 1.1, remaining_factor: 99.75 },
      { month: 3, cumulative_cdr: 0.35, cumulative_cpr: 1.6, remaining_factor: 99.65 },
    ],
  },
};

describe('CumulativeCurvesChart - Series Toggle', () => {
  it('should hide series when legend item is clicked', () => {
    render(<CumulativeCurvesChart data={mockCumulativeCurves} />);

    // Find the legend button for 2014 Q1
    const legend2014Q1 = screen.getByText('2014 Q1');
    expect(legend2014Q1).toBeInTheDocument();

    // The legend button
    const button = legend2014Q1.closest('button');
    expect(button).toHaveStyle('text-decoration: none');

    // Click to hide the series
    fireEvent.click(button!);

    // Check if the legend item has strikethrough (indicating hidden state)
    expect(button).toHaveStyle('text-decoration: line-through');
  });

  it('should show series again when hidden legend item is clicked (bd-9pa bug fix)', () => {
    render(<CumulativeCurvesChart data={mockCumulativeCurves} />);

    // Find the legend button for 2014 Q1
    const legend2014Q1 = screen.getByText('2014 Q1');
    const button = legend2014Q1.closest('button');

    // Initial state - no strikethrough
    expect(button).toHaveStyle('text-decoration: none');

    // First click - hide the series
    fireEvent.click(button!);
    expect(button).toHaveStyle('text-decoration: line-through');

    // Second click - should show the series again (THIS WAS THE BUG)
    fireEvent.click(button!);
    expect(button).toHaveStyle('text-decoration: none');
  });

  it('should toggle multiple series independently', () => {
    render(<CumulativeCurvesChart data={mockCumulativeCurves} />);

    const legend2014Q1 = screen.getByText('2014 Q1');
    const legend2015Q1 = screen.getByText('2015 Q1');
    const button2014 = legend2014Q1.closest('button');
    const button2015 = legend2015Q1.closest('button');

    // Hide 2014 Q1
    fireEvent.click(button2014!);
    expect(button2014).toHaveStyle('text-decoration: line-through');
    expect(button2015).toHaveStyle('text-decoration: none');

    // Hide 2015 Q1
    fireEvent.click(button2015!);
    expect(button2014).toHaveStyle('text-decoration: line-through');
    expect(button2015).toHaveStyle('text-decoration: line-through');

    // Show 2014 Q1 again (should work)
    fireEvent.click(button2014!);
    expect(button2014).toHaveStyle('text-decoration: none');
    expect(button2015).toHaveStyle('text-decoration: line-through');

    // Show 2015 Q1 again (should work)
    fireEvent.click(button2015!);
    expect(button2014).toHaveStyle('text-decoration: none');
    expect(button2015).toHaveStyle('text-decoration: none');
  });

  it('should work with Enable All button', () => {
    render(<CumulativeCurvesChart data={mockCumulativeCurves} />);

    const legend2014Q1 = screen.getByText('2014 Q1');
    const legend2015Q1 = screen.getByText('2015 Q1');
    const button2014 = legend2014Q1.closest('button');
    const button2015 = legend2015Q1.closest('button');

    // Hide both series
    fireEvent.click(button2014!);
    fireEvent.click(button2015!);
    expect(button2014).toHaveStyle('text-decoration: line-through');
    expect(button2015).toHaveStyle('text-decoration: line-through');

    // Enable all
    const enableAllButton = screen.getByText('Enable All');
    fireEvent.click(enableAllButton);

    // Both should be visible
    expect(button2014).toHaveStyle('text-decoration: none');
    expect(button2015).toHaveStyle('text-decoration: none');
  });

  it('should work with Disable All button', () => {
    render(<CumulativeCurvesChart data={mockCumulativeCurves} />);

    const legend2014Q1 = screen.getByText('2014 Q1');
    const legend2015Q1 = screen.getByText('2015 Q1');
    const button2014 = legend2014Q1.closest('button');
    const button2015 = legend2015Q1.closest('button');

    // Initially visible
    expect(button2014).toHaveStyle('text-decoration: none');
    expect(button2015).toHaveStyle('text-decoration: none');

    // Disable all
    const disableAllButton = screen.getByText('Disable All');
    fireEvent.click(disableAllButton);

    // Both should be hidden
    expect(button2014).toHaveStyle('text-decoration: line-through');
    expect(button2015).toHaveStyle('text-decoration: line-through');
  });
});
