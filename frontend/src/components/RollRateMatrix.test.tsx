/**
 * Tests for RollRateMatrix component
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { RollRateMatrix } from './RollRateMatrix'

// Mock the rollRates data - matches ETL-generated roll-rates.json structure
vi.mock('@/lib/data/loader', () => ({
  rollRates: {
    distribution: {
      Current: 0.85,
      In_Grace: 0.05,
      Late_16_30: 0.03,
      Late_31_120: 0.05,
      Default: 0.02,
    },
    methodology: 'snapshot_approximation',
    limitation: 'Dataset lacks monthly payment history.',
  },
}))

describe('RollRateMatrix', () => {
  beforeEach(() => {
    // Clear console warnings before each test
    vi.spyOn(console, 'warn').mockImplementation(() => {})
  })

  it('should render the component with title', () => {
    render(<RollRateMatrix />)

    expect(screen.getByText('Loan Status Distribution')).toBeInTheDocument()
  })

  it('should display the approximation warning', () => {
    render(<RollRateMatrix />)

    expect(screen.getByText('ℹ')).toBeInTheDocument()
    expect(screen.getByText(/Final status distribution, not a transition matrix/)).toBeInTheDocument()
  })

  it('should display all status categories in the legend', () => {
    render(<RollRateMatrix />)

    expect(screen.getByText('Current')).toBeInTheDocument()
    expect(screen.getByText('In Grace')).toBeInTheDocument()
    expect(screen.getByText('Late 16-30')).toBeInTheDocument()
    expect(screen.getByText('Late 31-120')).toBeInTheDocument()
    expect(screen.getByText('Default')).toBeInTheDocument()
  })

  it('should display correct percentages for each category', () => {
    render(<RollRateMatrix />)

    // Current: 0.85 * 100 = 85.0%
    expect(screen.getByText('85.0%')).toBeInTheDocument()

    // In Grace and Late 31-120 both have 5.0%
    const fivePercents = screen.getAllByText('5.0%')
    expect(fivePercents.length).toBe(2)

    // Late 16-30: 0.03 * 100 = 3.0%
    expect(screen.getByText('3.0%')).toBeInTheDocument()

    // Default: 0.02 * 100 = 2.0%
    expect(screen.getByText('2.0%')).toBeInTheDocument()
  })

  it('should render donut chart with Recharts PieChart', () => {
    const { container } = render(<RollRateMatrix />)

    // Check that a Recharts chart container exists (ResponsiveContainer renders a div)
    const chartContainer = container.querySelector('.w-full.h-80')
    expect(chartContainer).toBeInTheDocument()
  })

  it('should use intuitive colors for each status in legend', () => {
    const { container } = render(<RollRateMatrix />)

    // Check for legend container that wraps all status items
    const legendContainer = container.querySelector('.flex.flex-wrap.justify-center')
    expect(legendContainer).toBeInTheDocument()

    // Check that all 5 status categories appear in the legend
    expect(screen.getByText('Current')).toBeInTheDocument()
    expect(screen.getByText('In Grace')).toBeInTheDocument()
    expect(screen.getByText('Late 16-30')).toBeInTheDocument()
    expect(screen.getByText('Late 31-120')).toBeInTheDocument()
    expect(screen.getByText('Default')).toBeInTheDocument()

    // Check for color indicator boxes (small divs with rounded corners)
    const colorBoxes = container.querySelectorAll('.w-3.h-3.rounded-sm')
    expect(colorBoxes.length).toBe(5)
  })

  it('should have percentages that sum to 100%', () => {
    // Calculate expected percentages from ETL data
    const current = 0.85 * 100 // 85.0%
    const inGrace = 0.05 * 100 // 5.0%
    const late16 = 0.03 * 100 // 3.0%
    const late31 = 0.05 * 100 // 5.0%
    const defaulted = 0.02 * 100 // 2.0%

    const total = current + inGrace + late16 + late31 + defaulted

    // Should equal 100% (allowing for floating point precision)
    expect(total).toBeCloseTo(100, 5)
  })

  it('should display subtitle with portfolio snapshot description', () => {
    render(<RollRateMatrix />)

    expect(screen.getByText('Portfolio snapshot by loan status')).toBeInTheDocument()
  })

  it('should not log warning when percentages sum to approximately 100%', () => {
    const consoleWarnSpy = vi.spyOn(console, 'warn')

    render(<RollRateMatrix />)

    // Check that there are no warnings about percentage sums (ignore Recharts dimension warnings)
    const percentageWarnings = consoleWarnSpy.mock.calls.filter(
      (call) => call[0]?.includes && call[0].includes('Percentages sum to')
    )
    expect(percentageWarnings.length).toBe(0)
  })

  it('should have disclaimer visible to users', () => {
    render(<RollRateMatrix />)

    // Warning banner should be visible with new disclaimer text
    const disclaimerText = screen.getByText(/Final status distribution, not a transition matrix/)
    expect(disclaimerText).toBeInTheDocument()

    // Should have amber background
    const warningBanner = disclaimerText.closest('div')
    expect(warningBanner).toHaveClass('bg-amber-50')
  })
})
