import { useState, useEffect } from 'react';
import { InfoTooltip } from './InfoTooltip';
import { trackInteractionEvent, createPerformanceTimer } from '@/lib/performance';

export interface SliderTextInputProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
  step: number;
  prefix?: string;
  suffix?: string;
  format?: (value: number) => string;
  info?: string;
  error?: string;
  warning?: string;
}

export function SliderTextInput({
  label,
  value,
  onChange,
  min,
  max,
  step,
  prefix = '',
  suffix = '',
  format,
  info,
  error,
  warning
}: SliderTextInputProps) {
  const [inputValue, setInputValue] = useState(
    format ? format(value) : `${prefix}${value}${suffix}`
  );
  const [isInvalid, setIsInvalid] = useState(false);

  // Update input value when external value changes
  useEffect(() => {
    setInputValue(format ? format(value) : `${prefix}${value}${suffix}`);
  }, [value, format, prefix, suffix]);

  const handleSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const timer = createPerformanceTimer('user_interaction');
    const newValue = Number(e.target.value);
    onChange(newValue);
    setInputValue(format ? format(newValue) : `${prefix}${newValue}${suffix}`);
    setIsInvalid(false);
    timer.end({ interaction_type: 'slider_change', component: 'SliderTextInput', label });
    trackInteractionEvent('slider_change', { component: 'SliderTextInput', label, value: newValue });
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInputValue(e.target.value);
  };

  const handleInputBlur = () => {
    const timer = createPerformanceTimer('user_interaction');
    const parsed = parseFloat(inputValue);
    if (!isNaN(parsed)) {
      const clamped = Math.max(min, Math.min(max, parsed));

      // Set invalid flag if value was out of range
      if (parsed < min || parsed > max) {
        setIsInvalid(true);
      } else {
        setIsInvalid(false);
      }

      onChange(clamped);
      setInputValue(format ? format(clamped) : `${prefix}${clamped}${suffix}`);
      timer.end({ interaction_type: 'text_input_blur', component: 'SliderTextInput', label });
      trackInteractionEvent('text_input_blur', { component: 'SliderTextInput', label, value: clamped });
    } else {
      // Invalid input - show error and reset to current value
      setIsInvalid(true);
      setInputValue(format ? format(value) : `${prefix}${value}${suffix}`);
      timer.end({ interaction_type: 'text_input_blur_invalid', component: 'SliderTextInput', label });
    }
  };

  // Determine border color based on validation state
  const inputBorderClass = error
    ? 'border-red-500 focus:ring-red-500 focus:border-red-500'
    : warning
    ? 'border-yellow-500 focus:ring-yellow-500 focus:border-yellow-500'
    : isInvalid
    ? 'border-red-300 focus:ring-red-500 focus:border-red-500'
    : 'border-gray-300 focus:ring-blue-500 focus:border-blue-500';

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <label className="text-sm font-medium text-gray-700">{label}</label>
        {info && <InfoTooltip content={info} />}
      </div>
      <div className="flex items-center gap-3">
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={handleSliderChange}
          className="flex-1 h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
          aria-label={label}
        />
        <input
          type="text"
          value={inputValue}
          onChange={handleInputChange}
          onBlur={handleInputBlur}
          className={`w-20 px-2 py-1 text-sm border rounded focus:ring-2 text-right ${inputBorderClass}`}
          aria-invalid={!!error || isInvalid}
          aria-describedby={error || warning || isInvalid ? `${label}-error` : undefined}
        />
      </div>

      {/* Error message */}
      {error && (
        <p id={`${label}-error`} className="text-xs text-red-600 flex items-center gap-1">
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
          {error}
        </p>
      )}

      {/* Warning message */}
      {!error && warning && (
        <p id={`${label}-error`} className="text-xs text-yellow-700 flex items-center gap-1">
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
          {warning}
        </p>
      )}

      {/* Invalid input feedback */}
      {!error && !warning && isInvalid && (
        <p id={`${label}-error`} className="text-xs text-red-600">
          Please enter a valid number between {min} and {max}
        </p>
      )}
    </div>
  );
}
