import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { CashFlowProjection } from './CashFlowProjection';

// Wrap component with Router context for analytics hook
function renderWithRouter(component: React.ReactElement) {
  return render(<BrowserRouter>{component}</BrowserRouter>);
}

describe('CashFlowProjection', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('renders vintage picker component', async () => {
    renderWithRouter(<CashFlowProjection />);

    // Fast-forward past the loading state (300ms)
    vi.advanceTimersByTime(300);

    // Wait for the loading state to complete
    await waitFor(() => {
      expect(screen.getByText('Select Vintage')).toBeInTheDocument();
    });

    // Check if the VintageTypeahead input is rendered
    const vintageInput = screen.getByPlaceholderText(/Type to search vintages/i);
    expect(vintageInput).toBeInTheDocument();
    expect(vintageInput).toBeVisible();
  });

  it('vintage picker is in the main content area', async () => {
    renderWithRouter(<CashFlowProjection />);

    // Fast-forward past the loading state
    vi.advanceTimersByTime(300);

    // Wait for the loading state to complete
    await waitFor(() => {
      const vintageSection = screen.getByText('Select Vintage').closest('div');
      expect(vintageSection).toBeInTheDocument();
    });

    const vintageSection = screen.getByText('Select Vintage').closest('div');

    // Verify it has the expected styling (white background, border, padding)
    expect(vintageSection).toHaveClass('bg-white');
    expect(vintageSection).toHaveClass('rounded-lg');
    expect(vintageSection).toHaveClass('border');
  });

  it('renders all main sections in correct order', async () => {
    renderWithRouter(<CashFlowProjection />);

    // Fast-forward past the loading state
    vi.advanceTimersByTime(300);

    // Wait for the loading state to complete
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Cash Flow Projection/i })).toBeInTheDocument();
    });

    // Verify page structure
    expect(screen.getByText('Select Vintage')).toBeInTheDocument();
    expect(screen.getByText('Portfolio Parameters')).toBeInTheDocument();

    // The vintage picker should appear before the portfolio parameters in the DOM
    const vintagePicker = screen.getByText('Select Vintage');
    const portfolioParams = screen.getByText('Portfolio Parameters');

    // Compare positions in the DOM
    const vintagePosition = vintagePicker.compareDocumentPosition(portfolioParams);
    // DOCUMENT_POSITION_FOLLOWING (4) means portfolioParams comes after vintagePicker
    expect(vintagePosition & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});
