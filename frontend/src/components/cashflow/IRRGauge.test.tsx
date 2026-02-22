/**
 * Tests for IRRGauge component
 *
 * Verifies:
 * - Gauge renders correctly
 * - Colors match thresholds
 * - Target marker visible
 * - IRR value displayed in center
 * - Status text displayed
 */

import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { IRRGauge } from './IRRGauge'

describe('IRRGauge', () => {
  describe('Rendering', () => {
    it('should render the gauge component', () => {
      const { container } = render(<IRRGauge irr={0.10} target={0.10} />)

      // Check for SVG element
      const svg = container.querySelector('svg')
      expect(svg).toBeInTheDocument()
    })

    it('should render the background arc', () => {
      const { container } = render(<IRRGauge irr={0.10} target={0.10} />)

      // Background arc should have gray color
      const paths = container.querySelectorAll('path')
      expect(paths.length).toBeGreaterThanOrEqual(2) // Background + progress arc
    })

    it('should render with custom className', () => {
      const { container } = render(
        <IRRGauge irr={0.10} target={0.10} className="custom-class" />
      )

      const card = container.querySelector('.custom-class')
      expect(card).toBeInTheDocument()
    })
  })

  describe('IRR Value Display', () => {
    it('should display positive IRR with plus sign', () => {
      render(<IRRGauge irr={0.12} target={0.10} />)

      // formatIRR adds plus sign for positive values
      expect(screen.getByText('+12.0%')).toBeInTheDocument()
    })

    it('should display negative IRR without plus sign', () => {
      render(<IRRGauge irr={-0.05} target={0.10} />)

      // formatIRR shows negative without plus
      expect(screen.getByText('-5.0%')).toBeInTheDocument()
    })

    it('should display zero IRR correctly', () => {
      render(<IRRGauge irr={0} target={0.10} />)

      expect(screen.getByText('+0.0%')).toBeInTheDocument()
    })

    it('should display IRR value in large bold text', () => {
      const { container } = render(<IRRGauge irr={0.15} target={0.10} />)

      // Find the text element with fontSize="28" and fontWeight="bold"
      const irrText = container.querySelector('text[font-size="28"][font-weight="bold"]')
      expect(irrText).toBeInTheDocument()
    })
  })

  describe('Color Thresholds', () => {
    it('should use green color when IRR >= target', () => {
      const { container } = render(<IRRGauge irr={0.12} target={0.10} />)

      // Progress arc should have green color (#22c55e)
      const progressArc = container.querySelectorAll('path')[1]
      expect(progressArc).toHaveAttribute('stroke', '#22c55e')
    })

    it('should use yellow color when IRR is near target (within 2%)', () => {
      const { container } = render(<IRRGauge irr={0.09} target={0.10} />)

      // Progress arc should have yellow color (#eab308)
      const progressArc = container.querySelectorAll('path')[1]
      expect(progressArc).toHaveAttribute('stroke', '#eab308')
    })

    it('should use red color when IRR is below target-2%', () => {
      const { container } = render(<IRRGauge irr={0.05} target={0.10} />)

      // Progress arc should have red color (#ef4444)
      const progressArc = container.querySelectorAll('path')[1]
      expect(progressArc).toHaveAttribute('stroke', '#ef4444')
    })

    it('should use red color for negative IRR', () => {
      const { container } = render(<IRRGauge irr={-0.05} target={0.10} />)

      // Progress arc should have red color (#ef4444)
      const progressArc = container.querySelectorAll('path')[1]
      expect(progressArc).toHaveAttribute('stroke', '#ef4444')
    })

    it('should handle edge case: IRR exactly at threshold', () => {
      const { container } = render(<IRRGauge irr={0.08} target={0.10} />)

      // IRR at target-2% should be yellow (>= threshold)
      const progressArc = container.querySelectorAll('path')[1]
      expect(progressArc).toHaveAttribute('stroke', '#eab308')
    })

    it('should handle edge case: IRR just below threshold', () => {
      const { container } = render(<IRRGauge irr={0.079} target={0.10} />)

      // IRR just below target-2% should be red
      const progressArc = container.querySelectorAll('path')[1]
      expect(progressArc).toHaveAttribute('stroke', '#ef4444')
    })
  })

  describe('Target Marker', () => {
    it('should render the target marker line', () => {
      const { container } = render(<IRRGauge irr={0.10} target={0.10} />)

      // Target marker is a line element
      const targetMarker = container.querySelector('line')
      expect(targetMarker).toBeInTheDocument()
    })

    it('should display "Target" label below marker', () => {
      render(<IRRGauge irr={0.10} target={0.10} />)

      expect(screen.getByText('Target')).toBeInTheDocument()
    })

    it('should position target marker based on target value', () => {
      const { container, rerender } = render(<IRRGauge irr={0.10} target={0.10} />)

      const targetMarker1 = container.querySelector('line')
      const coords1 = {
        x1: targetMarker1?.getAttribute('x1'),
        y1: targetMarker1?.getAttribute('y1'),
      }

      // Change target and verify marker moves
      rerender(<IRRGauge irr={0.10} target={0.15} />)

      const targetMarker2 = container.querySelector('line')
      const coords2 = {
        x1: targetMarker2?.getAttribute('x1'),
        y1: targetMarker2?.getAttribute('y1'),
      }

      // Marker position should change when target changes
      expect(coords1.x1).not.toBe(coords2.x1)
    })
  })

  describe('Status Text', () => {
    it('should display "Excellent" when IRR >= target * 1.2', () => {
      render(<IRRGauge irr={0.12} target={0.10} />)

      expect(screen.getByText('Excellent')).toBeInTheDocument()
    })

    it('should display "Above Target" when IRR >= target', () => {
      render(<IRRGauge irr={0.10} target={0.10} />)

      expect(screen.getByText('Above Target')).toBeInTheDocument()
    })

    it('should display "Near Target" when IRR >= target * 0.8', () => {
      render(<IRRGauge irr={0.085} target={0.10} />)

      expect(screen.getByText('Near Target')).toBeInTheDocument()
    })

    it('should display "Below Target" when IRR >= 0 but below 0.8*target', () => {
      render(<IRRGauge irr={0.05} target={0.10} />)

      expect(screen.getByText('Below Target')).toBeInTheDocument()
    })

    it('should display "Negative Return" when IRR < 0', () => {
      render(<IRRGauge irr={-0.05} target={0.10} />)

      expect(screen.getByText('Negative Return')).toBeInTheDocument()
    })

    it('should have correct color class for status text', () => {
      const { container, rerender } = render(<IRRGauge irr={0.12} target={0.10} />)

      // Green status
      let statusText = container.querySelector('.text-green-600')
      expect(statusText).toBeInTheDocument()

      // Red status
      rerender(<IRRGauge irr={0.05} target={0.10} />)
      statusText = container.querySelector('.text-red-600')
      expect(statusText).toBeInTheDocument()

      // Yellow status
      rerender(<IRRGauge irr={0.09} target={0.10} />)
      statusText = container.querySelector('.text-yellow-600')
      expect(statusText).toBeInTheDocument()
    })
  })

  describe('Arc Range', () => {
    it('should display min value label (-10%)', () => {
      render(<IRRGauge irr={0.10} target={0.10} />)

      expect(screen.getByText('-10%')).toBeInTheDocument()
    })

    it('should display max value label (+30%)', () => {
      render(<IRRGauge irr={0.10} target={0.10} />)

      expect(screen.getByText('+30%')).toBeInTheDocument()
    })

    it('should clamp IRR below minimum to arc start', () => {
      const { container } = render(<IRRGauge irr={-0.20} target={0.10} />)

      // Should not throw and should still render
      const svg = container.querySelector('svg')
      expect(svg).toBeInTheDocument()
    })

    it('should clamp IRR above maximum to arc end', () => {
      const { container } = render(<IRRGauge irr={0.50} target={0.10} />)

      // Should not throw and should still render
      const svg = container.querySelector('svg')
      expect(svg).toBeInTheDocument()
    })
  })

  describe('Default Props', () => {
    it('should use default target of 10% when not specified', () => {
      render(<IRRGauge irr={0.10} />)

      // With default target 0.10 and IRR 0.10, should show "Above Target"
      expect(screen.getByText('Above Target')).toBeInTheDocument()
    })

    it('should apply no extra className by default', () => {
      const { container } = render(<IRRGauge irr={0.10} target={0.10} />)

      // Should have card class
      const card = container.querySelector('.card')
      expect(card).toBeInTheDocument()
    })
  })
})
