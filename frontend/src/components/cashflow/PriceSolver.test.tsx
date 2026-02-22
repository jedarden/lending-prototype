import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { PriceSolver } from './PriceSolver';

describe('PriceSolver', () => {
  const defaultCashFlows = [100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100];
  const defaultUPB = 1000;

  it('renders with default target IRR', () => {
    render(
      <PriceSolver
        cashFlows={defaultCashFlows}
        upb={defaultUPB}
      />
    );

    expect(screen.getByText('Price Solver')).toBeInTheDocument();
    expect(screen.getByLabelText('Target IRR')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Calculate Price' })).toBeInTheDocument();
  });

  it('calculates price correctly when button is clicked', async () => {
    render(
      <PriceSolver
        cashFlows={defaultCashFlows}
        upb={defaultUPB}
        defaultTargetIRR={10}
      />
    );

    const input = screen.getByLabelText('Target IRR');
    const button = screen.getByRole('button', { name: 'Calculate Price' });

    // Clear and enter new value
    fireEvent.change(input, { target: { value: '10' } });
    fireEvent.click(button);

    await waitFor(() => {
      // Should show result
      expect(screen.getByText(/Price for 10% IRR:/)).toBeInTheDocument();
    });
  });

  it('shows price as percentage of UPB', async () => {
    render(
      <PriceSolver
        cashFlows={defaultCashFlows}
        upb={1200} // UPB that will give nice percentage
        defaultTargetIRR={10}
      />
    );

    const button = screen.getByRole('button', { name: 'Calculate Price' });
    fireEvent.click(button);

    await waitFor(() => {
      expect(screen.getByText(/% of UPB/)).toBeInTheDocument();
    });
  });

  it('validates negative input', async () => {
    render(
      <PriceSolver
        cashFlows={defaultCashFlows}
        upb={defaultUPB}
      />
    );

    const input = screen.getByLabelText('Target IRR');
    const button = screen.getByRole('button', { name: 'Calculate Price' });

    fireEvent.change(input, { target: { value: '-5' } });
    fireEvent.click(button);

    await waitFor(() => {
      expect(screen.getByText('Target IRR cannot be negative')).toBeInTheDocument();
    });
  });

  it('validates input over 100', async () => {
    render(
      <PriceSolver
        cashFlows={defaultCashFlows}
        upb={defaultUPB}
      />
    );

    const input = screen.getByLabelText('Target IRR');
    const button = screen.getByRole('button', { name: 'Calculate Price' });

    fireEvent.change(input, { target: { value: '150' } });
    fireEvent.click(button);

    await waitFor(() => {
      expect(screen.getByText('Target IRR cannot exceed 100%')).toBeInTheDocument();
    });
  });

  it('validates non-numeric input', async () => {
    render(
      <PriceSolver
        cashFlows={defaultCashFlows}
        upb={defaultUPB}
      />
    );

    const input = screen.getByLabelText('Target IRR');
    const button = screen.getByRole('button', { name: 'Calculate Price' });

    fireEvent.change(input, { target: { value: 'abc' } });
    fireEvent.click(button);

    await waitFor(() => {
      expect(screen.getByText('Please enter a valid number')).toBeInTheDocument();
    });
  });

  it('handles empty cash flows', async () => {
    render(
      <PriceSolver
        cashFlows={[]}
        upb={defaultUPB}
      />
    );

    const button = screen.getByRole('button', { name: 'Calculate Price' });
    fireEvent.click(button);

    await waitFor(() => {
      expect(screen.getByText('No cash flows available')).toBeInTheDocument();
    });
  });

  it('handles zero UPB', async () => {
    render(
      <PriceSolver
        cashFlows={defaultCashFlows}
        upb={0}
      />
    );

    const button = screen.getByRole('button', { name: 'Calculate Price' });
    fireEvent.click(button);

    await waitFor(() => {
      expect(screen.getByText('UPB must be positive')).toBeInTheDocument();
    });
  });

  it('calls onCalculate callback with result', async () => {
    const onCalculate = vi.fn();

    render(
      <PriceSolver
        cashFlows={defaultCashFlows}
        upb={defaultUPB}
        defaultTargetIRR={10}
        onCalculate={onCalculate}
      />
    );

    const button = screen.getByRole('button', { name: 'Calculate Price' });
    fireEvent.click(button);

    await waitFor(() => {
      expect(onCalculate).toHaveBeenCalledWith(
        expect.any(Number),
        10
      );
    });
  });

  it('calculates on Enter key press', async () => {
    render(
      <PriceSolver
        cashFlows={defaultCashFlows}
        upb={defaultUPB}
        defaultTargetIRR={15}
      />
    );

    const input = screen.getByLabelText('Target IRR');
    fireEvent.change(input, { target: { value: '15' } });
    fireEvent.keyDown(input, { key: 'Enter' });

    await waitFor(() => {
      expect(screen.getByText(/Price for 15% IRR:/)).toBeInTheDocument();
    });
  });

  it('shows spinner while calculating', async () => {
    render(
      <PriceSolver
        cashFlows={defaultCashFlows}
        upb={defaultUPB}
      />
    );

    const button = screen.getByRole('button', { name: 'Calculate Price' });
    fireEvent.click(button);

    // Spinner should be visible briefly
    expect(screen.getByText('Calculating...')).toBeInTheDocument();
  });
});
