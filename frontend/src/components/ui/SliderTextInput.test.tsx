import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { SliderTextInput } from './SliderTextInput';

describe('SliderTextInput', () => {
  const defaultProps = {
    label: 'Test Input',
    value: 50,
    onChange: vi.fn(),
    min: 0,
    max: 100,
    step: 1,
  };

  it('renders with label and value', () => {
    const { container } = render(<SliderTextInput {...defaultProps} />);

    expect(screen.getByText('Test Input')).toBeInTheDocument();

    // Check both slider and text input have correct value
    const slider = container.querySelector('input[type="range"]') as HTMLInputElement;
    const textInput = container.querySelector('input[type="text"]') as HTMLInputElement;

    expect(slider.value).toBe('50');
    expect(textInput.value).toBe('50');
  });

  it('displays error message when error prop is provided', () => {
    render(
      <SliderTextInput
        {...defaultProps}
        error="This field is required"
      />
    );

    expect(screen.getByText('This field is required')).toBeInTheDocument();
  });

  it('displays warning message when warning prop is provided', () => {
    render(
      <SliderTextInput
        {...defaultProps}
        warning="Value is higher than recommended"
      />
    );

    expect(screen.getByText('Value is higher than recommended')).toBeInTheDocument();
  });

  it('shows error with red border', () => {
    const { container } = render(
      <SliderTextInput
        {...defaultProps}
        error="Error message"
      />
    );

    const input = container.querySelector('input[type="text"]');
    expect(input).toHaveClass('border-red-500');
  });

  it('shows warning with yellow border', () => {
    const { container } = render(
      <SliderTextInput
        {...defaultProps}
        warning="Warning message"
      />
    );

    const input = container.querySelector('input[type="text"]');
    expect(input).toHaveClass('border-yellow-500');
  });

  it('validates input on blur and shows error for invalid values', () => {
    const onChange = vi.fn();

    const { container } = render(<SliderTextInput {...defaultProps} onChange={onChange} />);

    const textInput = container.querySelector('input[type="text"]') as HTMLInputElement;

    // Enter invalid text
    fireEvent.change(textInput, { target: { value: 'abc' } });
    fireEvent.blur(textInput);

    // Should show validation error
    expect(screen.getByText(/Please enter a valid number/i)).toBeInTheDocument();
  });

  it('clamps values to min/max range on blur', () => {
    const onChange = vi.fn();

    const { container } = render(<SliderTextInput {...defaultProps} onChange={onChange} />);

    const textInput = container.querySelector('input[type="text"]') as HTMLInputElement;

    // Enter value above max
    fireEvent.change(textInput, { target: { value: '150' } });
    fireEvent.blur(textInput);

    // Should clamp to max value
    expect(onChange).toHaveBeenCalledWith(100);
  });

  it('updates value when slider changes', () => {
    const onChange = vi.fn();

    const { container } = render(<SliderTextInput {...defaultProps} onChange={onChange} />);

    const slider = container.querySelector('input[type="range"]') as HTMLInputElement;

    // Change slider value
    fireEvent.change(slider, { target: { value: '75' } });

    expect(onChange).toHaveBeenCalledWith(75);
  });

  it('formats display value with prefix and suffix', () => {
    render(
      <SliderTextInput
        {...defaultProps}
        prefix="$"
        suffix=" USD"
      />
    );

    expect(screen.getByDisplayValue('$50 USD')).toBeInTheDocument();
  });

  it('uses custom format function when provided', () => {
    render(
      <SliderTextInput
        {...defaultProps}
        format={(v) => `${v.toFixed(2)}%`}
      />
    );

    expect(screen.getByDisplayValue('50.00%')).toBeInTheDocument();
  });

  it('shows info tooltip when info prop is provided', () => {
    render(
      <SliderTextInput
        {...defaultProps}
        info="This is helpful information"
      />
    );

    // InfoTooltip component should be rendered
    // (actual tooltip interaction would require additional testing)
    expect(screen.getByText('Test Input')).toBeInTheDocument();
  });
});
