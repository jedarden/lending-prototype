import { useReducer, useState, useEffect } from 'react';
import type { Scenario } from '../../lib/types';
import { getScenarioTemplates } from '../../lib/data/scenarios';
import { ScenarioEditor } from './ScenarioEditor';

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

// Note: ScenarioForm component removed - replaced by ScenarioEditor modal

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
            className="flex-1 px-4 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium min-h-[44px]"
          >
            Delete
          </button>
          <button
            onClick={onCancel}
            className="flex-1 px-4 py-3 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors font-medium min-h-[44px]"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

// Note: EditModal component removed - replaced by ScenarioEditor modal

// ============================================================================
// Main ScenarioManager Component
// ============================================================================

export function ScenarioManager() {
  const [state, dispatch] = useReducer(scenarioReducer, initialState);
  const [showCreateModal, setShowCreateModal] = useState(false);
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
    setShowCreateModal(false);
  };

  const handleEdit = (scenario: Scenario) => {
    dispatch({ type: 'UPDATE_SCENARIO', payload: scenario });
  };

  const handleDelete = (id: string) => {
    dispatch({ type: 'DELETE_SCENARIO', payload: id });
    dispatch({ type: 'CANCEL_EDIT' });
    setDeleteConfirmId(null);
  };

  const handleToggleSelection = (id: string) => {
    dispatch({ type: 'TOGGLE_SELECTION', payload: id });
  };

  const handleEditTemplate = (template: Scenario) => {
    // Create a custom copy of the template scenario
    const customCopy: Scenario = {
      ...template,
      id: `custom-${Date.now()}`,
      name: `${template.name} (Custom)`,
    };
    dispatch({ type: 'ADD_SCENARIO', payload: customCopy });
    dispatch({ type: 'START_EDIT', payload: customCopy.id });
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

        // Validate and normalize each scenario
        const normalizedScenarios = data.customScenarios.map((scenario: Record<string, unknown>) => {
          if (!scenario.id || !scenario.name || typeof scenario.cdr !== 'number') {
            throw new Error('Invalid scenario format');
          }

          // Normalize lossSeverity if stored as percentage (> 1) instead of decimal (0-1)
          // This prevents the "4000%" bug when editing scenarios with corrupted data
          let lossSeverity = scenario.lossSeverity as number;
          if (lossSeverity > 1) {
            lossSeverity = lossSeverity / 100;
          }

          return {
            ...scenario,
            lossSeverity,
          };
        });

        dispatch({ type: 'IMPORT_SCENARIOS', payload: normalizedScenarios });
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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-gray-900">Scenario Management</h2>
          <p className="text-xs sm:text-sm text-gray-600">Select scenarios for analysis and create custom scenarios</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={handleExport}
            className="px-4 py-2.5 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors font-medium flex items-center gap-2 min-h-[44px] text-sm sm:text-base"
            title="Export scenarios to JSON"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            Export
          </button>
          <label className="px-4 py-2.5 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors font-medium flex items-center gap-2 cursor-pointer min-h-[44px] text-sm sm:text-base">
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
          <button
            onClick={() => setShowCreateModal(true)}
            className="px-4 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium flex items-center gap-2 min-h-[44px] text-sm sm:text-base"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            New Scenario
          </button>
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
            <div
              key={scenario.id}
              className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 border border-transparent hover:border-gray-200 transition-colors min-h-[44px]"
            >
              <input
                type="checkbox"
                checked={state.selected.has(scenario.id)}
                onChange={() => handleToggleSelection(scenario.id)}
                className="w-5 h-5 min-w-[20px] min-h-[20px] text-blue-600 rounded focus:ring-2 focus:ring-blue-500 cursor-pointer"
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
              <button
                onClick={() => handleEditTemplate(scenario)}
                className="p-2.5 text-blue-600 hover:bg-blue-50 rounded transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center flex-shrink-0"
                title="Create editable copy of this template"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                </svg>
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Create Modal */}
      {showCreateModal && (
        <ScenarioEditor
          onSave={handleCreate}
          onCancel={() => setShowCreateModal(false)}
        />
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
          <div className="overflow-x-auto -mx-4 sm:mx-0">
            <div className="inline-block min-w-full align-middle">
              <div className="overflow-hidden">
                <table className="min-w-full">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="px-2 sm:px-4 py-3 text-left text-xs sm:text-sm font-medium text-gray-600 w-12">
                    <input
                      type="checkbox"
                      className="w-5 h-5 text-blue-600 rounded opacity-0 pointer-events-none"
                      aria-hidden="true"
                    />
                  </th>
                      <th className="px-2 sm:px-4 py-3 text-left text-xs sm:text-sm font-medium text-gray-600 whitespace-nowrap">Name</th>
                      <th className="px-2 sm:px-4 py-3 text-center text-xs sm:text-sm font-medium text-gray-600 whitespace-nowrap">CDR</th>
                      <th className="px-2 sm:px-4 py-3 text-center text-xs sm:text-sm font-medium text-gray-600 whitespace-nowrap">CPR</th>
                      <th className="px-2 sm:px-4 py-3 text-center text-xs sm:text-sm font-medium text-gray-600 whitespace-nowrap">Loss Severity</th>
                      <th className="px-2 sm:px-4 py-3 text-center text-xs sm:text-sm font-medium text-gray-600 whitespace-nowrap">Recovery Lag</th>
                      <th className="px-2 sm:px-4 py-3 text-center text-xs sm:text-sm font-medium text-gray-600 whitespace-nowrap">Color</th>
                      <th className="px-2 sm:px-4 py-3 text-right text-xs sm:text-sm font-medium text-gray-600 whitespace-nowrap">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {state.custom.map((scenario) => (
                      <tr key={scenario.id} className="hover:bg-gray-50">
                        <td className="px-2 sm:px-4 py-3">
                      <input
                        type="checkbox"
                        checked={state.selected.has(scenario.id)}
                        onChange={() => handleToggleSelection(scenario.id)}
                        className="w-5 h-5 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                      />
                    </td>
                        <td className="px-2 sm:px-4 py-3">
                          <div className="font-medium text-gray-900 text-xs sm:text-sm whitespace-nowrap">{scenario.name}</div>
                        </td>
                        <td className="px-2 sm:px-4 py-3 text-center text-gray-700 text-xs sm:text-sm whitespace-nowrap">{scenario.cdr.toFixed(1)}%</td>
                        <td className="px-2 sm:px-4 py-3 text-center text-gray-700 text-xs sm:text-sm whitespace-nowrap">{scenario.cpr.toFixed(1)}%</td>
                        <td className="px-2 sm:px-4 py-3 text-center text-gray-700 text-xs sm:text-sm whitespace-nowrap">{(scenario.lossSeverity * 100).toFixed(0)}%</td>
                        <td className="px-2 sm:px-4 py-3 text-center text-gray-700 text-xs sm:text-sm whitespace-nowrap">{scenario.recoveryLag} mo</td>
                        <td className="px-2 sm:px-4 py-3">
                      <div className="flex items-center justify-center gap-2">
                        <div
                          className="w-6 h-6 rounded border border-gray-300"
                          style={{ backgroundColor: scenario.color }}
                          title={scenario.color}
                        />
                      </div>
                    </td>
                        <td className="px-2 sm:px-4 py-3">
                          <div className="flex items-center justify-end gap-1 sm:gap-2">
                            <button
                              onClick={() => dispatch({ type: 'START_EDIT', payload: scenario.id })}
                              className="p-2.5 text-blue-600 hover:bg-blue-50 rounded transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center"
                              title="Edit scenario"
                            >
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                          </svg>
                        </button>
                            <button
                              onClick={() => setDeleteConfirmId(scenario.id)}
                              className="p-2.5 text-red-600 hover:bg-red-50 rounded transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center"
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
            </div>
          </div>
        )}
      </div>

      {/* Edit Modal */}
      {editingScenario && (
        <ScenarioEditor
          scenario={editingScenario}
          onSave={handleEdit}
          onCancel={() => dispatch({ type: 'CANCEL_EDIT' })}
          onDelete={() => setDeleteConfirmId(editingScenario.id)}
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
