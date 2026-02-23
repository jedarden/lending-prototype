import { useReducer, useState, useEffect, useMemo, useRef } from 'react';
import type { Scenario } from '../../lib/types';
import { getScenarioTemplates } from '../../lib/data/scenarios';
import { ScenarioEditor } from './ScenarioEditor';
import { InfoTooltip } from '../ui/InfoTooltip';
import { ExportButtons } from '../ui/ExportButtons';

// ============================================================================
// localStorage Utilities
// ============================================================================

const STORAGE_KEY = 'lending-scenarios';

interface StoredData {
  customScenarios: Scenario[];
  editedTemplates: Scenario[]; // Store edited versions of templates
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
        editedTemplates: [],
        selectedIds: templates.map(s => s.id),
      };
    }
    const data = JSON.parse(stored);
    return {
      customScenarios: data.customScenarios || [],
      editedTemplates: data.editedTemplates || [],
      selectedIds: data.selectedIds || [],
    };
  } catch (error) {
    console.error('Failed to load scenarios from localStorage:', error);
    const templates = getScenarioTemplates();
    return {
      customScenarios: [],
      editedTemplates: [],
      selectedIds: templates.map(s => s.id),
    };
  }
}

function saveToStorage(customScenarios: Scenario[], editedTemplates: Scenario[], selectedIds: string[]): void {
  try {
    const data: StoredData = { customScenarios, editedTemplates, selectedIds };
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
  editedTemplates: Scenario[]; // Edited versions of templates
  editing: string | null;
  selected: Set<string>;
}

type ScenarioAction =
  | { type: 'ADD_SCENARIO'; payload: Scenario }
  | { type: 'UPDATE_SCENARIO'; payload: Scenario }
  | { type: 'UPDATE_TEMPLATE'; payload: Scenario } // New: Update template
  | { type: 'DELETE_SCENARIO'; payload: string }
  | { type: 'RESET_TEMPLATE'; payload: string } // New: Reset template to original
  | { type: 'START_EDIT'; payload: string }
  | { type: 'CANCEL_EDIT' }
  | { type: 'TOGGLE_SELECTION'; payload: string }
  | { type: 'LOAD_STORED_DATA'; payload: StoredData }
  | { type: 'IMPORT_SCENARIOS'; payload: Scenario[] };

const initialState: ScenarioState = {
  custom: [],
  editedTemplates: [],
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
    case 'UPDATE_TEMPLATE':
      // Store edited version of template
      return {
        ...state,
        editedTemplates: [
          ...state.editedTemplates.filter(t => t.id !== action.payload.id),
          action.payload,
        ],
        editing: null,
      };
    case 'RESET_TEMPLATE':
      // Remove edited version, reverting to original template
      return {
        ...state,
        editedTemplates: state.editedTemplates.filter(t => t.id !== action.payload),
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
        editedTemplates: action.payload.editedTemplates,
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
// Sorting Utilities
// ============================================================================

type SortColumn = 'name' | 'cdr' | 'cpr' | 'lossSeverity' | 'recoveryLag' | 'irr';
type SortDirection = 'asc' | 'desc';

// ============================================================================
// Main ScenarioManager Component
// ============================================================================

export interface ScenarioManagerProps {
  /** Scenarios with calculated IRR values (for comparison) */
  scenariosWithIRR?: Scenario[];
  /** Target IRR threshold for color coding (as decimal, e.g., 0.10 for 10%) */
  targetIRR?: number;
}

export function ScenarioManager({ scenariosWithIRR = [], targetIRR = 0.10 }: ScenarioManagerProps) {
  const [state, dispatch] = useReducer(scenarioReducer, initialState);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [sortColumn, setSortColumn] = useState<SortColumn>('name');
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');
  const tableRef = useRef<HTMLDivElement>(null);

  // Load from localStorage on mount
  useEffect(() => {
    const stored = loadFromStorage();
    dispatch({ type: 'LOAD_STORED_DATA', payload: stored });
  }, []);

  // Save to localStorage whenever scenarios or selected set changes
  useEffect(() => {
    saveToStorage(state.custom, state.editedTemplates, Array.from(state.selected));
  }, [state.custom, state.editedTemplates, state.selected]);

  // Get all scenarios: original templates merged with edited versions
  const templates = getScenarioTemplates();
  const allScenarios = useMemo(() => {
    // Merge templates with edited versions and custom scenarios
    const mergedTemplates = templates.map(template => {
      const edited = state.editedTemplates.find(t => t.id === template.id);
      return edited || template;
    });
    return [...mergedTemplates, ...state.custom];
  }, [templates, state.editedTemplates, state.custom]);

  // Merge IRR data into scenarios
  const scenariosWithData = useMemo(() => {
    return allScenarios.map(scenario => {
      const withIRR = scenariosWithIRR.find(s => s.id === scenario.id);
      return withIRR || scenario;
    });
  }, [allScenarios, scenariosWithIRR]);

  // Sort scenarios
  const sortedScenarios = useMemo(() => {
    const sorted = [...scenariosWithData].sort((a, b) => {
      let aVal: number | string;
      let bVal: number | string;

      switch (sortColumn) {
        case 'name':
          aVal = a.name.toLowerCase();
          bVal = b.name.toLowerCase();
          break;
        case 'cdr':
          aVal = a.cdr;
          bVal = b.cdr;
          break;
        case 'cpr':
          aVal = a.cpr;
          bVal = b.cpr;
          break;
        case 'lossSeverity':
          aVal = a.lossSeverity;
          bVal = b.lossSeverity;
          break;
        case 'recoveryLag':
          aVal = a.recoveryLag;
          bVal = b.recoveryLag;
          break;
        case 'irr':
          aVal = a.irr || 0;
          bVal = b.irr || 0;
          break;
        default:
          return 0;
      }

      if (aVal < bVal) return sortDirection === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortDirection === 'asc' ? 1 : -1;
      return 0;
    });

    return sorted;
  }, [scenariosWithData, sortColumn, sortDirection]);

  const handleCreate = (scenario: Scenario) => {
    dispatch({ type: 'ADD_SCENARIO', payload: scenario });
    setShowCreateModal(false);
  };

  const handleEdit = (scenario: Scenario) => {
    // Check if it's a template or custom scenario
    const isTemplate = templates.some(t => t.id === scenario.id);
    if (isTemplate) {
      dispatch({ type: 'UPDATE_TEMPLATE', payload: scenario });
    } else {
      dispatch({ type: 'UPDATE_SCENARIO', payload: scenario });
    }
  };

  const handleDelete = (id: string) => {
    // Check if it's a template or custom scenario
    const isTemplate = templates.some(t => t.id === id);
    if (isTemplate) {
      // For templates, reset to original
      dispatch({ type: 'RESET_TEMPLATE', payload: id });
    } else {
      // For custom, delete
      dispatch({ type: 'DELETE_SCENARIO', payload: id });
    }
    dispatch({ type: 'CANCEL_EDIT' });
    setDeleteConfirmId(null);
  };

  const handleToggleSelection = (id: string) => {
    dispatch({ type: 'TOGGLE_SELECTION', payload: id });
  };

  const handleSort = (column: SortColumn) => {
    if (sortColumn === column) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortColumn(column);
      setSortDirection(column === 'name' ? 'asc' : 'desc');
    }
  };

  const getIRRColorClass = (irr: number | undefined): string => {
    if (!irr) return 'text-gray-400';
    const targetPercent = targetIRR * 100;
    if (irr >= targetPercent) {
      return 'text-green-600 font-bold';
    } else {
      return 'text-red-600 font-bold';
    }
  };

  const handleExport = () => {
    const data = {
      customScenarios: state.custom,
      editedTemplates: state.editedTemplates,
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
    event.target.value = '';
  };

  // Get scenario being edited or deleted
  const editingScenario = allScenarios.find(s => s.id === state.editing);
  const deleteScenario = allScenarios.find(s => s.id === deleteConfirmId);
  const isTemplateBeingEdited = editingScenario && templates.some(t => t.id === editingScenario.id);

  // Prepare export data
  const exportData = sortedScenarios.map((scenario) => ({
    Scenario: scenario.name,
    Description: scenario.description,
    'CDR (%)': scenario.cdr,
    'CPR (%)': scenario.cpr,
    'Loss Severity (%)': scenario.lossSeverity * 100,
    'Recovery Lag (mo)': scenario.recoveryLag,
    'IRR (%)': scenario.irr || 0,
  }));

  // Sort icon component
  const SortIcon = ({ column }: { column: SortColumn }) => {
    const isActive = sortColumn === column;
    const direction = isActive ? sortDirection : null;

    return (
      <div className="flex flex-col gap-0 -my-1">
        <svg
          className={`w-3 h-3 ${isActive && direction === 'asc' ? 'text-blue-600' : 'text-gray-400'}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 15l7-7 7 7" />
        </svg>
        <svg
          className={`w-3 h-3 ${isActive && direction === 'desc' ? 'text-blue-600' : 'text-gray-400'}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M19 9l-7 7-7-7" />
        </svg>
      </div>
    );
  };

  return (
    <div ref={tableRef} className="bg-white rounded-lg shadow">
      {/* Header */}
      <div className="px-4 sm:px-6 py-4 border-b border-gray-200">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <h2 className="text-base sm:text-lg font-semibold text-gray-900">
              Scenario Management & Comparison
            </h2>
            <InfoTooltip content="Unified view of all scenarios (templates and custom). All scenarios are editable. IRR is color-coded: green = above target, red = below. Click column headers to sort." />
          </div>
          <div className="flex flex-wrap gap-2">
            <ExportButtons
              chartRef={tableRef}
              data={exportData}
              filename="scenario-comparison"
              showPNG={true}
              showCSV={true}
              showJSON={true}
            />
            <button
              onClick={handleExport}
              className="px-3 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors font-medium flex items-center gap-2 text-sm"
              title="Export all scenarios to JSON"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              Export All
            </button>
            <label className="px-3 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors font-medium flex items-center gap-2 cursor-pointer text-sm">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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
              className="px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium flex items-center gap-2 text-sm"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              New Scenario
            </button>
          </div>
        </div>
        <p className="text-xs text-gray-600 mt-2">
          Select scenarios to include in analysis (at least one required). All scenarios can be edited.
        </p>
      </div>

      {/* Import Error */}
      {importError && (
        <div className="mx-4 sm:mx-6 mt-4 bg-red-50 border border-red-200 rounded-lg p-4 flex items-start gap-3">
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

      {/* Unified Scenarios Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="px-4 py-3 text-left w-12">
                {/* Spacer for checkbox column alignment */}
                <div className="w-5 h-5" aria-hidden="true" />
              </th>
              <th
                className="px-4 py-3 text-left font-medium text-gray-600 cursor-pointer hover:bg-gray-100 transition-colors"
                onClick={() => handleSort('name')}
              >
                <div className="flex items-center gap-2">
                  <span>Scenario</span>
                  <SortIcon column="name" />
                </div>
              </th>
              <th
                className="px-4 py-3 text-center font-medium text-gray-600 cursor-pointer hover:bg-gray-100 transition-colors"
                onClick={() => handleSort('cdr')}
              >
                <div className="flex items-center justify-center gap-2">
                  <span>CDR</span>
                  <SortIcon column="cdr" />
                </div>
              </th>
              <th
                className="px-4 py-3 text-center font-medium text-gray-600 cursor-pointer hover:bg-gray-100 transition-colors"
                onClick={() => handleSort('cpr')}
              >
                <div className="flex items-center justify-center gap-2">
                  <span>CPR</span>
                  <SortIcon column="cpr" />
                </div>
              </th>
              <th
                className="px-4 py-3 text-center font-medium text-gray-600 cursor-pointer hover:bg-gray-100 transition-colors"
                onClick={() => handleSort('lossSeverity')}
              >
                <div className="flex items-center justify-center gap-2">
                  <span>Severity</span>
                  <SortIcon column="lossSeverity" />
                </div>
              </th>
              <th
                className="px-4 py-3 text-center font-medium text-gray-600 cursor-pointer hover:bg-gray-100 transition-colors"
                onClick={() => handleSort('recoveryLag')}
              >
                <div className="flex items-center justify-center gap-2">
                  <span>Recovery</span>
                  <SortIcon column="recoveryLag" />
                </div>
              </th>
              <th
                className="px-4 py-3 text-right font-medium text-gray-600 cursor-pointer hover:bg-gray-100 transition-colors"
                onClick={() => handleSort('irr')}
              >
                <div className="flex items-center justify-end gap-2">
                  <span>IRR</span>
                  <SortIcon column="irr" />
                </div>
              </th>
              <th className="px-4 py-3 text-center font-medium text-gray-600">
                Color
              </th>
              <th className="px-4 py-3 text-right font-medium text-gray-600">
                Actions
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-gray-100">
            {sortedScenarios.map((scenario) => {
              const isTemplate = templates.some(t => t.id === scenario.id);
              const isEdited = state.editedTemplates.some(t => t.id === scenario.id);

              return (
                <tr key={scenario.id} className="hover:bg-gray-50 transition-colors">
                  {/* Selection Checkbox */}
                  <td className="px-4 py-3">
                    <input
                      type="checkbox"
                      checked={state.selected.has(scenario.id)}
                      onChange={() => handleToggleSelection(scenario.id)}
                      className="w-5 h-5 text-blue-600 rounded focus:ring-2 focus:ring-blue-500 cursor-pointer"
                    />
                  </td>

                  {/* Scenario Name */}
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div
                        className="w-3 h-3 rounded-full border border-gray-300 flex-shrink-0"
                        style={{ backgroundColor: scenario.color }}
                      />
                      <div>
                        <div className="font-medium text-gray-900 flex items-center gap-2">
                          {scenario.name}
                          {isTemplate && (
                            <span className="text-xs px-1.5 py-0.5 bg-blue-100 text-blue-700 rounded">
                              {isEdited ? 'EDITED' : 'TEMPLATE'}
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-gray-500">{scenario.description}</div>
                      </div>
                    </div>
                  </td>

                  {/* CDR */}
                  <td className="px-4 py-3 text-center text-gray-700">
                    {scenario.cdr.toFixed(2)}%
                  </td>

                  {/* CPR */}
                  <td className="px-4 py-3 text-center text-gray-700">
                    {scenario.cpr.toFixed(2)}%
                  </td>

                  {/* Loss Severity */}
                  <td className="px-4 py-3 text-center text-gray-700">
                    {(scenario.lossSeverity * 100).toFixed(0)}%
                  </td>

                  {/* Recovery Lag */}
                  <td className="px-4 py-3 text-center text-gray-700">
                    {scenario.recoveryLag} mo
                  </td>

                  {/* IRR - Color coded */}
                  <td className="px-4 py-3 text-right">
                    <span className={getIRRColorClass(scenario.irr)}>
                      {scenario.irr ? `${scenario.irr.toFixed(2)}%` : '-'}
                    </span>
                  </td>

                  {/* Color Swatch */}
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-center">
                      <div
                        className="w-6 h-6 rounded border border-gray-300"
                        style={{ backgroundColor: scenario.color }}
                        title={scenario.color}
                      />
                    </div>
                  </td>

                  {/* Actions */}
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        onClick={() => dispatch({ type: 'START_EDIT', payload: scenario.id })}
                        className="p-2 text-blue-600 hover:bg-blue-50 rounded transition-colors"
                        title="Edit scenario"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                        </svg>
                      </button>
                      {isEdited && (
                        <button
                          onClick={() => {
                            if (confirm(`Reset "${scenario.name}" to original template values?`)) {
                              dispatch({ type: 'RESET_TEMPLATE', payload: scenario.id });
                            }
                          }}
                          className="p-2 text-amber-600 hover:bg-amber-50 rounded transition-colors"
                          title="Reset to original template"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                          </svg>
                        </button>
                      )}
                      {!isTemplate && (
                        <button
                          onClick={() => setDeleteConfirmId(scenario.id)}
                          className="p-2 text-red-600 hover:bg-red-50 rounded transition-colors"
                          title="Delete scenario"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Footer with legend */}
      <div className="px-4 sm:px-6 py-3 bg-gray-50 border-t border-gray-200 text-xs text-gray-600">
        <div className="flex items-center gap-4 justify-between flex-wrap">
          <div className="flex items-center gap-4">
            <span>{sortedScenarios.length} scenario{sortedScenarios.length !== 1 ? 's' : ''}</span>
            <span>|</span>
            <span>{state.selected.size} selected</span>
          </div>
          <div className="flex items-center gap-4">
            <span>Target IRR: {(targetIRR * 100).toFixed(1)}%</span>
            <div className="flex items-center gap-2">
              <span className="text-green-600 font-semibold">●</span>
              <span>Above target</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-red-600 font-semibold">●</span>
              <span>Below target</span>
            </div>
          </div>
        </div>
      </div>

      {/* Create Modal */}
      {showCreateModal && (
        <ScenarioEditor
          existingScenarios={allScenarios}
          onSave={handleCreate}
          onCancel={() => setShowCreateModal(false)}
        />
      )}

      {/* Edit Modal */}
      {editingScenario && (
        <ScenarioEditor
          scenario={editingScenario}
          existingScenarios={allScenarios}
          onSave={handleEdit}
          onCancel={() => dispatch({ type: 'CANCEL_EDIT' })}
          onDelete={isTemplateBeingEdited ? undefined : () => setDeleteConfirmId(editingScenario.id)}
        />
      )}

      {/* Delete Confirmation */}
      {deleteScenario && !templates.some(t => t.id === deleteScenario.id) && (
        <DeleteConfirmation
          scenarioName={deleteScenario.name}
          onConfirm={() => handleDelete(deleteScenario.id)}
          onCancel={() => setDeleteConfirmId(null)}
        />
      )}
    </div>
  );
}
