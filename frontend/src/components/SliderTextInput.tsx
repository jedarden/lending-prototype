import React, { useState, useEffect, ChangeEvent } from 'react'
import './SliderTextInput.css'

export interface SliderTextInputProps {
  /** Current numeric value */
  value: number
  /** Callback when value changes */
  onChange: (value: number) => void
  /** Minimum allowed value */
  min: number
  /** Maximum allowed value */
  max: number
  /** Step size for slider increments */
  step?: number
  /** Unit to display after the value (e.g., '%', 'mo') */
  unit?: string
  /** Multiplier to convert stored value to display value (e.g., 0.05 -> 5%) */
  displayMultiplier?: number
  /** Additional CSS class for the wrapper */
  className?: string
  /** Disabled state */
  disabled?: boolean
  /** ID for the input element (for accessibility) */
  id?: string
  /** Label for the input (for accessibility) */
  label?: string
}

/**
 * Format value for display with optional multiplier and unit
 */
const formatDisplayValue = (
  value: number,
  displayMultiplier: number = 1
): string => {
  const multiplied = value * displayMultiplier
  // Avoid floating point precision issues
  return Number.isInteger(multiplied) ? String(multiplied) : multiplied.toFixed(2).replace(/\.?0+$/, '')
}

/**
 * Parse display value back to stored value with optional multiplier
 */
const parseDisplayValue = (
  text: string,
  displayMultiplier: number = 1
): number | null => {
  const trimmed = text.trim()
  if (trimmed === '') return null

  const num = parseFloat(trimmed)
  if (isNaN(num)) return null

  return num / displayMultiplier
}

/**
 * Clamp value between min and max
 */
const clampValue = (value: number, min: number, max: number): number => {
  return Math.min(Math.max(value, min), max)
}

/**
 * SliderTextInput component - bidirectionally synchronized slider + text input
 *
 * Features:
 * - Range slider for quick adjustment
 * - Text input for precise values
 * - Values stay in sync (slider changes update text, text changes update slider)
 * - Input validation and clamping to min/max
 * - Support unit display (%, mo)
 * - Multiplier support (0.05 displays as 5%)
 * - useEffect to sync text when value changes externally
 */
export const SliderTextInput: React.FC<SliderTextInputProps> = ({
  value,
  onChange,
  min,
  max,
  step = 1,
  unit = '',
  displayMultiplier = 1,
  className = '',
  disabled = false,
  id,
  label
}) => {
  // Internal state for text input to allow typing without immediate clamping
  const [textValue, setTextValue] = useState<string>(() => formatDisplayValue(value, displayMultiplier))
  const [hasFocus, setHasFocus] = useState(false)

  // Sync text value when external value changes (only when not focused)
  useEffect(() => {
    if (!hasFocus) {
      setTextValue(formatDisplayValue(value, displayMultiplier))
    }
  }, [value, displayMultiplier, hasFocus])

  // Handle slider change
  const handleSliderChange = (e: ChangeEvent<HTMLInputElement>) => {
    const newValue = parseFloat(e.target.value)
    if (!isNaN(newValue)) {
      onChange(newValue)
      setTextValue(formatDisplayValue(newValue, displayMultiplier))
    }
  }

  // Handle text input change
  const handleTextChange = (e: ChangeEvent<HTMLInputElement>) => {
    const newText = e.target.value
    setTextValue(newText)

    // Try to parse and validate immediately
    const parsedValue = parseDisplayValue(newText, displayMultiplier)
    if (parsedValue !== null && !isNaN(parsedValue)) {
      // Clamp to valid range and notify parent
      const clampedValue = clampValue(parsedValue, min, max)
      onChange(clampedValue)
    }
    // If parsing fails, keep the invalid text in state but don't notify parent
    // This allows user to finish typing (e.g., "5" -> "50")
  }

  // Handle text input blur - validate and clamp
  const handleTextBlur = () => {
    setHasFocus(false)

    const parsedValue = parseDisplayValue(textValue, displayMultiplier)
    let finalValue: number

    if (parsedValue === null || isNaN(parsedValue)) {
      // Invalid input - reset to current value
      finalValue = value
    } else {
      // Valid input - clamp to range
      finalValue = clampValue(parsedValue, min, max)
    }

    // Update parent and display
    onChange(finalValue)
    setTextValue(formatDisplayValue(finalValue, displayMultiplier))
  }

  // Handle text input focus
  const handleTextFocus = () => {
    setHasFocus(true)
  }

  // Handle Enter key to commit value
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.currentTarget.blur()
    }
  }

  // Increment/decrement with arrow keys
  const handleKeyDownNavigation = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowUp') {
      e.preventDefault()
      const newValue = clampValue(value + step, min, max)
      onChange(newValue)
      setTextValue(formatDisplayValue(newValue, displayMultiplier))
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      const newValue = clampValue(value - step, min, max)
      onChange(newValue)
      setTextValue(formatDisplayValue(newValue, displayMultiplier))
    }
  }

  // Combined keyboard handler
  const handleKeyDownCombined = (e: React.KeyboardEvent<HTMLInputElement>) => {
    handleKeyDown(e)
    handleKeyDownNavigation(e)
  }

  return (
    <div className={`slider-text-input ${className}`}>
      <input
        id={id}
        type="range"
        className="slider-text-input__slider"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={handleSliderChange}
        disabled={disabled}
        aria-label={label || 'Value slider'}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
      />
      <div className="slider-text-input__input-wrapper">
        <input
          id={id ? `${id}-text` : undefined}
          type="text"
          className="slider-text-input__text"
          value={textValue}
          onChange={handleTextChange}
          onFocus={handleTextFocus}
          onBlur={handleTextBlur}
          onKeyDown={handleKeyDownCombined}
          disabled={disabled}
          aria-label={label || 'Value input'}
          inputMode="decimal"
        />
        {unit && (
          <span className="slider-text-input__unit" aria-hidden="true">
            {unit}
          </span>
        )}
      </div>
    </div>
  )
}

export default SliderTextInput
