import { useState, useMemo } from 'react';
import { projectCashFlows } from '../lib/calculations/cashflow';
import { calculateIRR } from '../lib/calculations/irr';
import type { SensitivityPoint } from '../lib/types';

interface ScenarioConfig {
  id: string;
  name: string;
  description: string;
  cdr: number;
  cpr: number;
  lossSeverity: number;
  price: number;
}

const defaultScenarios: ScenarioConfig[] = [
  {
    id: 'base',
    name: 'Base Case',
    description: 'Historical average performance',
    cdr: 10,
    cpr: 12,
    lossSeverity: 40,
    price: 95
  },
  {
    id: 'stress',
    name: 'Stress Case',
    description: 'Elevated defaults, reduced prepayments',
    cdr: 18,
    cpr: 8,
    lossSeverity: 50,
    price: 95
  },
  {
    id: 'upside',
    name: 'Upside Case',
    description: 'Lower defaults, higher prepayments',
    cdr: 6,
    cpr: 18,
    lossSeverity: 35,
    price: 95
  }
];

export function ScenarioAnalysis() {
  const [scenarios, setScenarios] = useState<ScenarioConfig[]>(defaultScenarios);
  const [upb, setUPB] = useState(1000000);
  const [wac, setWAC] = useState(12.5);
  const [wam, setWAM] = useState(36);
  const [sensitivityRange, setSensitivityRange] = useState(10);

  const results = useMemo(() => {
    return scenarios.map(scenario => {
      const cashFlows = projectCashFlows({
        upb,
        wac: wac / 100,
        wam,
        cdr: scenario.cdr / 100,
        cpr: scenario.cpr / 100,
        lossSeverity: scenario.lossSeverity / 100,
        recoveryLag: 6
      });

      const purchasePrice = upb * (scenario.price / 100);
      const cashFlowArray = cashFlows.map(cf => cf.netCashFlow);
      const irr = calculateIRR(purchasePrice, cashFlowArray);

      return {
        ...scenario,
        irr: irr * 100
      };
    });
  }, [scenarios, upb, wac, wam]);

  const sensitivityData = useMemo(() => {
    const points: SensitivityPoint[] = [];
    const baseScenario = scenarios[0];

    for (let cdrDelta = -sensitivityRange; cdrDelta <= sensitivityRange; cdrDelta += 2) {
      for (let cprDelta = -sensitivityRange; cprDelta <= sensitivityRange; cprDelta += 2) {
        const cdr = Math.max(0, (baseScenario.cdr + cdrDelta) / 100);
        const cpr = Math.max(0, (baseScenario.cpr + cprDelta) / 100);

        const cashFlows = projectCashFlows({
          upb,
          wac: wac / 100,
          wam,
          cdr,
          cpr,
          lossSeverity: baseScenario.lossSeverity / 100,
          recoveryLag: 6
        });

        const purchasePrice = upb * (baseScenario.price / 100);
        const cashFlowArray = cashFlows.map(cf => cf.netCashFlow);
        const irr = calculateIRR(purchasePrice, cashFlowArray);

        points.push({
          cdr: baseScenario.cdr + cdrDelta,
          cpr: baseScenario.cpr + cprDelta,
          irr: irr * 100
        });
      }
    }

    return points;
  }, [scenarios, upb, wac, wam, sensitivityRange]);

  const updateScenario = (id: string, field: keyof ScenarioConfig, value: number) => {
    setScenarios(prev => prev.map(s => s.id === id ? { ...s, [field]: value } : s));
  };

  return (
    <div className="p-4 sm:p-6 space-y-4 sm:space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-gray-900">Scenario Analysis</h1>
        <p className="text-sm sm:text-base text-gray-600">Compare returns across different assumptions</p>
      </div>

      {/* Portfolio Parameters */}
      <div className="bg-white rounded-lg border border-gray-200 p-4">
        <h2 className="font-semibold text-gray-900 mb-4 text-sm sm:text-base">Portfolio Parameters</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 sm:gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">UPB</label>
            <input
              type="range"
              min={100000}
              max={10000000}
              step={100000}
              value={upb}
              onChange={(e) => setUPB(Number(e.target.value))}
              className="w-full"
            />
            <div className="text-sm text-gray-600 mt-1">${(upb / 1e6).toFixed(2)}M</div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">WAC</label>
            <input
              type="range"
              min={5}
              max={25}
              step={0.25}
              value={wac}
              onChange={(e) => setWAC(Number(e.target.value))}
              className="w-full"
            />
            <div className="text-sm text-gray-600 mt-1">{wac}%</div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">WAM</label>
            <input
              type="range"
              min={12}
              max={60}
              step={1}
              value={wam}
              onChange={(e) => setWAM(Number(e.target.value))}
              className="w-full"
            />
            <div className="text-sm text-gray-600 mt-1">{wam} months</div>
          </div>
        </div>
      </div>

      {/* Scenario Comparison */}
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <div className="px-4 py-3 border-b border-gray-200">
          <h2 className="font-semibold text-gray-900">Scenario Comparison</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left font-medium text-gray-600">Scenario</th>
                <th className="px-4 py-3 text-center font-medium text-gray-600">CDR</th>
                <th className="px-4 py-3 text-center font-medium text-gray-600">CPR</th>
                <th className="px-4 py-3 text-center font-medium text-gray-600">Loss Severity</th>
                <th className="px-4 py-3 text-center font-medium text-gray-600">Price</th>
                <th className="px-4 py-3 text-right font-medium text-gray-600">IRR</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {results.map((result) => (
                <tr key={result.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <div>
                      <div className="font-medium text-gray-900">{result.name}</div>
                      <div className="text-xs text-gray-500">{result.description}</div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <input
                      type="number"
                      value={result.cdr}
                      onChange={(e) => updateScenario(result.id, 'cdr', Number(e.target.value))}
                      step={0.5}
                      min={0}
                      max={30}
                      className="w-16 px-2 py-1 border rounded text-center"
                    />
                  </td>
                  <td className="px-4 py-3">
                    <input
                      type="number"
                      value={result.cpr}
                      onChange={(e) => updateScenario(result.id, 'cpr', Number(e.target.value))}
                      step={0.5}
                      min={0}
                      max={30}
                      className="w-16 px-2 py-1 border rounded text-center"
                    />
                  </td>
                  <td className="px-4 py-3">
                    <input
                      type="number"
                      value={result.lossSeverity}
                      onChange={(e) => updateScenario(result.id, 'lossSeverity', Number(e.target.value))}
                      step={5}
                      min={0}
                      max={100}
                      className="w-16 px-2 py-1 border rounded text-center"
                    />
                  </td>
                  <td className="px-4 py-3">
                    <input
                      type="number"
                      value={result.price}
                      onChange={(e) => updateScenario(result.id, 'price', Number(e.target.value))}
                      step={0.5}
                      min={50}
                      max={110}
                      className="w-16 px-2 py-1 border rounded text-center"
                    />
                  </td>
                  <td className="px-4 py-3 text-right font-bold">
                    <span className={result.irr > 10 ? 'text-green-600' : result.irr > 5 ? 'text-yellow-600' : 'text-red-600'}>
                      {result.irr.toFixed(2)}%
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Sensitivity Heatmap */}
      <div className="bg-white rounded-lg border border-gray-200 p-4">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-gray-900">IRR Sensitivity to CDR/CPR</h2>
          <div className="flex items-center gap-2">
            <label className="text-sm text-gray-600">Range:</label>
            <select
              value={sensitivityRange}
              onChange={(e) => setSensitivityRange(Number(e.target.value))}
              className="border rounded px-2 py-1 text-sm"
            >
              <option value={5}>±5%</option>
              <option value={10}>±10%</option>
              <option value={15}>±15%</option>
            </select>
          </div>
        </div>

        <SensitivityHeatmap data={sensitivityData} baseCDR={scenarios[0].cdr} baseCPR={scenarios[0].cpr} />
      </div>

      {/* Custom Scenario */}
      <div className="bg-white rounded-lg border border-gray-200 p-4">
        <h2 className="font-semibold text-gray-900 mb-4">Add Custom Scenario</h2>
        <button
          onClick={() => {
            const newId = 'custom-' + Date.now();
            setScenarios([...scenarios, {
              id: newId,
              name: 'Custom Scenario',
              description: 'User-defined scenario',
              cdr: 10,
              cpr: 12,
              lossSeverity: 40,
              price: 95
            }]);
          }}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          + Add Custom Scenario
        </button>
      </div>
    </div>
  );
}

function SensitivityHeatmap({ data, baseCDR, baseCPR }: {
  data: SensitivityPoint[];
  baseCDR: number;
  baseCPR: number;
}) {
  // Find min/max IRR for color scaling
  const irrValues = data.map(d => d.irr);
  const minIRR = Math.min(...irrValues);
  const maxIRR = Math.max(...irrValues);

  // Get unique CDR and CPR values
  const cdrValues = [...new Set(data.map(d => d.cdr))].sort((a, b) => a - b);
  const cprValues = [...new Set(data.map(d => d.cpr))].sort((a, b) => a - b);

  const getColor = (irr: number) => {
    const normalized = (irr - minIRR) / (maxIRR - minIRR || 1);
    if (normalized < 0.5) {
      const red = Math.round(255 * (1 - normalized * 2));
      const green = Math.round(255 * normalized * 2);
      return `rgb(${red}, ${green}, 0)`;
    } else {
      const green = Math.round(255 * (1 - (normalized - 0.5) * 2));
      const blue = Math.round(255 * (normalized - 0.5) * 2);
      return `rgb(0, ${green}, ${blue})`;
    }
  };

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-xs">
        <thead>
          <tr>
            <th className="px-2 py-1 text-left font-medium text-gray-600">CDR \ CPR</th>
            {cprValues.map(cpr => (
              <th key={cpr} className="px-2 py-1 text-center font-medium text-gray-600 min-w-[50px]">
                {cpr}%
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {cdrValues.map(cdr => (
            <tr key={cdr}>
              <td className="px-2 py-1 font-medium text-gray-700">{cdr}%</td>
              {cprValues.map(cpr => {
                const point = data.find(d => d.cdr === cdr && d.cpr === cpr);
                if (!point) return <td key={cpr} className="px-1 py-1 bg-gray-100" />;

                const isBase = cdr === baseCDR && cpr === baseCPR;

                return (
                  <td
                    key={cpr}
                    className={`px-1 py-1 text-center text-white relative ${isBase ? 'ring-2 ring-black' : ''}`}
                    style={{ backgroundColor: getColor(point.irr) }}
                    title={`CDR: ${cdr}%, CPR: ${cpr}%, IRR: ${point.irr.toFixed(2)}%`}
                  >
                    <div className="font-bold">{point.irr.toFixed(1)}</div>
                    {isBase && (
                      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                        <div className="w-3 h-3 bg-black rounded-full opacity-30" />
                      </div>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>

      {/* Legend */}
      <div className="flex items-center justify-center gap-2 mt-4 text-xs text-gray-600">
        <span>Low IRR ({minIRR.toFixed(1)}%)</span>
        <div className="w-32 h-3 rounded" style={{
          background: `linear-gradient(to right, ${getColor(minIRR)}, ${getColor((minIRR + maxIRR) / 2)}, ${getColor(maxIRR)})`
        }} />
        <span>High IRR ({maxIRR.toFixed(1)}%)</span>
      </div>

      {/* Base case indicator */}
      <div className="text-center text-xs text-gray-500 mt-2">
        Black dot indicates base case ({baseCDR}% CDR, {baseCPR}% CPR)
      </div>
    </div>
  );
}
