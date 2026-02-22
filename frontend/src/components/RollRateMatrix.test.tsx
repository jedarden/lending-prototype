/**
 * Tests for RollRateMatrix component
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { RollRateMatrix } from './RollRateMatrix'

// Mock the rollRates data
vi.mock('@/lib/data/loader', () => ({
  rollRates: {
    distribution: {
      current: 0.388,
      paid_off: 0.476,
      charged_off: 0.119,
      '30dpd': 0.008,
      '60dpd': 0.006,
      '90dpd': 0.003,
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

    expect(screen.getByText('Fully Paid')).toBeInTheDocument()
    expect(screen.getByText('Current')).toBeInTheDocument()
    expect(screen.getByText('Late')).toBeInTheDocument()
    expect(screen.getByText('Charged Off')).toBeInTheDocument()
  })

  it('should display correct percentages for each category', () => {
    render(<RollRateMatrix />)

    // Fully Paid: 0.476 * 100 = 47.6%
    expect(screen.getByText('47.6%')).toBeInTheDocument()

    // Current: 0.388 * 100 = 38.8%
    expect(screen.getByText('38.8%')).toBeInTheDocument()

    // Charged Off: 0.119 * 100 = 11.9%
    expect(screen.getByText('11.9%')).toBeInTheDocument()

    // Late: (0.008 + 0.006 + 0.003) * 100 = 1.7%
    expect(screen.getByText('1.7%')).toBeInTheDocument()
  })

  it('should aggregate late statuses (30dpd, 60dpd, 90dpd) into single "Late" category', () => {
    render(<RollRateMatrix />)

    // Late total = 0.008 + 0.006 + 0.003 = 0.017 = 1.7%
    const lateElements = screen.getAllByText('1.7%')
    expect(lateElements.length).toBeGreaterThan(0)

    // Should NOT display individual DPD categories in legend
    expect(screen.queryByText('30 DPD')).not.toBeInTheDocument()
    expect(screen.queryByText('60 DPD')).not.toBeInTheDocument()
    expect(screen.queryByText('90+ DPD')).not.toBeInTheDocument()
  })

  it('should render stacked bar with correct aria-labels for accessibility', () => {
    render(<RollRateMatrix />)

    // Check for aria-labels on stacked bar segments
    const fullyPaidSegment = screen.getByLabelText(/Fully Paid:/)
    const currentSegment = screen.getByLabelText(/Current:/)
    const lateSegment = screen.getByLabelText(/Late:/)
    const chargedOffSegment = screen.getByLabelText(/Charged Off:/)

    expect(fullyPaidSegment).toBeInTheDocument()
    expect(currentSegment).toBeInTheDocument()
    expect(lateSegment).toBeInTheDocument()
    expect(chargedOffSegment).toBeInTheDocument()
  })

  it('should use intuitive colors for each status', () => {
    const { container } = render(<RollRateMatrix />)

    // Check for color classes on stacked bar segments
    const stackedBar = container.querySelector('.h-8.w-full.flex')
    expect(stackedBar).toBeInTheDocument()

    const segments = stackedBar?.querySelectorAll('div[style*="width"]')
    expect(segments?.length).toBe(4)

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

    expect(hasGreen).toBe(true)
    expect(hasBlue).toBe(true)
    expect(hasRed).toBe(true)
    expect(hasYellow).toBe(true)
  })

  it('should have percentages that sum to 100%', () => {
    // Calculate expected percentages
    const paidOff = 0.476 * 100 // 47.6%
    const current = 0.388 * 100 // 38.8%
    const chargedOff = 0.119 * 100 // 11.9%
    const late = (0.008 + 0.006 + 0.003) * 100 // 1.7%

    const total = paidOff + current + chargedOff + late

    // Should equal 100% exactly (within floating point precision)
    expect(total).toBeCloseTo(100, 1)
  })

  it('should display subtitle with portfolio snapshot description', () => {
    render(<RollRateMatrix />)

    expect(screen.getByText('Portfolio snapshot by loan status')).toBeInTheDocument()
  })

  it('should not log warning when percentages sum to 100%', () => {
    const consoleWarnSpy = vi.spyOn(console, 'warn')

    render(<RollRateMatrix />)

    // Should not log warning since percentages sum to 100%
    expect(consoleWarnSpy).not.toHaveBeenCalled()
  })
})
