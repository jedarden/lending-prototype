// ============================================================================
// Scenario Analysis Page
// Full scenario management, comparison, and sensitivity analysis
// ============================================================================

import { useState, useMemo, useEffect, lazy, Suspense } from 'react';
import { useSearchParams } from 'react-router-dom';
import { projectCashFlows } from '../lib/calculations/cashflow';
import { calculateIRR } from '../lib/calculations/irr';
import { baseAssumptions } from '../lib/data/loader';
import { ScenarioManager } from '../components/scenarios/ScenarioManager';
import { SliderTextInput } from '../components/ui/SliderTextInput';
import { VintageTypeahead } from '../components/ui/VintageTypeahead';
import { getScenarioTemplates } from '../lib/data/scenarios';
import { useSelectedScenarios } from '../hooks/useSelectedScenarios';
import { ScenarioAnalysisLoader } from '../components/ui/LoadingSkeleton';
import { useDataLoading } from '../hooks/useDataLoading';
import { useAnalytics } from '../hooks/useAnalytics';

// Lazy load heavy chart components (Recharts)
const IRRByScenarioChart = lazy(() => import('../components/analytics/IRRByScenarioChart').then(m => ({ default: m.IRRByScenarioChart })));
const CumulativeCashFlowChart = lazy(() => import('../components/analytics/CumulativeCashFlowChart').then(m => ({ default: m.CumulativeCashFlowChart })));
const SensitivityHeatmap = lazy(() => import('../components/scenarios/SensitivityHeatmap').then(m => ({ default: m.SensitivityHeatmap })));

// Loading fallback for charts
function ChartLoadingFallback() {
  return (
    <div className="bg-white rounded-lg shadow p-4 sm:p-6">
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-blue-600 border-r-transparent"></div>
          <p className="mt-2 text-sm text-gray-600">Loading chart...</p>
        </div>
      </div>
    </div>
  );
}

export function ScenarioAnalysis() {
  const isLoading = useDataLoading(300);
  const { trackEvent } = useAnalytics(); // Track page views and interactions
  const [searchParams, setSearchParams] = useSearchParams();

  // Portfolio parameters from base assumptions or URL
  const [upb, setUPB] = useState(() => {
    const upbParam = searchParams.get('upb');
    return upbParam ? parseFloat(upbParam) : 1000000;
  });
  const [wac, setWAC] = useState(() => {
    const wacParam = searchParams.get('wac');
    return wacParam ? parseFloat(wacParam) : baseAssumptions.wac * 100;
  });
  const [wam, setWAM] = useState(() => {
    const wamParam = searchParams.get('wam');
    return wamParam ? parseInt(wamParam) : baseAssumptions.wam;
  });
  const [price, setPrice] = useState(() => {
    const priceParam = searchParams.get('price');
    return priceParam ? parseFloat(priceParam) : 95;
  });
  const [targetIRR, setTargetIRR] = useState(() => {
    const irrParam = searchParams.get('targetIRR');
    return irrParam ? parseFloat(irrParam) : 10;
  });

  // Vintage selection state
  const [selectedVintage, setSelectedVintage] = useState(() => searchParams.get('vintage') || '');

  // Get list of available vintages
  const availableVintages = useMemo(() =>
    baseAssumptions.by_vintage.map(v => v.vintage),
    []
  );

  // Handle vintage selection - populate parameters from vintage data
  const handleVintageSelect = (vintage: string) => {
    setSelectedVintage(vintage);

    if (!vintage) {
      // Reset to pool-level defaults when "Manual Input" is selected
      setUPB(1000000);
      setWAC(baseAssumptions.wac * 100);
      setWAM(baseAssumptions.wam);
      return;
    }

    // Find vintage data and populate parameters
    const vintageData = baseAssumptions.by_vintage.find(v => v.vintage === vintage);
    if (vintageData) {
      setUPB(vintageData.upb);
      setWAC(vintageData.wac * 100); // Convert to percentage
      setWAM(vintageData.wam);
    }
  };

  // Get selected scenarios from ScenarioManager (via shared localStorage)
  const selectedScenarios = useSelectedScenarios();

  // Calculate IRR for each selected scenario (must be before early return to satisfy Rules of Hooks)
  const scenariosWithIRR = useMemo(() => {
    return selectedScenarios.map(scenario => {
      const cashFlows = projectCashFlows({
        upb,
        wac: wac / 100, // Convert percentage to decimal
        wam,
        cdr: scenario.cdr / 100,
        cpr: scenario.cpr / 100,
        lossSeverity: scenario.lossSeverity,
        recoveryLag: scenario.recoveryLag,
      });

      const purchasePrice = upb * (price / 100);
      const cashFlowArray = cashFlows.map(cf => cf.netCashFlow);
      const irrDecimal = calculateIRR(purchasePrice, cashFlowArray);
      const irrPercent = irrDecimal * 100;

      return {
        ...scenario,
        price: price / 100, // Store as decimal
        irr: irrPercent,
      };
    });
  }, [selectedScenarios, upb, wac, wam, price]);

  // Base scenario for sensitivity heatmap (use first template)
  const templates = getScenarioTemplates();
  const baseScenario = templates[0]; // "Base" scenario

  // Update URL when state changes
  useEffect(() => {
    const params = new URLSearchParams();

    if (selectedVintage) {
      params.set('vintage', selectedVintage);
    }
    if (upb !== 1000000) {
      params.set('upb', upb.toString());
    }
    if (wac !== baseAssumptions.wac * 100) {
      params.set('wac', wac.toString());
    }
    if (wam !== baseAssumptions.wam) {
      params.set('wam', wam.toString());
    }
    if (price !== 95) {
      params.set('price', price.toString());
    }
    if (targetIRR !== 10) {
      params.set('targetIRR', targetIRR.toString());
    }
    if (selectedScenarios.length > 0) {
      const scenarioIds = selectedScenarios.map(s => s.id).join(',');
      params.set('selected', scenarioIds);
    }

    setSearchParams(params, { replace: true });
  }, [selectedVintage, upb, wac, wam, price, targetIRR, selectedScenarios, setSearchParams]);

  // Track when scenarios are loaded (using useEffect for side effects)
  // Create stable scenario IDs for dependency checking
  const scenarioIds = useMemo(
    () => selectedScenarios.map(s => s.id).join(','),
    [selectedScenarios]
  );

  useEffect(() => {
    if (selectedScenarios.length > 0) {
      trackEvent('scenarios_loaded', {
        scenario_count: selectedScenarios.length,
        scenario_names: selectedScenarios.map(s => s.name),
      });
    }
  }, [scenarioIds, selectedScenarios.length, trackEvent]); // Track when scenarios change

  // Early return for loading state (must come AFTER all hooks)
  if (isLoading) {
    return <ScenarioAnalysisLoader />;
  }

  return (
    <div className="p-4 sm:p-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-gray-900">Scenario Analysis</h1>
        <p className="text-sm sm:text-base text-gray-600">
          Model multiple scenarios, run stress tests, and analyze sensitivity
        </p>
      </div>

      {/* Portfolio Parameters */}
      <div className="bg-white rounded-lg shadow p-4 sm:p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Portfolio Parameters</h2>

        {/* Vintage Selection */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Import Vintage Parameters (Optional)
          </label>
          <VintageTypeahead
            vintages={availableVintages}
            value={selectedVintage}
            onChange={handleVintageSelect}
            placeholder="Search vintage (e.g., 2015Q3) or use manual input..."
          />
          <div className="text-xs text-gray-500 mt-1">
            {selectedVintage
              ? `Using parameters from ${selectedVintage} vintage`
              : 'Manual input mode - adjust parameters below'}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <SliderTextInput
            label="UPB (Portfolio Size)"
            value={upb}
            onChange={setUPB}
            min={10000}
            max={10000000}
            step={10000}
            format={(v) => {
              if (v >= 1e6) return `$${(v / 1e6).toFixed(1)}M`;
              if (v >= 1e3) return `$${(v / 1e3).toFixed(0)}K`;
              return `$${v.toLocaleString()}`;
            }}
          />

          <SliderTextInput
            label="WAC (Weighted Avg Coupon)"
            value={wac}
            onChange={setWAC}
            min={5}
            max={25}
            step={0.25}
            format={(v) => `${v.toFixed(2)}%`}
          />

          <SliderTextInput
            label="WAM (Weighted Avg Maturity)"
            value={wam}
            onChange={setWAM}
            min={12}
            max={60}
            step={1}
            format={(v) => `${Math.round(v)} months`}
          />

          <SliderTextInput
            label="Purchase Price"
            value={price}
            onChange={setPrice}
            min={50}
            max={110}
            step={0.5}
            format={(v) => `${v.toFixed(1)}% of UPB`}
          />

          <SliderTextInput
            label="Target IRR"
            value={targetIRR}
            onChange={setTargetIRR}
            min={0}
            max={30}
            step={0.5}
            format={(v) => `${v.toFixed(1)}%`}
          />
        </div>
      </div>

      {/* Unified Scenario Manager with Comparison */}
      <ScenarioManager
        scenariosWithIRR={scenariosWithIRR}
        targetIRR={targetIRR / 100} // Convert to decimal
      />

      {/* IRR by Scenario Bar Chart */}
      {scenariosWithIRR.length > 0 && (
        <Suspense fallback={<ChartLoadingFallback />}>
          <IRRByScenarioChart
            scenarios={scenariosWithIRR}
            targetIRR={targetIRR / 100}
          />
        </Suspense>
      )}

      {/* Cumulative Cash Flow Chart */}
      {scenariosWithIRR.length > 0 && (
        <Suspense fallback={<ChartLoadingFallback />}>
          <CumulativeCashFlowChart
            scenarios={scenariosWithIRR}
            upb={upb}
            wac={wac / 100} // Convert to decimal
            wam={wam}
          />
        </Suspense>
      )}

      {/* Sensitivity Heatmap */}
      <Suspense fallback={<ChartLoadingFallback />}>
        <SensitivityHeatmap
          params={{
            price,
            upb,
            wac,
            wam,
            lossSeverity: baseScenario.lossSeverity * 100, // Convert to percentage
            recoveryLag: baseScenario.recoveryLag,
          }}
          targetIRR={targetIRR / 100} // Convert to decimal
          baseCDR={baseScenario.cdr}
          baseCPR={baseScenario.cpr}
        />
      </Suspense>
    </div>
  );
}
