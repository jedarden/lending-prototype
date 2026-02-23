import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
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
    // Check if content is a function (custom renderer)
    if (typeof content === 'function') {
      return (
        <div data-testid="custom-legend-used">
          {content({ payload: mockPayload })}
        </div>
      );
    }
    return <div data-testid="default-legend-used">Default Legend</div>;
  },
  ResponsiveContainer: ({ children }: any) => <div data-testid="responsive-container">{children}</div>,
  CartesianGrid: () => <div data-testid="cartesian-grid" />,
}));

describe('CashFlowChart - Debug Custom Legend', () => {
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
  ];

  it('uses custom legend renderer (not default)', () => {
    render(<CashFlowChart cashFlows={mockCashFlows} />);

    // Verify custom legend is used
    expect(screen.getByTestId('custom-legend-used')).toBeInTheDocument();
    expect(screen.queryByTestId('default-legend-used')).not.toBeInTheDocument();
  });

  it('custom legend renders list with two spans per item (color indicator + text)', () => {
    render(<CashFlowChart cashFlows={mockCashFlows} />);

    const legendItems = screen.getAllByRole('listitem');
    expect(legendItems).toHaveLength(5);

    // Each legend item should have two spans:
    // 1. Color indicator span (with backgroundColor)
    // 2. Text span
    legendItems.forEach((item) => {
      const spans = item.querySelectorAll('span');
      expect(spans.length).toBeGreaterThanOrEqual(2);

      // First span should be the color indicator
      const colorIndicator = spans[0];
      expect(colorIndicator).toHaveClass('w-3');
      expect(colorIndicator).toHaveClass('h-3');
      expect(colorIndicator).toHaveClass('rounded-sm');

      // Second span should be the text
      const textSpan = spans[1];
      expect(textSpan).toHaveClass('text-sm');
    });
  });
});
