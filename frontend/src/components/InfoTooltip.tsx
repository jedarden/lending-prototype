import React, { useState, useRef, useEffect } from 'react'
import './InfoTooltip.css'

export type TooltipPosition = 'top' | 'bottom' | 'left' | 'right'

export interface InfoTooltipProps {
  /** The content to display in the tooltip */
  content: React.ReactNode
  /** Position of the tooltip relative to the icon */
  position?: TooltipPosition
  /** Additional CSS class for the wrapper */
  className?: string
  /** Delay in milliseconds before showing the tooltip on hover */
  showDelay?: number
  /** Delay in milliseconds before hiding the tooltip */
  hideDelay?: number
}

/**
 * InfoTooltip component - displays contextual help information on hover/focus
 *
 * Features:
 * - Info icon (ⓘ) with tooltip on hover
 * - Support for top/bottom/left/right positioning
 * - Keyboard accessible (focusable with Tab)
 * - Smooth show/hide animation with CSS transitions
 */
export const InfoTooltip: React.FC<InfoTooltipProps> = ({
  content,
  position = 'top',
  className = '',
  showDelay = 200,
  hideDelay = 100
}) => {
  const [isVisible, setIsVisible] = useState(false)
  const timeoutRef = useRef<number | null>(null)

  const clearPendingTimeout = () => {
    if (timeoutRef.current !== null) {
      clearTimeout(timeoutRef.current)
      timeoutRef.current = null
    }
  }

  const showTooltip = () => {
    clearPendingTimeout()
    const id = window.setTimeout(() => setIsVisible(true), showDelay)
    timeoutRef.current = id
  }

  const hideTooltip = () => {
    clearPendingTimeout()
    const id = window.setTimeout(() => setIsVisible(false), hideDelay)
    timeoutRef.current = id
  }

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => clearPendingTimeout()
  }, [])

  return (
    <span className={`info-tooltip-wrapper ${className}`}>
      <span
        className="info-icon"
        onMouseEnter={showTooltip}
        onMouseLeave={hideTooltip}
        onFocus={showTooltip}
        onBlur={hideTooltip}
        tabIndex={0}
        role="button"
        aria-label="Show information"
        aria-describedby={isVisible ? 'tooltip-content' : undefined}
      >
        ⓘ
      </span>
      {isVisible && (
        <div className={`tooltip tooltip-${position}`} role="tooltip" id="tooltip-content">
          {content}
        </div>
      )}
    </span>
  )
}

export default InfoTooltip
