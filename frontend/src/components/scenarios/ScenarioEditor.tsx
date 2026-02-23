// ============================================================================
// ScenarioEditor Modal
// Unified modal for creating and editing custom scenarios
// ============================================================================

import { useState, useMemo } from 'react';
import type { Scenario } from '../../lib/types';
import { SliderTextInput } from '../ui/SliderTextInput';
import { findMostDistinctColor } from '../../lib/utils/colorDistance';

// ============================================================================
// Preset Colors
// ============================================================================

const PRESET_COLORS = [
  { name: 'Blue', value: '#3b82f6' },      // blue-500
  { name: 'Green', value: '#10b981' },     // emerald-500
  { name: 'Amber', value: '#f59e0b' },     // amber-500
  { name: 'Red', value: '#ef4444' },       // red-500
  { name: 'Purple', value: '#a855f7' },    // purple-500
  { name: 'Pink', value: '#ec4899' },      // pink-500
];

// ============================================================================
// Form Data and Validation
// ============================================================================

interface ScenarioFormData {
  name: string;
  description: string;
  cdr: number;
  cpr: number;
  lossSeverity: number;
  recoveryLag: number;
  color: string;
}

interface ValidationErrors {
  name?: string;
  description?: string;
  cdr?: string;
  cpr?: string;
  lossSeverity?: string;
  recoveryLag?: string;
}

function validateScenarioForm(data: ScenarioFormData): ValidationErrors {
  const errors: ValidationErrors = {};

  // Name is required
  if (!data.name.trim()) {
    errors.name = 'Name is required';
  }

  // Description is required
  if (!data.description.trim()) {
    errors.description = 'Description is required';
  }

  // CDR validation (0-100%)
  if (isNaN(data.cdr) || data.cdr < 0 || data.cdr > 100) {
    errors.cdr = 'CDR must be between 0 and 100%';
  }

  // CPR validation (0-100%)
  if (isNaN(data.cpr) || data.cpr < 0 || data.cpr > 100) {
    errors.cpr = 'CPR must be between 0 and 100%';
  }

  // Loss severity validation (0-100%)
  if (isNaN(data.lossSeverity) || data.lossSeverity < 0 || data.lossSeverity > 100) {
    errors.lossSeverity = 'Loss severity must be between 0 and 100%';
  }

  // Recovery lag validation (0-24 months)
  if (isNaN(data.recoveryLag) || data.recoveryLag < 0 || data.recoveryLag > 24) {
    errors.recoveryLag = 'Recovery lag must be between 0 and 24 months';
  }

  return errors;
}

// ============================================================================
// ScenarioEditor Component
// ============================================================================

export interface ScenarioEditorProps {
  scenario?: Scenario; // If provided, edit mode; otherwise create mode
  existingScenarios?: Scenario[]; // All existing scenarios (for color selection)
  onSave: (scenario: Scenario) => void;
  onCancel: () => void;
  onDelete?: () => void; // Only available in edit mode
}

export function ScenarioEditor({ scenario, existingScenarios = [], onSave, onCancel, onDelete }: ScenarioEditorProps) {
  const isEditMode = !!scenario;

  // Calculate the most distinct color for new scenarios
  const recommendedColor = useMemo(() => {
    // If editing, use existing color
    if (scenario?.color) {
      return scenario.color;
    }

    // Get colors from existing scenarios
    const existingColors = existingScenarios.map(s => s.color);
    const availableColors = PRESET_COLORS.map(c => c.value);

    // Find the most distinct color
    return findMostDistinctColor(availableColors, existingColors);
  }, [scenario, existingScenarios]);

  const [formData, setFormData] = useState<ScenarioFormData>({
    name: scenario?.name || '',
    description: scenario?.description || '',
    cdr: scenario?.cdr || 10,
    cpr: scenario?.cpr || 12,
    // Convert decimal to percentage for display (0.40 -> 40)
    lossSeverity: scenario?.lossSeverity ? scenario.lossSeverity * 100 : 40,
    recoveryLag: scenario?.recoveryLag || 6,
    color: recommendedColor,
  });

  const [errors, setErrors] = useState<ValidationErrors>({});

  const handleChange = (field: keyof ScenarioFormData, value: string | number) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    // Clear error for this field when user makes changes
    if (errors[field as keyof ValidationErrors]) {
      setErrors(prev => ({ ...prev, [field]: undefined }));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const validationErrors = validateScenarioForm(formData);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    const updatedScenario: Scenario = {
      id: scenario?.id || `custom-${Date.now()}`,
      name: formData.name.trim(),
      description: formData.description.trim(),
      cdr: formData.cdr,
      cpr: formData.cpr,
      // Convert percentage to decimal for storage (40 -> 0.40)
      lossSeverity: formData.lossSeverity / 100,
      recoveryLag: formData.recoveryLag,
      color: formData.color,
      price: scenario?.price || 1.0,
      irr: scenario?.irr || 0,
    };

    onSave(updatedScenario);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900">
            {isEditMode ? 'Edit Scenario' : 'Create New Scenario'}
          </h3>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Name */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Scenario Name *
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => handleChange('name', e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                errors.name ? 'border-red-500' : 'border-gray-300'
              }`}
              placeholder="Enter scenario name"
            />
            {errors.name && (
              <p className="mt-1 text-sm text-red-600">{errors.name}</p>
            )}
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Description *
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => handleChange('description', e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-vertical ${
                errors.description ? 'border-red-500' : 'border-gray-300'
              }`}
              placeholder="Describe this scenario"
              rows={3}
            />
            {errors.description && (
              <p className="mt-1 text-sm text-red-600">{errors.description}</p>
            )}
          </div>

          {/* CDR */}
          <div>
            <SliderTextInput
              label="CDR (Constant Default Rate)"
              value={formData.cdr}
              onChange={(val) => handleChange('cdr', val)}
              min={0}
              max={100}
              step={0.1}
              format={(v) => `${v.toFixed(1)}%`}
              info="Annual default rate as a percentage"
            />
            {errors.cdr && (
              <p className="mt-1 text-sm text-red-600">{errors.cdr}</p>
            )}
          </div>

          {/* CPR */}
          <div>
            <SliderTextInput
              label="CPR (Constant Prepayment Rate)"
              value={formData.cpr}
              onChange={(val) => handleChange('cpr', val)}
              min={0}
              max={100}
              step={0.1}
              format={(v) => `${v.toFixed(1)}%`}
              info="Annual prepayment rate as a percentage"
            />
            {errors.cpr && (
              <p className="mt-1 text-sm text-red-600">{errors.cpr}</p>
            )}
          </div>

          {/* Loss Severity */}
          <div>
            <SliderTextInput
              label="Loss Severity"
              value={formData.lossSeverity}
              onChange={(val) => handleChange('lossSeverity', val)}
              min={0}
              max={100}
              step={1}
              format={(v) => `${v.toFixed(0)}%`}
              info="Percentage of principal lost on default"
            />
            {errors.lossSeverity && (
              <p className="mt-1 text-sm text-red-600">{errors.lossSeverity}</p>
            )}
          </div>

          {/* Recovery Lag */}
          <div>
            <SliderTextInput
              label="Recovery Lag"
              value={formData.recoveryLag}
              onChange={(val) => handleChange('recoveryLag', val)}
              min={0}
              max={24}
              step={1}
              format={(v) => `${Math.round(v)} months`}
              info="Months until recovery on defaulted loans"
            />
            {errors.recoveryLag && (
              <p className="mt-1 text-sm text-red-600">{errors.recoveryLag}</p>
            )}
          </div>

          {/* Color Picker */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Color
            </label>
            <div className="space-y-3">
              {/* Preset Colors */}
              <div className="grid grid-cols-6 gap-3">
                {PRESET_COLORS.map((color) => (
                  <button
                    key={color.value}
                    type="button"
                    onClick={() => handleChange('color', color.value)}
                    className={`h-12 rounded-lg border-2 transition-all ${
                      formData.color === color.value
                        ? 'border-gray-900 ring-2 ring-gray-900 ring-offset-2'
                        : 'border-gray-300 hover:border-gray-400'
                    }`}
                    style={{ backgroundColor: color.value }}
                    title={color.name}
                    aria-label={`Select ${color.name} color`}
                  />
                ))}
              </div>

              {/* Custom Color Picker */}
              <div className="flex items-center gap-3 pt-2 border-t border-gray-200">
                <label htmlFor="custom-color" className="text-sm text-gray-600 flex-shrink-0">
                  Custom Color:
                </label>
                <div className="flex items-center gap-2 flex-1">
                  <input
                    id="custom-color"
                    type="color"
                    value={formData.color}
                    onChange={(e) => handleChange('color', e.target.value)}
                    className="w-16 h-10 rounded border border-gray-300 cursor-pointer"
                    aria-label="Select custom color"
                  />
                  <input
                    type="text"
                    value={formData.color.toUpperCase()}
                    onChange={(e) => {
                      const value = e.target.value;
                      // Only update if it's a valid hex color
                      if (/^#[0-9A-Fa-f]{0,6}$/.test(value)) {
                        handleChange('color', value);
                      }
                    }}
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 font-mono text-sm"
                    placeholder="#000000"
                    maxLength={7}
                    aria-label="Color hex code"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3 pt-4 border-t border-gray-200">
            <button
              type="submit"
              className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
            >
              {isEditMode ? 'Save Changes' : 'Create Scenario'}
            </button>
            <button
              type="button"
              onClick={onCancel}
              className="flex-1 px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors font-medium"
            >
              Cancel
            </button>
            {isEditMode && onDelete && (
              <button
                type="button"
                onClick={onDelete}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium"
              >
                Delete
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
