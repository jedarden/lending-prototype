import { useReducer, useState, useEffect } from 'react';
import type { Scenario } from '../../lib/types';
import { getScenarioTemplates } from '../../lib/data/scenarios';

// ============================================================================
// localStorage Utilities
// ============================================================================

const STORAGE_KEY = 'lending-scenarios';

interface StoredData {
  customScenarios: Scenario[];
  selectedIds: string[];
}

function loadFromStorage(): StoredData {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) {
      // Default: all template scenarios selected
      const templates = getScenarioTemplates();
      return {
        customScenarios: [],
        selectedIds: templates.map(s => s.id),
      };
    }
    const data = JSON.parse(stored);
    return {
      customScenarios: data.customScenarios || [],
      selectedIds: data.selectedIds || [],
    };
  } catch (error) {
    console.error('Failed to load scenarios from localStorage:', error);
    const templates = getScenarioTemplates();
    return {
      customScenarios: [],
      selectedIds: templates.map(s => s.id),
    };
  }
}

function saveToStorage(customScenarios: Scenario[], selectedIds: string[]): void {
  try {
    const data: StoredData = { customScenarios, selectedIds };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (error) {
    console.error('Failed to save scenarios to localStorage:', error);
  }
}

// ============================================================================
// State Management with useReducer
// ============================================================================

interface ScenarioState {
  custom: Scenario[];
  editing: string | null;
  selected: Set<string>;
}

type ScenarioAction =
  | { type: 'ADD_SCENARIO'; payload: Scenario }
  | { type: 'UPDATE_SCENARIO'; payload: Scenario }
  | { type: 'DELETE_SCENARIO'; payload: string }
  | { type: 'START_EDIT'; payload: string }
  | { type: 'CANCEL_EDIT' }
  | { type: 'TOGGLE_SELECTION'; payload: string }
  | { type: 'LOAD_STORED_DATA'; payload: StoredData }
  | { type: 'IMPORT_SCENARIOS'; payload: Scenario[] };

const initialState: ScenarioState = {
  custom: [],
  editing: null,
  selected: new Set<string>(),
};

function scenarioReducer(state: ScenarioState, action: ScenarioAction): ScenarioState {
  switch (action.type) {
    case 'ADD_SCENARIO':
      return {
        ...state,
        custom: [...state.custom, action.payload],
        selected: new Set([...state.selected, action.payload.id]),
      };
    case 'UPDATE_SCENARIO':
      return {
        ...state,
        custom: state.custom.map(s =>
          s.id === action.payload.id ? action.payload : s
        ),
        editing: null,
      };
    case 'DELETE_SCENARIO': {
      const newSelected = new Set(state.selected);
      newSelected.delete(action.payload);
      return {
        ...state,
        custom: state.custom.filter(s => s.id !== action.payload),
        selected: newSelected,
      };
    }
    case 'START_EDIT':
      return {
        ...state,
        editing: action.payload,
      };
    case 'CANCEL_EDIT':
      return {
        ...state,
        editing: null,
      };
    case 'TOGGLE_SELECTION': {
      const newSelected = new Set(state.selected);
      if (newSelected.has(action.payload)) {
        // Only allow unselect if more than one is selected
        if (newSelected.size > 1) {
          newSelected.delete(action.payload);
        }
      } else {
        newSelected.add(action.payload);
      }
      return {
        ...state,
        selected: newSelected,
      };
    }
    case 'LOAD_STORED_DATA':
      return {
        ...state,
        custom: action.payload.customScenarios,
        selected: new Set(action.payload.selectedIds),
      };
    case 'IMPORT_SCENARIOS':
      return {
        ...state,
        custom: action.payload,
        selected: new Set([...state.selected, ...action.payload.map(s => s.id)]),
      };
    default:
      return state;
  }
}

// ============================================================================
// Form Data and Validation
// ============================================================================

interface ScenarioFormData {
  name: string;
  cdr: string;
  cpr: string;
  lossSeverity: string;
  recoveryLag: string;
  color: string;
}

interface ValidationErrors {
  name?: string;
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

  // CDR validation (0-100%)
  const cdr = parseFloat(data.cdr);
  if (isNaN(cdr) || cdr < 0 || cdr > 100) {
    errors.cdr = 'CDR must be between 0 and 100%';
  }

  // CPR validation (0-100%)
  const cpr = parseFloat(data.cpr);
  if (isNaN(cpr) || cpr < 0 || cpr > 100) {
    errors.cpr = 'CPR must be between 0 and 100%';
  }

  // Loss severity validation (0-100%)
  const lossSeverity = parseFloat(data.lossSeverity);
  if (isNaN(lossSeverity) || lossSeverity < 0 || lossSeverity > 100) {
    errors.lossSeverity = 'Loss severity must be between 0 and 100%';
  }

  // Recovery lag validation (0-24 months)
  const recoveryLag = parseInt(data.recoveryLag);
  if (isNaN(recoveryLag) || recoveryLag < 0 || recoveryLag > 24) {
    errors.recoveryLag = 'Recovery lag must be between 0 and 24 months';
  }

  return errors;
}

// ============================================================================
// Scenario Form Component
// ============================================================================

interface ScenarioFormProps {
  initialData?: Scenario;
  onSubmit: (scenario: Scenario) => void;
  onCancel: () => void;
  submitLabel: string;
}

function ScenarioForm({ initialData, onSubmit, onCancel, submitLabel }: ScenarioFormProps) {
  const [formData, setFormData] = useState<ScenarioFormData>({
    name: initialData?.name || '',
    cdr: initialData?.cdr.toString() || '10',
    cpr: initialData?.cpr.toString() || '12',
    lossSeverity: initialData?.lossSeverity.toString() || '40',
    recoveryLag: initialData?.recoveryLag.toString() || '6',
    color: initialData?.color || '#3b82f6',
  });

  const [errors, setErrors] = useState<ValidationErrors>({});

  const handleChange = (field: keyof ScenarioFormData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    // Clear error for this field when user starts typing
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

    const scenario: Scenario = {
      id: initialData?.id || `custom-${Date.now()}`,
      name: formData.name.trim(),
      description: 'Custom scenario',
      cdr: parseFloat(formData.cdr),
      cpr: parseFloat(formData.cpr),
      lossSeverity: parseFloat(formData.lossSeverity),
      recoveryLag: parseInt(formData.recoveryLag),
      color: formData.color,
      price: 1.0,
      irr: 0,
    };

    onSubmit(scenario);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Name */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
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

      {/* CDR */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          CDR (%) *
        </label>
        <input
          type="number"
          step="0.1"
          value={formData.cdr}
          onChange={(e) => handleChange('cdr', e.target.value)}
          className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
            errors.cdr ? 'border-red-500' : 'border-gray-300'
          }`}
          placeholder="0-100"
        />
        {errors.cdr && (
          <p className="mt-1 text-sm text-red-600">{errors.cdr}</p>
        )}
      </div>

      {/* CPR */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          CPR (%) *
        </label>
        <input
          type="number"
          step="0.1"
          value={formData.cpr}
          onChange={(e) => handleChange('cpr', e.target.value)}
          className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
            errors.cpr ? 'border-red-500' : 'border-gray-300'
          }`}
          placeholder="0-100"
        />
        {errors.cpr && (
          <p className="mt-1 text-sm text-red-600">{errors.cpr}</p>
        )}
      </div>

      {/* Loss Severity */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Loss Severity (%) *
        </label>
        <input
          type="number"
          step="1"
          value={formData.lossSeverity}
          onChange={(e) => handleChange('lossSeverity', e.target.value)}
          className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
            errors.lossSeverity ? 'border-red-500' : 'border-gray-300'
          }`}
          placeholder="0-100"
        />
        {errors.lossSeverity && (
          <p className="mt-1 text-sm text-red-600">{errors.lossSeverity}</p>
        )}
      </div>

      {/* Recovery Lag */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Recovery Lag (months) *
        </label>
        <input
          type="number"
          step="1"
          value={formData.recoveryLag}
          onChange={(e) => handleChange('recoveryLag', e.target.value)}
          className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
            errors.recoveryLag ? 'border-red-500' : 'border-gray-300'
          }`}
          placeholder="0-24"
        />
        {errors.recoveryLag && (
          <p className="mt-1 text-sm text-red-600">{errors.recoveryLag}</p>
        )}
      </div>

      {/* Color */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Color
        </label>
        <div className="flex items-center gap-2">
          <input
            type="color"
            value={formData.color}
            onChange={(e) => handleChange('color', e.target.value)}
            className="h-10 w-20 border border-gray-300 rounded cursor-pointer"
          />
          <span className="text-sm text-gray-600">{formData.color}</span>
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-2 pt-4">
        <button
          type="submit"
          className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
        >
          {submitLabel}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors font-medium"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

// ============================================================================
// Delete Confirmation Modal
// ============================================================================

interface DeleteConfirmationProps {
  scenarioName: string;
  onConfirm: () => void;
  onCancel: () => void;
}

function DeleteConfirmation({ scenarioName, onConfirm, onCancel }: DeleteConfirmationProps) {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-md w-full p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-2">
          Delete Scenario
        </h3>
        <p className="text-gray-600 mb-6">
          Are you sure you want to delete "{scenarioName}"? This action cannot be undone.
        </p>
        <div className="flex gap-3">
          <button
            onClick={onConfirm}
            className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium"
          >
            Delete
          </button>
          <button
            onClick={onCancel}
            className="flex-1 px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors font-medium"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// Edit Modal
// ============================================================================

interface EditModalProps {
  scenario: Scenario;
  onSave: (scenario: Scenario) => void;
  onCancel: () => void;
}

function EditModal({ scenario, onSave, onCancel }: EditModalProps) {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-lg w-full p-6 max-h-[90vh] overflow-y-auto">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          Edit Scenario
        </h3>
        <ScenarioForm
          initialData={scenario}
          onSubmit={onSave}
          onCancel={onCancel}
          submitLabel="Save Changes"
        />
      </div>
    </div>
  );
}

// ============================================================================
// Main ScenarioManager Component
// ============================================================================

export function ScenarioManager() {
  const [state, dispatch] = useReducer(scenarioReducer, initialState);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);

  // Load from localStorage on mount
  useEffect(() => {
    const stored = loadFromStorage();
    dispatch({ type: 'LOAD_STORED_DATA', payload: stored });
  }, []);

  // Save to localStorage whenever custom scenarios or selected set changes
  useEffect(() => {
    saveToStorage(state.custom, Array.from(state.selected));
  }, [state.custom, state.selected]);

  const handleCreate = (scenario: Scenario) => {
    dispatch({ type: 'ADD_SCENARIO', payload: scenario });
    setShowCreateForm(false);
  };

  const handleEdit = (scenario: Scenario) => {
    dispatch({ type: 'UPDATE_SCENARIO', payload: scenario });
  };

  const handleDelete = (id: string) => {
    dispatch({ type: 'DELETE_SCENARIO', payload: id });
    setDeleteConfirmId(null);
  };

  const handleToggleSelection = (id: string) => {
    dispatch({ type: 'TOGGLE_SELECTION', payload: id });
  };

  const handleExport = () => {
    const data = {
      customScenarios: state.custom,
      selectedIds: Array.from(state.selected),
      exportedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lending-scenarios-${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleImport = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const content = e.target?.result as string;
        const data = JSON.parse(content);

        // Validate the imported data
        if (!Array.isArray(data.customScenarios)) {
          throw new Error('Invalid format: customScenarios must be an array');
        }

        // Validate each scenario has required fields
        for (const scenario of data.customScenarios) {
          if (!scenario.id || !scenario.name || typeof scenario.cdr !== 'number') {
            throw new Error('Invalid scenario format');
          }
        }

        dispatch({ type: 'IMPORT_SCENARIOS', payload: data.customScenarios });
        setImportError(null);
      } catch (error) {
        setImportError(error instanceof Error ? error.message : 'Failed to import scenarios');
      }
    };
    reader.readAsText(file);
    // Reset input so same file can be imported again
    event.target.value = '';
  };

  const templates = getScenarioTemplates();
  const editingScenario = state.custom.find(s => s.id === state.editing);
  const deleteScenario = state.custom.find(s => s.id === deleteConfirmId);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-gray-900">Scenario Management</h2>
          <p className="text-sm text-gray-600">Select scenarios for analysis and create custom scenarios</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleExport}
            className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors font-medium flex items-center gap-2"
            title="Export scenarios to JSON"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            Export
          </button>
          <label className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors font-medium flex items-center gap-2 cursor-pointer">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
            </svg>
            Import
            <input
              type="file"
              accept=".json"
              onChange={handleImport}
              className="hidden"
            />
          </label>
          {!showCreateForm && (
            <button
              onClick={() => setShowCreateForm(true)}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium flex items-center gap-2"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              New Scenario
            </button>
          )}
        </div>
      </div>

      {/* Import Error */}
      {importError && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-start gap-3">
          <svg className="w-5 h-5 text-red-600 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <div>
            <h3 className="font-semibold text-red-900">Import Failed</h3>
            <p className="text-sm text-red-700 mt-1">{importError}</p>
          </div>
          <button
            onClick={() => setImportError(null)}
            className="ml-auto text-red-600 hover:text-red-800"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      )}

      {/* Template Scenarios */}
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <div className="mb-4">
          <h3 className="text-lg font-semibold text-gray-900">Template Scenarios</h3>
          <p className="text-sm text-gray-600">Select scenarios to include in analysis (at least one required)</p>
        </div>
        <div className="space-y-3">
          {templates.map((scenario) => (
            <label
              key={scenario.id}
              className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 cursor-pointer border border-transparent hover:border-gray-200 transition-colors"
            >
              <input
                type="checkbox"
                checked={state.selected.has(scenario.id)}
                onChange={() => handleToggleSelection(scenario.id)}
                className="w-5 h-5 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
              />
              <div
                className="w-6 h-6 rounded border border-gray-300 flex-shrink-0"
                style={{ backgroundColor: scenario.color }}
              />
              <div className="flex-1">
                <div className="font-medium text-gray-900">{scenario.name}</div>
                <div className="text-sm text-gray-600">{scenario.description}</div>
              </div>
              <div className="text-sm text-gray-600 flex items-center gap-4">
                <span>CDR: {scenario.cdr.toFixed(1)}%</span>
                <span>CPR: {scenario.cpr.toFixed(1)}%</span>
              </div>
            </label>
          ))}
        </div>
      </div>

      {/* Create Form */}
      {showCreateForm && (
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Create New Scenario
          </h3>
          <ScenarioForm
            onSubmit={handleCreate}
            onCancel={() => setShowCreateForm(false)}
            submitLabel="Create Scenario"
          />
        </div>
      )}

      {/* Custom Scenario List */}
      <div className="bg-white rounded-lg border border-gray-200">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900">Custom Scenarios</h3>
          <p className="text-sm text-gray-600">User-created scenarios</p>
        </div>
        {state.custom.length === 0 ? (
          <div className="p-12 text-center">
            <div className="text-gray-400 mb-2">
              <svg className="w-12 h-12 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <p className="text-gray-600 font-medium">No custom scenarios yet</p>
            <p className="text-sm text-gray-500 mt-1">Click "New Scenario" to create your first custom scenario</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-600 w-12">
                    <input
                      type="checkbox"
                      className="w-5 h-5 text-blue-600 rounded opacity-0 pointer-events-none"
                      aria-hidden="true"
                    />
                  </th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">Name</th>
                  <th className="px-4 py-3 text-center text-sm font-medium text-gray-600">CDR</th>
                  <th className="px-4 py-3 text-center text-sm font-medium text-gray-600">CPR</th>
                  <th className="px-4 py-3 text-center text-sm font-medium text-gray-600">Loss Severity</th>
                  <th className="px-4 py-3 text-center text-sm font-medium text-gray-600">Recovery Lag</th>
                  <th className="px-4 py-3 text-center text-sm font-medium text-gray-600">Color</th>
                  <th className="px-4 py-3 text-right text-sm font-medium text-gray-600">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {state.custom.map((scenario) => (
                  <tr key={scenario.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        checked={state.selected.has(scenario.id)}
                        onChange={() => handleToggleSelection(scenario.id)}
                        className="w-5 h-5 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-gray-900">{scenario.name}</div>
                    </td>
                    <td className="px-4 py-3 text-center text-gray-700">{scenario.cdr.toFixed(1)}%</td>
                    <td className="px-4 py-3 text-center text-gray-700">{scenario.cpr.toFixed(1)}%</td>
                    <td className="px-4 py-3 text-center text-gray-700">{scenario.lossSeverity.toFixed(0)}%</td>
                    <td className="px-4 py-3 text-center text-gray-700">{scenario.recoveryLag} mo</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-2">
                        <div
                          className="w-6 h-6 rounded border border-gray-300"
                          style={{ backgroundColor: scenario.color }}
                          title={scenario.color}
                        />
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => dispatch({ type: 'START_EDIT', payload: scenario.id })}
                          className="p-2 text-blue-600 hover:bg-blue-50 rounded transition-colors"
                          title="Edit scenario"
                        >
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                          </svg>
                        </button>
                        <button
                          onClick={() => setDeleteConfirmId(scenario.id)}
                          className="p-2 text-red-600 hover:bg-red-50 rounded transition-colors"
                          title="Delete scenario"
                        >
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Edit Modal */}
      {editingScenario && (
        <EditModal
          scenario={editingScenario}
          onSave={handleEdit}
          onCancel={() => dispatch({ type: 'CANCEL_EDIT' })}
        />
      )}

      {/* Delete Confirmation */}
      {deleteScenario && (
        <DeleteConfirmation
          scenarioName={deleteScenario.name}
          onConfirm={() => handleDelete(deleteScenario.id)}
          onCancel={() => setDeleteConfirmId(null)}
        />
      )}
    </div>
  );
}
