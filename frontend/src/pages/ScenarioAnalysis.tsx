// ============================================================================
// Scenario Analysis Page (Part 3)
// Run multiple scenarios and compare outcomes with sensitivity heatmap
// ============================================================================

import { useState, useMemo } from 'react';
import { data } from '@/lib/data/loader';
import { InfoTooltip } from '@/components/ui/InfoTooltip';
import { projectCashFlows } from '@/lib/calculations/cashflow';
import { calculateIRR, formatIRR } from '@/lib/calculations/irr';
import type { Scenario, SensitivityPoint } from '@/lib/types';

// Format helpers
function formatPercent(value: number): string {
  return `${(value * 100).toFixed(2)}%`;
}

// Preset scenarios
const PRESET_SCENARIOS: Omit<Scenario, 'irr'>[] = [
  {
    id: 'base',
    name: 'Base Case',
    description: 'Historical average performance',
    cdr: data.baseAssumptions.pool_cdr,
    cpr: data.baseAssumptions.pool_cpr,
    lossSeverity: data.baseAssumptions.loss_severity,
    price: 95.0,
  },
  {
    id: 'stress',
    name: 'Stress Case',
    description: 'Elevated defaults, slower prepays',
    cdr: data.baseAssumptions.pool_cdr * 1.8,
    cpr: data.baseAssumptions.pool_cpr * 0.6,
    lossSeverity: 0.80,
    price: 95.0,
  },
  {
    id: 'upside',
    name: 'Upside Case',
    description: 'Lower defaults, faster prepays',
    cdr: data.baseAssumptions.pool_cdr * 0.7,
    cpr: data.baseAssumptions.pool_cpr * 1.3,
    lossSeverity: 0.60,
    price: 95.0,
  },
];

// Scenario Comparison Table
function ScenarioComparison({
  scenarios,
  upb,
  wac,
  wam,
}: {
  scenarios: Scenario[];
  upb: number;
  wac: number;
  wam: number;
}) {
  const formatCurrency = (value: number) => {
    if (value >= 1e9) return `$${(value / 1e9).toFixed(2)}B`;
    if (value >= 1e6) return `$${(value / 1e6).toFixed(1)}M`;
    return `$${value.toLocaleString()}`;
  };

  return (
    <div className="bg-white rounded-lg shadow p-6 mb-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold">Scenario Comparison</h2>
        <InfoTooltip content="Compare IRR outcomes under different default, prepayment, and severity assumptions" />
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b">
              <th className="text-left py-3">Scenario</th>
              <th className="text-right py-3">CDR</th>
              <th className="text-right py-3">CPR</th>
              <th className="text-right py-3">Severity</th>
              <th className="text-right py-3">Price</th>
              <th className="text-right py-3">IRR</th>
              <th className="text-right py-3">Return</th>
            </tr>
          </thead>
          <tbody>
            {scenarios.map((scenario) => {
              const irrColor = scenario.irr >= 0.10 ? 'text-green-600' : scenario.irr >= 0 ? 'text-yellow-600' : 'text-red-600';

              return (
                <tr key={scenario.id} className="border-b hover:bg-gray-50">
                  <td className="py-3">
                    <div>
                      <p className="font-medium">{scenario.name}</p>
                      <p className="text-xs text-gray-500">{scenario.description}</p>
                    </div>
                  </td>
                  <td className="text-right">{formatPercent(scenario.cdr)}</td>
                  <td className="text-right">{formatPercent(scenario.cpr)}</td>
                  <td className="text-right">{formatPercent(scenario.lossSeverity)}</td>
                  <td className="text-right">{scenario.price.toFixed(1)}%</td>
                  <td className={`text-right font-semibold ${irrColor}`}>
                    {formatIRR(scenario.irr)}
                  </td>
                  <td className="text-right">
                    {scenario.irr >= 0.10 ? '✓ Above Target' : scenario.irr >= 0 ? '⚠ Below Target' : '✗ Negative'}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// Sensitivity Heatmap
function SensitivityHeatmap({
  baseCdr,
  baseCpr,
  baseSeverity,
  basePrice,
  upb,
  wac,
  wam,
}: {
  baseCdr: number;
  baseCpr: number;
  baseSeverity: number;
  basePrice: number;
  upb: number;
  wac: number;
  wam: number;
}) {
  // Generate sensitivity matrix
  const sensitivityData = useMemo(() => {
    const cdrRange = [baseCdr * 0.5, baseCdr * 0.75, baseCdr, baseCdr * 1.25, baseCdr * 1.5];
    const cprRange = [baseCpr * 0.5, baseCpr * 0.75, baseCpr, baseCpr * 1.25, baseCpr * 1.5];

    const matrix: SensitivityPoint[][] = [];

    for (const cpr of cprRange) {
      const row: SensitivityPoint[] = [];
      for (const cdr of cdrRange) {
        const cashFlows = projectCashFlows({
          upb,
          wac,
          wam,
          cdr,
          cpr,
          lossSeverity: baseSeverity,
          recoveryLag: 6,
        });

        const purchasePrice = (basePrice / 100) * upb;
        const irr = calculateIRR(purchasePrice, cashFlows.map(cf => cf.netCashFlow));

        row.push({ cdr, cpr, irr });
      }
      matrix.push(row);
    }

    return { cdrRange, cprRange, matrix };
  }, [baseCdr, baseCpr, baseSeverity, basePrice, upb, wac, wam]);

  const getColorForIRR = (irr: number) => {
    if (irr >= 0.15) return 'bg-green-600';
    if (irr >= 0.12) return 'bg-green-400';
    if (irr >= 0.10) return 'bg-green-200';
    if (irr >= 0.08) return 'bg-yellow-200';
    if (irr >= 0.05) return 'bg-orange-300';
    if (irr >= 0) return 'bg-red-300';
    return 'bg-red-600';
  };

  const getTextColorForIRR = (irr: number) => {
    if (irr >= 0.10) return 'text-gray-800';
    return 'text-white';
  };

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold">IRR Sensitivity Heatmap</h2>
        <InfoTooltip content="Shows how IRR changes with different CDR/CPR combinations. Darker green = higher returns." />
      </div>

      <p className="text-sm text-gray-600 mb-4">
        Base: {formatPercent(basePrice)} price, {formatPercent(baseSeverity)} severity
      </p>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b">
              <th className="py-2"></th>
              {sensitivityData.cdrRange.map((cdr, i) => (
                <th key={i} className="py-2 text-xs text-center">
                  {formatPercent(cdr)} CDR
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sensitivityData.matrix.map((row, rowIndex) => (
              <tr key={rowIndex}>
                <td className="py-2 text-xs font-medium">
                  {formatPercent(sensitivityData.cprRange[rowIndex])} CPR
                </td>
                {row.map((point, colIndex) => (
                  <td key={colIndex} className="p-1">
                    <div
                      className={`
                        ${getColorForIRR(point.irr)}
                        ${getTextColorForIRR(point.irr)}
                        rounded text-center py-2 font-medium text-xs
                        hover:opacity-80 transition-opacity
                      `}
                    >
                      {formatPercent(point.irr)}
                    </div>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Legend */}
      <div className="mt-4 flex items-center justify-center gap-2 text-xs">
        <span>Low</span>
        <div className="w-32 h-3 rounded bg-gradient-to-r from-red-600 via-yellow-200 to-green-600"></div>
        <span>High</span>
      </div>
    </div>
  );
}

// Custom Scenario Editor
function CustomScenarioEditor({
  onAdd,
  upb,
  wac,
  wam,
}: {
  onAdd: (scenario: Omit<Scenario, 'irr'>) => void;
  upb: number;
  wac: number;
  wam: number;
}) {
  const [name, setName] = useState('Custom');
  const [description, setDescription] = useState('User-defined scenario');
  const [cdr, setCdr] = useState(data.baseAssumptions.pool_cdr * 100);
  const [cpr, setCpr] = useState(data.baseAssumptions.pool_cpr * 100);
  const [severity, setSeverity] = useState(data.baseAssumptions.loss_severity * 100);
  const [price, setPrice] = useState(95.0);

  const handleAdd = () => {
    const scenario: Omit<Scenario, 'irr'> = {
      id: `custom-${Date.now()}`,
      name,
      description,
      cdr: cdr / 100,
      cpr: cpr / 100,
      lossSeverity: severity / 100,
      price,
    };
    onAdd(scenario);
  };

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <h2 className="text-lg font-semibold mb-4">Add Custom Scenario</h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="text-sm font-medium text-gray-700 mb-1 block">Name</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-3 py-2 border rounded"
          />
        </div>

        <div>
          <label className="text-sm font-medium text-gray-700 mb-1 block">Description</label>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full px-3 py-2 border rounded"
          />
        </div>

        <div>
          <label className="text-sm font-medium text-gray-700 mb-1 block">CDR (%)</label>
          <input
            type="number"
            value={cdr.toFixed(2)}
            onChange={(e) => setCdr(parseFloat(e.target.value) || 0)}
            step={0.1}
            min={0}
            max={50}
            className="w-full px-3 py-2 border rounded"
          />
        </div>

        <div>
          <label className="text-sm font-medium text-gray-700 mb-1 block">CPR (%)</label>
          <input
            type="number"
            value={cpr.toFixed(2)}
            onChange={(e) => setCpr(parseFloat(e.target.value) || 0)}
            step={0.1}
            min={0}
            max={100}
            className="w-full px-3 py-2 border rounded"
          />
        </div>

        <div>
          <label className="text-sm font-medium text-gray-700 mb-1 block">Loss Severity (%)</label>
          <input
            type="number"
            value={severity.toFixed(0)}
            onChange={(e) => setSeverity(parseFloat(e.target.value) || 0)}
            step={1}
            min={0}
            max={100}
            className="w-full px-3 py-2 border rounded"
          />
        </div>

        <div>
          <label className="text-sm font-medium text-gray-700 mb-1 block">Price (%)</label>
          <input
            type="number"
            value={price.toFixed(1)}
            onChange={(e) => setPrice(parseFloat(e.target.value) || 0)}
            step={0.5}
            min={50}
            max={110}
            className="w-full px-3 py-2 border rounded"
          />
        </div>
      </div>

      <button
        onClick={handleAdd}
        className="mt-4 w-full bg-blue-600 text-white py-2 rounded hover:bg-blue-700 transition-colors"
      >
        Add Scenario
      </button>
    </div>
  );
}

// Main Scenario Analysis Page
export function ScenarioAnalysis() {
  const [vintage, setVintage] = useState('2018Q1');
  const [customScenarios, setCustomScenarios] = useState<Omit<Scenario, 'irr'>[]>([]);

  // Get vintage data
  const vintageData = useMemo(() => {
    return data.baseAssumptions.by_vintage.find(v => v.vintage === vintage) || data.baseAssumptions.by_vintage[0];
  }, [vintage]);

  // Calculate IRR for all scenarios
  const scenarios: Scenario[] = useMemo(() => {
    const allScenarios = [...PRESET_SCENARIOS, ...customScenarios];

    return allScenarios.map(scenario => {
      const cashFlows = projectCashFlows({
        upb: vintageData.upb,
        wac: vintageData.wac,
        wam: vintageData.wam,
        cdr: scenario.cdr,
        cpr: scenario.cpr,
        lossSeverity: scenario.lossSeverity,
        recoveryLag: 6,
      });

      const purchasePrice = (scenario.price / 100) * vintageData.upb;
      const irr = calculateIRR(purchasePrice, cashFlows.map(cf => cf.netCashFlow));

      return {
        ...scenario,
        irr,
      };
    });
  }, [vintageData, customScenarios]);

  const handleAddCustomScenario = (scenario: Omit<Scenario, 'irr'>) => {
    setCustomScenarios(prev => [...prev, scenario]);
  };

  const handleRemoveScenario = (id: string) => {
    setCustomScenarios(prev => prev.filter(s => s.id !== id));
  };

  const vintageOptions = data.baseAssumptions.by_vintage.map(v => v.vintage);

  // Base parameters for sensitivity heatmap
  const baseScenario = PRESET_SCENARIOS[0];

  return (
    <div className="space-y-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Scenario Analysis</h1>
        <p className="text-gray-600">Compare IRR outcomes under different risk scenarios</p>
      </div>

      {/* Vintage Selection */}
      <div className="bg-white rounded-lg shadow p-4">
        <label className="text-sm font-medium text-gray-700 mb-2 block">
          Vintage
        </label>
        <select
          value={vintage}
          onChange={(e) => setVintage(e.target.value)}
          className="px-3 py-2 border rounded"
        >
          {vintageOptions.map(v => (
            <option key={v} value={v}>{v}</option>
          ))}
        </select>
        <p className="text-xs text-gray-500 mt-1">
          Analyzing {formatCurrency(vintageData.upb)} UPB at {formatPercent(vintageData.wac)} WAC
        </p>
      </div>

      {/* Scenario Comparison Table */}
      <ScenarioComparison
        scenarios={scenarios}
        upb={vintageData.upb}
        wac={vintageData.wac}
        wam={vintageData.wam}
      />

      {/* Sensitivity Heatmap */}
      <SensitivityHeatmap
        baseCdr={baseScenario.cdr}
        baseCpr={baseScenario.cpr}
        baseSeverity={baseScenario.lossSeverity}
        basePrice={baseScenario.price}
        upb={vintageData.upb}
        wac={vintageData.wac}
        wam={vintageData.wam}
      />

      {/* Custom Scenario Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <CustomScenarioEditor
          onAdd={handleAddCustomScenario}
          upb={vintageData.upb}
          wac={vintageData.wac}
          wam={vintageData.wam}
        />

        {/* Custom Scenarios List */}
        {customScenarios.length > 0 && (
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold mb-4">Custom Scenarios</h2>
            <div className="space-y-2">
              {customScenarios.map(scenario => {
                const fullScenario = scenarios.find(s => s.id === scenario.id);
                return (
                  <div
                    key={scenario.id}
                    className="flex items-center justify-between p-3 bg-gray-50 rounded"
                  >
                    <div>
                      <p className="font-medium">{scenario.name}</p>
                      <p className="text-xs text-gray-500">
                        {formatPercent(scenario.cdr)} CDR, {formatPercent(scenario.cpr)} CPR
                      </p>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className={`font-semibold ${
                        fullScenario && fullScenario.irr >= 0.10 ? 'text-green-600' :
                        fullScenario && fullScenario.irr >= 0 ? 'text-yellow-600' : 'text-red-600'
                      }`}>
                        {fullScenario ? formatIRR(fullScenario.irr) : '-'}
                      </span>
                      <button
                        onClick={() => handleRemoveScenario(scenario.id)}
                        className="text-red-500 hover:text-red-700 text-sm"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// Helper function for formatCurrency (needed for the type)
function formatCurrency(value: number): string {
  if (value >= 1e9) return `$${(value / 1e9).toFixed(2)}B`;
  if (value >= 1e6) return `$${(value / 1e6).toFixed(1)}M`;
  return `$${value.toLocaleString()}`;
}
