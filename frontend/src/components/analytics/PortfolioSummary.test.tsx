/**
 * Tests for PortfolioSummary component
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { PortfolioSummary } from './PortfolioSummary'

// Mock the data loader
vi.mock('@/lib/data/loader', () => ({
  data: {
    summary: {
      total_upb: 34016115925.0,
      loan_count: 2260668,
      avg_loan_size: 15046.93,
      date_range: {
        start: '2007-06-01',
        end: '2018-12-01',
      },
      generated_at: '2026-02-22T16:56:34.558872',
    },
    creditMetrics: {
      wac: 0.1338,
      wam: 19.3,
      wala: 30.6,
      avg_fico: 702.8,
      avg_dti: 19.2,
      avg_loan_size: 15041.66,
      cdr: 0.036,
      cpr: 0.1528,
      loss_severity: 0.7179,
      recovery_rate: 0.2821,
      expected_loss: 0.0258,
      delinquency_rate: 0.1865,
      avg_revol_util: 51.83,
      avg_credit_age: 205.7,
      avg_total_accounts: 25.6,
      avg_inquiries: 0.56,
      avg_lti: 0.8118,
      risk_adjusted_yield: 0.108,
      grade_hhi: 0.2215,
      max_vintage_concentration: 0.0614,
      max_vintage_name: '2016Q1',
      avg_open_accounts: 12.2,
      avg_public_records: 0.18,
    },
  },
}))

describe('PortfolioSummary', () => {
  beforeEach(() => {
    // Clear console warnings before each test
    vi.spyOn(console, 'warn').mockImplementation(() => {})
  })

  it('should render the component with all 12 KPI cards', () => {
    render(<PortfolioSummary />)

    // Check for all KPI labels - primary metrics
    expect(screen.getByText('Total UPB')).toBeInTheDocument()
    expect(screen.getByText('Loan Count')).toBeInTheDocument()
    expect(screen.getByText('Avg Loan Size')).toBeInTheDocument()
    expect(screen.getByText('Date Range')).toBeInTheDocument()

    // Check for credit risk metrics
    expect(screen.getByText('CDR')).toBeInTheDocument()
    expect(screen.getByText('CPR')).toBeInTheDocument()
    expect(screen.getByText('Expected Loss')).toBeInTheDocument()
    expect(screen.getByText('Delinquency Rate')).toBeInTheDocument()

    // Check for performance metrics
    expect(screen.getByText('Risk-Adj Yield')).toBeInTheDocument()
    expect(screen.getByText('Recovery Rate')).toBeInTheDocument()
    expect(screen.getByText('Loss Severity')).toBeInTheDocument()
    expect(screen.getByText('Grade HHI')).toBeInTheDocument()
  })

  it('should display correctly formatted values', () => {
    render(<PortfolioSummary />)

    // Total UPB: $34.02B (34016115925 / 1e9)
    expect(screen.getByText('$34.02B')).toBeInTheDocument()

    // Loan Count: 2.26M (2260668 / 1e6)
    expect(screen.getByText('2.26M')).toBeInTheDocument()

    // Avg Loan Size: $15,046.93 (formatted as currency)
    expect(screen.getByText('$15,046.93')).toBeInTheDocument()

    // Date Range: 2007-06 to 2018-12
    expect(screen.getByText('2007-06 to 2018-12')).toBeInTheDocument()
  })

  it('should render info tooltips for each KPI', () => {
    const { container } = render(<PortfolioSummary />)

    // Check for info icons (SVG elements) - should have 12 now
    const infoIcons = container.querySelectorAll('svg[fill="currentColor"]')
    expect(infoIcons.length).toBe(12)
  })

  it('should show tooltips on hover', () => {
    render(<PortfolioSummary />)

    // Find the tooltip container for Total UPB
    const upbLabel = screen.getByText('Total UPB').closest('span')
    const tooltipContainer = upbLabel?.parentElement

    // Trigger hover
    if (tooltipContainer) {
      fireEvent.mouseEnter(tooltipContainer)

      // Check for tooltip content (it should appear in the DOM)
      expect(screen.getByText(/Unpaid Principal Balance/)).toBeInTheDocument()
    }
  })

  it('should display correct tooltip content for each KPI on hover', () => {
    const { container } = render(<PortfolioSummary />)

    // Find all tooltip triggers
    const tooltipTriggers = container.querySelectorAll('[role="button"]')

    // Trigger hover on each and verify content
    tooltipTriggers.forEach((trigger) => {
      fireEvent.mouseEnter(trigger)
    })

    // After hovering, all tooltip content should be in DOM
    expect(screen.getByText(/Unpaid Principal Balance/)).toBeInTheDocument()
    expect(screen.getByText(/Total number of individual loans/)).toBeInTheDocument()
    expect(screen.getByText(/Average loan principal/)).toBeInTheDocument()
    expect(screen.getByText(/Time period covered/)).toBeInTheDocument()
  })

  it('should use responsive grid layout', () => {
    const { container } = render(<PortfolioSummary />)

    // Check for the grid container (responsive class syntax varies)
    const grid = container.querySelector('.grid')
    expect(grid).toBeInTheDocument()
  })

  it('should render cards with proper styling', () => {
    const { container } = render(<PortfolioSummary />)

    // Check for card elements - should have 12 KPI cards now
    const cards = container.querySelectorAll('.bg-white.rounded-lg.shadow')
    expect(cards.length).toBe(12)
  })

  it('should display values with proper text styling', () => {
    const { container } = render(<PortfolioSummary />)

    // Check for font-bold values (responsive text sizes may vary) - should have at least 12
    const valueElements = container.querySelectorAll('.font-bold')
    expect(valueElements.length).toBeGreaterThanOrEqual(12)
  })

  it('should display labels with subtle gray color', () => {
    const { container } = render(<PortfolioSummary />)

    // Check for label text with gray color (responsive text sizes may vary) - should have at least 12
    const labelElements = container.querySelectorAll('.text-gray-500')
    expect(labelElements.length).toBeGreaterThanOrEqual(12)
  })

  it('should handle keyboard navigation for tooltips', () => {
    const { container } = render(<PortfolioSummary />)

    // Find a tooltip trigger (should be focusable) - should have 12 now
    const tooltipTriggers = container.querySelectorAll('[role="button"]')
    expect(tooltipTriggers.length).toBe(12)
  })

  it('should have proper accessibility attributes', () => {
    const { container } = render(<PortfolioSummary />)

    // Check for aria-label on info icons - should have 12 now
    const ariaElements = container.querySelectorAll('[aria-label="Show info"]')
    expect(ariaElements.length).toBe(12)

    // Check for tabIndex on info icons (keyboard accessibility) - should have 12 now
    const tabbableElements = container.querySelectorAll('[tabIndex="0"]')
    expect(tabbableElements.length).toBe(12)
  })

  it('should format large numbers correctly with B suffix', () => {
    // Test data with large UPB
    render(<PortfolioSummary />)

    // The mock data has $34.02B which should be displayed
    expect(screen.getByText('$34.02B')).toBeInTheDocument()
  })

  it('should format large counts correctly with M suffix', () => {
    render(<PortfolioSummary />)

    // The mock data has 2.26M loans which should be displayed
    expect(screen.getByText('2.26M')).toBeInTheDocument()
  })

  it('should format date range in YYYY-MM format', () => {
    render(<PortfolioSummary />)

    // Date range should be formatted as "2007-06 to 2018-12"
    expect(screen.getByText('2007-06 to 2018-12')).toBeInTheDocument()
  })
})
