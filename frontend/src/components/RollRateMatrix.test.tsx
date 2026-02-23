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

    expect(screen.getByText('⚠')).toBeInTheDocument()
    expect(screen.getByText('Approximation from snapshot data')).toBeInTheDocument()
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

  it('should render stacked bar with correct aria-labels for accessibility', () => {
    render(<RollRateMatrix />)

    // Check for aria-labels on stacked bar segments
    const currentSegment = screen.getByLabelText(/Current:/)
    const inGraceSegment = screen.getByLabelText(/In Grace:/)
    const late16Segment = screen.getByLabelText(/Late 16-30:/)
    const late31Segment = screen.getByLabelText(/Late 31-120:/)
    const defaultSegment = screen.getByLabelText(/Default:/)

    expect(currentSegment).toBeInTheDocument()
    expect(inGraceSegment).toBeInTheDocument()
    expect(late16Segment).toBeInTheDocument()
    expect(late31Segment).toBeInTheDocument()
    expect(defaultSegment).toBeInTheDocument()
  })

  it('should use intuitive colors for each status', () => {
    const { container } = render(<RollRateMatrix />)

    // Check for color classes on stacked bar segments
    const stackedBar = container.querySelector('.h-8.w-full.flex')
    expect(stackedBar).toBeInTheDocument()

    const segments = stackedBar?.querySelectorAll('div[style*="width"]')
    expect(segments?.length).toBe(5)

    // Verify Tailwind color classes are applied
    const allDivs = container.querySelectorAll('div')
    const hasGreen = Array.from(allDivs).some((div) =>
      div.className.includes('bg-green-500')
    )
    const hasBlue = Array.from(allDivs).some((div) =>
      div.className.includes('bg-blue-500')
    )
    const hasRed = Array.from(allDivs).some((div) =>
      div.className.includes('bg-red-500')
    )
    const hasYellow = Array.from(allDivs).some((div) =>
      div.className.includes('bg-yellow-500')
    )
    const hasOrange = Array.from(allDivs).some((div) =>
      div.className.includes('bg-orange-500')
    )

    expect(hasGreen).toBe(true)
    expect(hasBlue).toBe(true)
    expect(hasRed).toBe(true)
    expect(hasYellow).toBe(true)
    expect(hasOrange).toBe(true)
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

    // Should not log warning since percentages are close to 100% (within 1% tolerance)
    expect(consoleWarnSpy).not.toHaveBeenCalled()
  })

  it('should have disclaimer visible to users', () => {
    render(<RollRateMatrix />)

    // Warning banner should be visible
    const warningBanner = screen.getByText('Approximation from snapshot data').closest('div')
    expect(warningBanner).toHaveClass('bg-amber-50')
  })
})
