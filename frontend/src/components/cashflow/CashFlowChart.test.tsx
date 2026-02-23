import { describe, it, expect } from 'vitest';
import { render, screen, within, fireEvent } from '@testing-library/react';
import { CashFlowChart } from './CashFlowChart';
import type { MonthlyCashFlow } from '@/lib/types';

// Mock recharts to avoid canvas rendering issues in tests
vi.mock('recharts', () => ({
  AreaChart: ({ children }: any) => <div data-testid="area-chart">{children}</div>,
  Area: ({ name, dataKey }: any) => <div data-testid={`area-${dataKey}`}>{name}</div>,
  XAxis: () => <div data-testid="x-axis" />,
  YAxis: () => <div data-testid="y-axis" />,
  Tooltip: () => <div data-testid="tooltip" />,
  Legend: ({ content }: any) => {
    const mockPayload = [
      { dataKey: 'principal', value: 'Principal', color: '#3b82f6' },
      { dataKey: 'interest', value: 'Interest', color: '#22c55e' },
      { dataKey: 'prepay', value: 'Prepayment', color: '#a855f7' },
      { dataKey: 'recovery', value: 'Recovery', color: '#14b8a6' },
      { dataKey: 'defaults', value: 'Defaults', color: '#ef4444' },
    ];
    return content({ payload: mockPayload });
  },
  ResponsiveContainer: ({ children }: any) => <div data-testid="responsive-container">{children}</div>,
  CartesianGrid: () => <div data-testid="cartesian-grid" />,
}));

describe('CashFlowChart', () => {
  const mockCashFlows: MonthlyCashFlow[] = [
    {
      month: 1,
      beginningBalance: 10000,
      scheduledPrincipal: 1000,
      scheduledInterest: 500,
      prepayment: 200,
      recovery: 100,
      defaultPrincipal: 50,
      endingBalance: 9000,
      netCashFlow: 1750,
    },
    {
      month: 2,
      beginningBalance: 9000,
      scheduledPrincipal: 1100,
      scheduledInterest: 490,
      prepayment: 250,
      recovery: 120,
      defaultPrincipal: 60,
      endingBalance: 8000,
      netCashFlow: 1900,
    },
  ];

  it('renders chart with all legend items', () => {
    render(<CashFlowChart cashFlows={mockCashFlows} />);

    // Check that all legend items are rendered by getting the list items
    const legendItems = screen.getAllByRole('listitem');
    expect(legendItems).toHaveLength(5);

    // Verify each legend text is present
    const legendTexts = legendItems.map(item => item.textContent);
    expect(legendTexts).toContain('Principal');
    expect(legendTexts).toContain('Interest');
    expect(legendTexts).toContain('Prepayment');
    expect(legendTexts).toContain('Recovery');
    expect(legendTexts).toContain('Defaults');
  });

  it('applies strikethrough when legend item is clicked', () => {
    render(<CashFlowChart cashFlows={mockCashFlows} />);

    const legendItems = screen.getAllByRole('listitem');
    const principalLegend = legendItems.find(item => item.textContent === 'Principal');
    expect(principalLegend).toBeDefined();

    const principalText = within(principalLegend!).getByText('Principal');
    expect(principalText).not.toHaveClass('line-through');

    fireEvent.click(principalLegend!);

    expect(principalText).toHaveClass('line-through');
    expect(principalText).toHaveClass('text-gray-400');
  });

  it('removes strikethrough when hidden legend item is clicked again', () => {
    render(<CashFlowChart cashFlows={mockCashFlows} />);

    const legendItems = screen.getAllByRole('listitem');
    const interestLegendItem = legendItems.find(item => item.textContent === 'Interest');
    expect(interestLegendItem).toBeDefined();

    const interestText = within(interestLegendItem!).getByText('Interest');

    // First click - hide
    fireEvent.click(interestLegendItem!);
    expect(interestText).toHaveClass('line-through');

    // Second click - show
    fireEvent.click(interestLegendItem!);
    expect(interestText).not.toHaveClass('line-through');
    expect(interestText).toHaveClass('text-gray-700');
  });

  it('toggles multiple series independently', () => {
    render(<CashFlowChart cashFlows={mockCashFlows} />);

    const legendItems = screen.getAllByRole('listitem');
    const principalLegendItem = legendItems.find(item => item.textContent === 'Principal');
    const prepaymentLegendItem = legendItems.find(item => item.textContent === 'Prepayment');
    const defaultsLegendItem = legendItems.find(item => item.textContent === 'Defaults');

    expect(principalLegendItem).toBeDefined();
    expect(prepaymentLegendItem).toBeDefined();
    expect(defaultsLegendItem).toBeDefined();

    const principalText = within(principalLegendItem!).getByText('Principal');
    const prepaymentText = within(prepaymentLegendItem!).getByText('Prepayment');
    const defaultsText = within(defaultsLegendItem!).getByText('Defaults');

    // Hide principal and prepayment
    fireEvent.click(principalLegendItem!);
    fireEvent.click(prepaymentLegendItem!);

    expect(principalText).toHaveClass('line-through');
    expect(prepaymentText).toHaveClass('line-through');
    expect(defaultsText).not.toHaveClass('line-through');

    // Show principal back
    fireEvent.click(principalLegendItem!);

    expect(principalText).not.toHaveClass('line-through');
    expect(prepaymentText).toHaveClass('line-through');
    expect(defaultsText).not.toHaveClass('line-through');
  });

  it('shows cursor pointer on legend items', () => {
    render(<CashFlowChart cashFlows={mockCashFlows} />);

    const legendItems = screen.getAllByRole('listitem');
    legendItems.forEach(item => {
      expect(item).toHaveClass('cursor-pointer');
    });
  });

  it('displays color indicators for each legend item', () => {
    render(<CashFlowChart cashFlows={mockCashFlows} />);

    const legendItems = screen.getAllByRole('listitem');

    // Each legend item should have a color indicator span
    legendItems.forEach(item => {
      const spans = within(item).getAllByRole('generic', { hidden: true });
      // First span should be the color indicator
      const colorIndicator = spans[0];
      expect(colorIndicator).toHaveClass('w-3');
      expect(colorIndicator).toHaveClass('h-3');
      expect(colorIndicator).toHaveClass('rounded-sm');
    });
  });
});
