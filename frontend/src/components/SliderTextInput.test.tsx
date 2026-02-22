/**
 * Tests for SliderTextInput component
 */

import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { SliderTextInput } from './SliderTextInput'

describe('SliderTextInput', () => {
  it('should render slider and text input', () => {
    const onChange = vi.fn()
    render(<SliderTextInput value={50} onChange={onChange} min={0} max={100} />)

    const slider = screen.getByRole('slider', { name: 'Value slider' })
    const input = screen.getByRole('textbox', { name: 'Value input' })

    expect(slider).toBeInTheDocument()
    expect(input).toBeInTheDocument()
    expect(input).toHaveValue('50')
  })

  it('should sync slider changes to text input', () => {
    const onChange = vi.fn()
    render(<SliderTextInput value={50} onChange={onChange} min={0} max={100} />)

    const slider = screen.getByRole('slider')
    const input = screen.getByRole('textbox')

    fireEvent.change(slider, { target: { value: '75' } })

    expect(onChange).toHaveBeenCalledWith(75)
    expect(input).toHaveValue('75')
  })

  it('should sync text input changes to slider', () => {
    const onChange = vi.fn()
    render(<SliderTextInput value={50} onChange={onChange} min={0} max={100} />)

    const slider = screen.getByRole('slider')
    const input = screen.getByRole('textbox')

    fireEvent.change(input, { target: { value: '25' } })

    expect(onChange).toHaveBeenCalledWith(25)
  })

  it('should clamp values to min/max range', () => {
    const onChange = vi.fn()
    render(<SliderTextInput value={50} onChange={onChange} min={0} max={100} />)

    const input = screen.getByRole('textbox')

    // Test value above max
    fireEvent.change(input, { target: { value: '150' } })
    expect(onChange).toHaveBeenCalledWith(100)

    // Test value below min
    fireEvent.change(input, { target: { value: '-10' } })
    expect(onChange).toHaveBeenCalledWith(0)
  })

  it('should handle invalid text input on blur', () => {
    const onChange = vi.fn()
    render(<SliderTextInput value={50} onChange={onChange} min={0} max={100} />)

    const input = screen.getByRole('textbox')

    // Type invalid value
    fireEvent.change(input, { target: { value: 'abc' } })
    expect(input).toHaveValue('abc')

    // Blur should reset to current value
    fireEvent.blur(input)
    expect(input).toHaveValue('50')
  })

  it('should display unit when provided', () => {
    const onChange = vi.fn()
    render(
      <SliderTextInput value={50} onChange={onChange} min={0} max={100} unit="%" />
    )

    const unit = screen.getByText('%')
    expect(unit).toBeInTheDocument()
  })

  it('should apply multiplier correctly (0.05 -> 5%)', () => {
    const onChange = vi.fn()
    render(
      <SliderTextInput
        value={0.05}
        onChange={onChange}
        min={0}
        max={0.1}
        unit="%"
        displayMultiplier={100}
      />
    )

    const input = screen.getByRole('textbox')
    expect(input).toHaveValue('5')

    const unit = screen.getByText('%')
    expect(unit).toBeInTheDocument()
  })

  it('should handle multiplier with text input', () => {
    const onChange = vi.fn()
    render(
      <SliderTextInput
        value={0.05}
        onChange={onChange}
        min={0}
        max={0.1}
        unit="%"
        displayMultiplier={100}
      />
    )

    const input = screen.getByRole('textbox')

    // Type "8" which should convert to 0.08
    fireEvent.change(input, { target: { value: '8' } })

    expect(onChange).toHaveBeenCalledWith(0.08)
  })

  it('should support keyboard navigation with arrow keys', () => {
    const onChange = vi.fn()
    render(
      <SliderTextInput value={50} onChange={onChange} min={0} max={100} step={5} />
    )

    const input = screen.getByRole('textbox')

    // Arrow up should increment
    fireEvent.keyDown(input, { key: 'ArrowUp' })
    expect(onChange).toHaveBeenCalledWith(55)

    // Arrow down should decrement
    fireEvent.keyDown(input, { key: 'ArrowDown' })
    expect(onChange).toHaveBeenCalledWith(45)
  })

  it('should commit value on Enter key', () => {
    const onChange = vi.fn()
    render(<SliderTextInput value={50} onChange={onChange} min={0} max={100} />)

    const input = screen.getByRole('textbox')

    fireEvent.change(input, { target: { value: '75' } })
    fireEvent.keyDown(input, { key: 'Enter' })

    expect(input).toHaveValue('75')
  })

  it('should clamp arrow key navigation to min/max', () => {
    const onChange = vi.fn()
    render(
      <SliderTextInput value={5} onChange={onChange} min={0} max={10} step={5} />
    )

    const input = screen.getByRole('textbox')

    // Try to go above max
    fireEvent.keyDown(input, { key: 'ArrowUp' })
    expect(onChange).toHaveBeenCalledWith(10)

    // Try to go below min
    onChange.mockClear()
    fireEvent.keyDown(input, { key: 'ArrowDown' })
    fireEvent.keyDown(input, { key: 'ArrowDown' })
    expect(onChange).toHaveBeenCalledWith(0)
  })

  it('should sync text when value changes externally', () => {
    const onChange = vi.fn()
    const { rerender } = render(
      <SliderTextInput value={50} onChange={onChange} min={0} max={100} />
    )

    const input = screen.getByRole('textbox')
    expect(input).toHaveValue('50')

    // Simulate external value change
    rerender(<SliderTextInput value={75} onChange={onChange} min={0} max={100} />)

    expect(input).toHaveValue('75')
  })

  it('should not update text while focused during external value change', () => {
    const onChange = vi.fn()
    const { rerender } = render(
      <SliderTextInput value={50} onChange={onChange} min={0} max={100} />
    )

    const input = screen.getByRole('textbox')

    // Focus the input
    fireEvent.focus(input)

    // Type something
    fireEvent.change(input, { target: { value: '25' } })

    // Simulate external value change while focused
    rerender(<SliderTextInput value={75} onChange={onChange} min={0} max={100} />)

    // Text should not update while focused
    expect(input).toHaveValue('25')
  })

  it('should be disabled when disabled prop is true', () => {
    const onChange = vi.fn()
    render(
      <SliderTextInput value={50} onChange={onChange} min={0} max={100} disabled />
    )

    const slider = screen.getByRole('slider')
    const input = screen.getByRole('textbox')

    expect(slider).toBeDisabled()
    expect(input).toBeDisabled()
  })

  it('should handle custom step size', () => {
    const onChange = vi.fn()
    render(
      <SliderTextInput value={50} onChange={onChange} min={0} max={100} step={10} />
    )

    const slider = screen.getByRole('slider')
    expect(slider).toHaveAttribute('step', '10')
  })

  it('should handle decimal values', () => {
    const onChange = vi.fn()
    render(
      <SliderTextInput value={0.05} onChange={onChange} min={0} max={0.1} step={0.01} />
    )

    const slider = screen.getByRole('slider')
    expect(slider).toHaveAttribute('value', '0.05')
  })

  it('should use custom id and label for accessibility', () => {
    const onChange = vi.fn()
    render(
      <SliderTextInput
        value={50}
        onChange={onChange}
        min={0}
        max={100}
        id="test-slider"
        label="Test slider for input value"
      />
    )

    const slider = screen.getByRole('slider', { name: 'Test slider for input value' })
    const input = screen.getByRole('textbox', { name: 'Test slider for input value' })

    expect(slider).toHaveAttribute('id', 'test-slider')
    expect(input).toHaveAttribute('id', 'test-slider-text')
  })
})
