// ============================================================================
// Scenario Analysis Page (Part 3)
// Run multiple scenarios and compare outcomes with sensitivity heatmap
// ============================================================================

import { useState, useMemo } from 'react';
import { data } from '@/lib/data/loader';
import { projectCashFlows } from '@/lib/calculations/cashflow';
import { calculateIRR } from '@/lib/calculations/irr';
import { InfoTooltip } from '@/components/ui/InfoTooltip';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Cell,
  ScatterChart,
  Scatter,
  ZAxis,
} from 'recharts';

// Format helpers
function formatCurrency(value: number): string {
  if (value >= 1e9) return `$${(value / 1e9).toFixed(2)}B`;
  if (value >= 1e6) return `$${(value / 1e6).toFixed(1)}M`;
  if (value >= 1e3) return `$${(value / 1e3).toFixed(0)}K`;
  return `$${value.toLocaleString()}`;
}

function formatPercent(value: number): string {
  return `${(value * 100).toFixed(2)}%`;
}

// Scenario definitions
interface ScenarioConfig {
  id: string;
  name: string;
  description: string;
  cdr: number;
  cpr: number;
  lossSeverity: number;
  priceMultiplier: number;
}

const BASE_SCENARIOS: ScenarioConfig[] = [
  {
    id: 'base',
    name: 'Base Case',
    description: 'Historical average assumptions',
    cdr: 0.0307,
    cpr: 0.1218,
    lossSeverity: 0.70,
    priceMultiplier: 0.98,
  },
  {
    id: 'stress',
    name: 'Stress Case',
    description: 'Elevated defaults, lower prepayments',
    cdr: 0.06,
    cpr: 0.08,
    lossSeverity: 0.80,
    priceMultiplier: 0.95,
  },
  {
    id: 'upside',
    name: 'Upside Case',
    description: 'Lower defaults, higher prepayments',
    cdr: 0.02,
    cpr: 0.18,
    lossSeverity: 0.60,
    priceMultiplier: 1.00,
  },
];

interface ScenarioResult {
  id: string;
  name: string;
  description: string;
  irr: number;
  totalCashFlow: number;
  multiple: number;
  pricePaid: number;
}

// Scenario Card Component
function ScenarioCard({ scenario, result, isSelected, onSelect }: {
  scenario: ScenarioConfig;
  result: ScenarioResult;
  isSelected: boolean;
  onSelect: () => void;
}) {
  const irrColor = result.irr >= 0.10 ? 'text-green-600' : result.irr >= 0.05 ? 'text-yellow-600' : 'text-red-600';

  return (
    <div
      onClick={onSelect}
      className={`bg-white rounded-lg shadow p-6 cursor-pointer transition-all ${
        isSelected ? 'ring-2 ring-blue-500 shadow-lg' : 'hover:shadow-md'
      }`}
    >
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-lg font-semibold">{scenario.name}</h3>
        {isSelected && (
          <span className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded">Selected</span>
        )}
      </div>
      <p className="text-sm text-gray-600 mb-4">{scenario.description}</p>

      <div className="grid grid-cols-2 gap-4 text-sm">
        <div>
          <p className="text-gray-500">IRR</p>
          <p className={`text-xl font-bold ${irrColor}`}>{formatPercent(result.irr)}</p>
        </div>
        <div>
          <p className="text-gray-500">Multiple</p>
          <p className="text-xl font-bold text-gray-800">{result.multiple.toFixed(2)}x</p>
        </div>
        <div>
          <p className="text-gray-500">Total CF</p>
          <p className="text-lg font-semibold text-gray-800">{formatCurrency(result.totalCashFlow)}</p>
        </div>
        <div>
          <p className="text-gray-500">Price</p>
          <p className="text-lg font-semibold text-gray-800">{formatPercent(result.pricePaid / data.summary.total_upb)}</p>
        </div>
      </div>

      <div className="mt-4 pt-4 border-t text-xs text-gray-500 grid grid-cols-2 gap-2">
        <div>CDR: {formatPercent(scenario.cdr)}</div>
        <div>CPR: {formatPercent(scenario.cpr)}</div>
        <div>Severity: {formatPercent(scenario.lossSeverity)}</div>
        <div>Price: {formatPercent(scenario.priceMultiplier)}</div>
      </div>
    </div>
  );
}

// Sensitivity Heatmap Component
function SensitivityHeatmap({
  baseCdr,
  baseCpr,
  upb,
  wac,
  wam,
  lossSeverity,
  priceMultiplier,
}: {
  baseCdr: number;
  baseCpr: number;
  upb: number;
  wac: number;
  wam: number;
  lossSeverity: number;
  priceMultiplier: number;
}) {
  const cdrRange = [baseCdr * 0.5, baseCdr * 0.75, baseCdr, baseCdr * 1.25, baseCdr * 1.5];
  const cprRange = [baseCpr * 0.5, baseCpr * 0.75, baseCpr, baseCpr * 1.25, baseCpr * 1.5];

  const heatmapData = useMemo(() => {
    const data: Array<{ cdr: number; cpr: number; irr: number }> = [];
    for (const cdr of cdrRange) {
      for (const cpr of cprRange) {
        const cashFlows = projectCashFlows({
          upb,
          wac,
          wam,
          cdr,
          cpr,
          lossSeverity,
          recoveryLag: 6,
        });
        const irr = calculateIRR(upb * priceMultiplier, cashFlows.map(cf => cf.netCashFlow));
        data.push({ cdr: cdr * 100, cpr: cpr * 100, irr: irr * 100 });
      }
    }
    return data;
  }, [upb, wac, wam, lossSeverity, priceMultiplier, cdrRange, cprRange]);

  const getHeatmapColor = (irr: number) => {
    if (irr >= 12) return '#22c55e'; // green
    if (irr >= 10) return '#86efac'; // light green
    if (irr >= 8) return '#fbbf24'; // yellow
    if (irr >= 6) return '#fb923c'; // orange
    if (irr >= 4) return '#f87171'; // light red
    return '#ef4444'; // red
  };

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold">IRR Sensitivity to CDR/CPR</h2>
        <InfoTooltip content="Shows how IRR changes with different default and prepayment rate assumptions" />
      </div>

      <div className="grid grid-cols-5 gap-1">
        {/* Column headers (CPR) */}
        <div></div>
        {cprRange.map(cpr => (
          <div key={cpr} className="text-xs text-center text-gray-500 py-2">
            {(cpr * 100).toFixed(1)}%
          </div>
        ))}

        {/* Grid */}
        {cdrRange.map((cdr, i) => (
          <>
            {/* Row header (CDR) */}
            <div key={`row-${cdr}`} className="text-xs text-right text-gray-500 pr-2 py-2">
              {(cdr * 100).toFixed(1)}%
            </div>
            {/* Cells */}
            {cprRange.map((cpr, j) => {
              const point = heatmapData[i * 5 + j];
              return (
                <div
                  key={`${cdr}-${cpr}`}
                  className="h-16 flex items-center justify-center text-xs font-medium rounded"
                  style={{ backgroundColor: getHeatmapColor(point.irr) }}
                  title={`CDR: ${(cdr * 100).toFixed(1)}%, CPR: ${(cpr * 100).toFixed(1)}%, IRR: ${point.irr.toFixed(1)}%`}
                >
                  <span className={point.irr >= 8 ? 'text-gray-800' : 'text-gray-800'}>
                    {point.irr.toFixed(1)}%
                  </span>
                </div>
              );
            })}
          </>
        ))}
      </div>

      {/* Legend */}
      <div className="flex items-center justify-center gap-4 mt-4">
        <span className="text-xs text-gray-500">Low IRR</span>
        <div className="flex gap-1">
          <div className="w-8 h-4 rounded" style={{ backgroundColor: '#ef4444' }}></div>
          <div className="w-8 h-4 rounded" style={{ backgroundColor: '#f87171' }}></div>
          <div className="w-8 h-4 rounded" style={{ backgroundColor: '#fb923c' }}></div>
          <div className="w-8 h-4 rounded" style={{ backgroundColor: '#fbbf24' }}></div>
          <div className="w-8 h-4 rounded" style={{ backgroundColor: '#86efac' }}></div>
          <div className="w-8 h-4 rounded" style={{ backgroundColor: '#22c55e' }}></div>
        </div>
        <span className="text-xs text-gray-500">High IRR</span>
      </div>
    </div>
  );
}

// Comparison Chart Component
function ScenarioComparisonChart({ scenarios }: { scenarios: ScenarioResult[] }) {
  const chartData = scenarios.map(s => ({
    name: s.name,
    irr: s.irr * 100,
    multiple: s.multiple,
    totalReturn: (s.totalCashFlow / s.pricePaid) * 100,
  }));

  const COLORS = ['#3b82f6', '#ef4444', '#22c55e'];

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <h2 className="text-lg font-semibold mb-4">Scenario Comparison</h2>
      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="name" />
          <YAxis yAxisId="left" tickFormatter={(v) => `${v}%`} />
          <YAxis yAxisId="right" orientation="right" tickFormatter={(v) => `${v}x`} />
          <Tooltip
            formatter={(value: number, name: string) => {
              if (name === 'irr') return [`${value.toFixed(1)}%`, 'IRR'];
              if (name === 'multiple') return [`${value.toFixed(2)}x`, 'Multiple'];
              return [`${value.toFixed(0)}%`, 'Total Return'];
            }}
          />
          <Legend />
          <Bar yAxisId="left" dataKey="irr" name="IRR (%)" fill="#3b82f6" />
          <Bar yAxisId="right" dataKey="multiple" name="Multiple (x)" fill="#8b5cf6" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

// Custom Scenario Form
function CustomScenarioForm({
  onAdd,
  baseAssumptions,
}: {
  onAdd: (scenario: ScenarioConfig) => void;
  baseAssumptions: typeof data.baseAssumptions;
}) {
  const [cdr, setCdr] = useState(baseAssumptions.pool_cdr * 100);
  const [cpr, setCpr] = useState(baseAssumptions.pool_cpr * 100);
  const [severity, setSeverity] = useState(baseAssumptions.loss_severity * 100);
  const [price, setPrice] = useState(98);

  const handleAdd = () => {
    onAdd({
      id: `custom-${Date.now()}`,
      name: 'Custom',
      description: 'User-defined scenario',
      cdr: cdr / 100,
      cpr: cpr / 100,
      lossSeverity: severity / 100,
      priceMultiplier: price / 100,
    });
    // Reset to base
    setCdr(baseAssumptions.pool_cdr * 100);
    setCpr(baseAssumptions.pool_cpr * 100);
    setSeverity(baseAssumptions.loss_severity * 100);
    setPrice(98);
  };

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <h2 className="text-lg font-semibold mb-4">Add Custom Scenario</h2>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div>
          <label className="text-sm font-medium text-gray-700 mb-1 block">CDR (%)</label>
          <input
            type="number"
            value={cdr.toFixed(1)}
            onChange={(e) => setCdr(parseFloat(e.target.value) || 0)}
            step={0.1}
            min={0}
            max={30}
            className="w-full px-3 py-2 border rounded"
          />
        </div>
        <div>
          <label className="text-sm font-medium text-gray-700 mb-1 block">CPR (%)</label>
          <input
            type="number"
            value={cpr.toFixed(1)}
            onChange={(e) => setCpr(parseFloat(e.target.value) || 0)}
            step={0.1}
            min={0}
            max={50}
            className="w-full px-3 py-2 border rounded"
          />
        </div>
        <div>
          <label className="text-sm font-medium text-gray-700 mb-1 block">Severity (%)</label>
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

// Main Scenarios Page
export function Scenarios() {
  const [scenarios, setScenarios] = useState<ScenarioConfig[]>(BASE_SCENARIOS);
  const [selectedScenarioId, setSelectedScenarioId] = useState<string>('base');

  // Calculate scenario results
  const scenarioResults = useMemo(() => {
    return scenarios.map(scenario => {
      const cashFlows = projectCashFlows({
        upb: data.summary.total_upb,
        wac: data.baseAssumptions.wac,
        wam: data.baseAssumptions.wam,
        cdr: scenario.cdr,
        cpr: scenario.cpr,
        lossSeverity: scenario.lossSeverity,
        recoveryLag: 6,
      });

      const pricePaid = data.summary.total_upb * scenario.priceMultiplier;
      const irr = calculateIRR(pricePaid, cashFlows.map(cf => cf.netCashFlow));
      const totalCashFlow = cashFlows.reduce((sum, cf) => sum + cf.netCashFlow, 0);
      const multiple = totalCashFlow / pricePaid;

      return {
        id: scenario.id,
        name: scenario.name,
        description: scenario.description,
        irr,
        totalCashFlow,
        multiple,
        pricePaid,
      };
    });
  }, [scenarios]);

  const selectedResult = scenarioResults.find(r => r.id === selectedScenarioId);

  const handleAddScenario = (scenario: ScenarioConfig) => {
    setScenarios([...scenarios, scenario]);
    setSelectedScenarioId(scenario.id);
  };

  return (
    <div className="space-y-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Scenario Analysis</h1>
        <p className="text-gray-600">Compare returns across different economic scenarios</p>
      </div>

      {/* Scenario Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {scenarioResults.map(result => {
          const scenario = scenarios.find(s => s.id === result.id)!;
          return (
            <ScenarioCard
              key={result.id}
              scenario={scenario}
              result={result}
              isSelected={result.id === selectedScenarioId}
              onSelect={() => setSelectedScenarioId(result.id)}
            />
          );
        })}
      </div>

      {/* Sensitivity Heatmap */}
      <SensitivityHeatmap
        baseCdr={data.baseAssumptions.pool_cdr}
        baseCpr={data.baseAssumptions.pool_cpr}
        upb={data.summary.total_upb}
        wac={data.baseAssumptions.wac}
        wam={data.baseAssumptions.wam}
        lossSeverity={data.baseAssumptions.loss_severity}
        priceMultiplier={0.98}
      />

      {/* Comparison Chart */}
      <ScenarioComparisonChart scenarios={scenarioResults} />

      {/* Custom Scenario Form */}
      <CustomScenarioForm
        onAdd={handleAddScenario}
        baseAssumptions={data.baseAssumptions}
      />

      {/* Selected Scenario Details */}
      {selectedResult && (
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold mb-4">Selected Scenario Details</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center p-4 bg-blue-50 rounded-lg">
              <p className="text-sm text-gray-600">IRR</p>
              <p className="text-2xl font-bold text-blue-600">{formatPercent(selectedResult.irr)}</p>
            </div>
            <div className="text-center p-4 bg-green-50 rounded-lg">
              <p className="text-sm text-gray-600">Multiple</p>
              <p className="text-2xl font-bold text-green-600">{selectedResult.multiple.toFixed(2)}x</p>
            </div>
            <div className="text-center p-4 bg-purple-50 rounded-lg">
              <p className="text-sm text-gray-600">Total CF</p>
              <p className="text-2xl font-bold text-purple-600">{formatCurrency(selectedResult.totalCashFlow)}</p>
            </div>
            <div className="text-center p-4 bg-yellow-50 rounded-lg">
              <p className="text-sm text-gray-600">Price Paid</p>
              <p className="text-2xl font-bold text-yellow-600">{formatCurrency(selectedResult.pricePaid)}</p>
            </div>
          </div>
          <p className="text-center text-gray-600 mt-4">{selectedResult.description}</p>
        </div>
      )}
    </div>
  );
}
