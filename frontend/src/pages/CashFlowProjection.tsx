// ============================================================================
// Cash Flow Projection Page (Part 2)
// Given purchase price and assumptions, project monthly cash flows and calculate IRR
// Also solve for price to achieve a target IRR
// ============================================================================

import { useState, useMemo } from 'react';
import { data } from '@/lib/data/loader';
import { InfoTooltip } from '@/components/ui/InfoTooltip';
import { projectCashFlows } from '@/lib/calculations/cashflow';
import { calculateIRR, solvePriceForTargetIRR, getIRRColor, getIRRStatus } from '@/lib/calculations/irr';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import type { MonthlyCashFlow } from '@/lib/types';

// Format helpers
function formatCurrency(value: number): string {
  if (value >= 1e9) return `$${(value / 1e9).toFixed(2)}B`;
  if (value >= 1e6) return `$${(value / 1e6).toFixed(2)}M`;
  if (value >= 1e3) return `$${(value / 1e3).toFixed(0)}K`;
  return `$${value.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
}

function formatPercent(value: number): string {
  return `${(value * 100).toFixed(2)}%`;
}

// Input Slider Component
function InputSlider({
  label,
  value,
  onChange,
  min,
  max,
  step,
  unit,
  tooltip,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  step: number;
  unit: string;
  tooltip: string;
}) {
  return (
    <div className="mb-4">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <label className="text-sm font-medium text-gray-700">{label}</label>
          <InfoTooltip content={tooltip} />
        </div>
        <div className="flex items-center gap-2">
          <input
            type="number"
            value={value}
            onChange={(e) => onChange(parseFloat(e.target.value) || 0)}
            step={step}
            min={min}
            max={max}
            className="w-24 px-2 py-1 border rounded text-right text-sm"
          />
          <span className="text-sm text-gray-500">{unit}</span>
        </div>
      </div>
      <input
        type="range"
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        min={min}
        max={max}
        step={step}
        className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
      />
      <div className="flex justify-between text-xs text-gray-400 mt-1">
        <span>{min}{unit}</span>
        <span>{max}{unit}</span>
      </div>
    </div>
  );
}

// IRR Gauge Component
function IRRGauge({ irr, targetIrr = 0.10 }: { irr: number; targetIrr?: number }) {
  const irrPct = irr * 100;
  const targetPct = targetIrr * 100;
  const color = getIRRColor(irr, targetIrr);
  const status = getIRRStatus(irr, targetIrr);

  // SVG parameters
  const radius = 70;
  const circumference = Math.PI * radius;
  const minIrr = -0.10;
  const maxIrr = 0.30;
  const normalizedIrr = Math.min(Math.max(irr, minIrr), maxIrr);
  const progress = (normalizedIrr - minIrr) / (maxIrr - minIrr);
  const strokeDashoffset = circumference * (1 - progress);

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold">IRR</h2>
        <InfoTooltip content="Internal Rate of Return - Annualized return on your investment" />
      </div>

      <div className="relative inline-block mx-auto">
        <svg width="180" height="110" viewBox="0 0 180 110">
          {/* Background arc */}
          <path
            d="M 20 100 A 70 70 0 0 1 160 100"
            fill="none"
            stroke="#e5e7eb"
            strokeWidth="12"
            strokeLinecap="round"
          />
          {/* Progress arc */}
          <path
            d="M 20 100 A 70 70 0 0 1 160 100"
            fill="none"
            stroke={irr >= targetIrr ? '#22c55e' : irr >= 0 ? '#fbbf24' : '#ef4444'}
            strokeWidth="12"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
          />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-end pb-2">
          <span className={`text-4xl font-bold ${color}`}>
            {irrPct.toFixed(1)}%
          </span>
          <span className="text-xs text-gray-500 mt-1">Annualized</span>
        </div>
      </div>

      <p className={`text-center mt-4 font-medium ${color}`}>
        {status} (Target: {targetPct.toFixed(0)}%)
      </p>
    </div>
  );
}

// Solve for Price Component
function SolveForPrice({
  cashFlows,
  targetIrr,
  setTargetIrr,
  upb,
}: {
  cashFlows: MonthlyCashFlow[];
  targetIrr: number;
  setTargetIrr: (v: number) => void;
  upb: number;
}) {
  const solvedPrice = useMemo(() => {
    const cfArray = cashFlows.map(cf => cf.netCashFlow);
    const price = solvePriceForTargetIRR(targetIrr, cfArray);
    return price;
  }, [cashFlows, targetIrr]);

  const pricePercent = (solvedPrice / upb) * 100;

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold">Solve for Price</h2>
        <InfoTooltip content="Calculate the purchase price needed to achieve your target IRR" />
      </div>

      <div className="mb-4">
        <label className="text-sm font-medium text-gray-700 mb-2 block">
          Target IRR
        </label>
        <input
          type="number"
          value={(targetIrr * 100).toFixed(1)}
          onChange={(e) => setTargetIrr((parseFloat(e.target.value) || 0) / 100)}
          step={0.1}
          className="w-full px-3 py-2 border rounded"
        />
        <p className="text-xs text-gray-500 mt-1">Enter your target annual IRR (%)</p>
      </div>

      <div className="bg-gray-50 rounded-lg p-4">
        <p className="text-sm text-gray-600">Price for {formatPercent(targetIrr)} IRR:</p>
        <p className="text-2xl font-bold text-blue-600 mt-1">
          {formatPercent(solvedPrice / upb)}
        </p>
        <p className="text-sm text-gray-500">
          {formatCurrency(solvedPrice)} of {formatCurrency(upb)} UPB
        </p>
      </div>
    </div>
  );
}

// Cash Flow Chart Component
function CashFlowChart({ cashFlows }: { cashFlows: MonthlyCashFlow[] }) {
  const chartData = cashFlows.map(cf => ({
    month: cf.month,
    principal: cf.scheduledPrincipal / 1e6,
    interest: cf.scheduledInterest / 1e6,
    prepayment: cf.prepayment / 1e6,
    recovery: cf.recovery / 1e6,
    default: -cf.defaultPrincipal / 1e6,
  }));

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <h2 className="text-lg font-semibold mb-4">Projected Cash Flows</h2>
      <ResponsiveContainer width="100%" height={350}>
        <AreaChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis
            dataKey="month"
            label={{ value: 'Month', position: 'insideBottom', offset: -5 }}
          />
          <YAxis tickFormatter={(v) => `$${v.toFixed(0)}M`} />
          <Tooltip formatter={(value?: number) => value !== undefined ? [`$${value.toFixed(2)}M`, ''] : ['', '']} />
          <Legend />
          <Area type="monotone" dataKey="principal" stackId="1" stroke="#3b82f6" fill="#93c5fd" name="Principal" />
          <Area type="monotone" dataKey="interest" stackId="1" stroke="#22c55e" fill="#86efac" name="Interest" />
          <Area type="monotone" dataKey="prepayment" stackId="1" stroke="#8b5cf6" fill="#c4b5fd" name="Prepayment" />
          <Area type="monotone" dataKey="recovery" stackId="1" stroke="#f59e0b" fill="#fcd34d" name="Recovery" />
          <Area type="monotone" dataKey="default" stroke="#ef4444" fill="#fca5a5" name="Defaults" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

// Cash Flow Table Component
function CashFlowTable({ cashFlows, showAll, onToggle }: { cashFlows: MonthlyCashFlow[]; showAll: boolean; onToggle: () => void }) {
  const displayFlows = showAll ? cashFlows : cashFlows.slice(0, 12);

  const summary = useMemo(() => {
    const totalPrincipal = cashFlows.reduce((sum, cf) => sum + cf.scheduledPrincipal, 0);
    const totalInterest = cashFlows.reduce((sum, cf) => sum + cf.scheduledInterest, 0);
    const totalPrepayment = cashFlows.reduce((sum, cf) => sum + cf.prepayment, 0);
    const totalDefault = cashFlows.reduce((sum, cf) => sum + cf.defaultPrincipal, 0);
    const totalRecovery = cashFlows.reduce((sum, cf) => sum + cf.recovery, 0);
    const totalCashFlow = cashFlows.reduce((sum, cf) => sum + cf.netCashFlow, 0);

    return { totalPrincipal, totalInterest, totalPrepayment, totalDefault, totalRecovery, totalCashFlow };
  }, [cashFlows]);

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-lg font-semibold">Cash Flow Detail</h2>
        <button
          onClick={onToggle}
          className="text-sm text-blue-600 hover:text-blue-800"
        >
          {showAll ? 'Show Less' : `Show All ${cashFlows.length} Months`}
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b">
              <th className="text-left py-2">Month</th>
              <th className="text-right py-2">Beg Balance</th>
              <th className="text-right py-2">Principal</th>
              <th className="text-right py-2">Interest</th>
              <th className="text-right py-2">Prepay</th>
              <th className="text-right py-2">Defaults</th>
              <th className="text-right py-2">Recov</th>
              <th className="text-right py-2">Net CF</th>
            </tr>
          </thead>
          <tbody>
            {displayFlows.map((cf) => (
              <tr key={cf.month} className="border-b hover:bg-gray-50">
                <td className="py-2">{cf.month}</td>
                <td className="text-right">{formatCurrency(cf.beginningBalance)}</td>
                <td className="text-right">{formatCurrency(cf.scheduledPrincipal)}</td>
                <td className="text-right">{formatCurrency(cf.scheduledInterest)}</td>
                <td className="text-right">{formatCurrency(cf.prepayment)}</td>
                <td className="text-right text-red-600">{formatCurrency(cf.defaultPrincipal)}</td>
                <td className="text-right text-green-600">{formatCurrency(cf.recovery)}</td>
                <td className="text-right font-medium">{formatCurrency(cf.netCashFlow)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t-2 font-semibold">
              <td className="py-2">TOTAL</td>
              <td className="text-right">-</td>
              <td className="text-right">{formatCurrency(summary.totalPrincipal)}</td>
              <td className="text-right">{formatCurrency(summary.totalInterest)}</td>
              <td className="text-right">{formatCurrency(summary.totalPrepayment)}</td>
              <td className="text-right text-red-600">{formatCurrency(summary.totalDefault)}</td>
              <td className="text-right text-green-600">{formatCurrency(summary.totalRecovery)}</td>
              <td className="text-right">{formatCurrency(summary.totalCashFlow)}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}

// Main Cash Flow Projection Page
export function CashFlowProjection() {
  // State for inputs
  const [vintage, setVintage] = useState('2018Q1');
  const [price, setPrice] = useState(95.0);
  const [cdr, setCdr] = useState(data.baseAssumptions.pool_cdr);
  const [cpr, setCpr] = useState(data.baseAssumptions.pool_cpr);
  const [severity, setSeverity] = useState(data.baseAssumptions.loss_severity);
  const [lag, setLag] = useState(6);
  const [targetIrr, setTargetIrr] = useState(0.10);
  const [showAllCashFlows, setShowAllCashFlows] = useState(false);

  // Get vintage data
  const vintageData = useMemo(() => {
    return data.baseAssumptions.by_vintage.find(v => v.vintage === vintage) || data.baseAssumptions.by_vintage[0];
  }, [vintage]);

  // Project cash flows
  const cashFlows = useMemo(() => {
    return projectCashFlows({
      upb: vintageData.upb,
      wac: vintageData.wac,
      wam: vintageData.wam,
      cdr,
      cpr,
      lossSeverity: severity,
      recoveryLag: lag,
    });
  }, [vintageData, cdr, cpr, severity, lag]);

  // Calculate IRR
  const irr = useMemo(() => {
    const purchasePrice = (price / 100) * vintageData.upb;
    const cfArray = cashFlows.map(cf => cf.netCashFlow);
    return calculateIRR(purchasePrice, cfArray);
  }, [price, vintageData.upb, cashFlows]);

  // Available vintages
  const vintageOptions = data.baseAssumptions.by_vintage.map(v => v.vintage);

  return (
    <div className="space-y-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Cash Flow Projection</h1>
        <p className="text-gray-600">Project monthly cash flows and calculate IRR based on purchase price and assumptions</p>
      </div>

      {/* Input Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Projection Assumptions */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold mb-4">Projection Assumptions</h2>

          <div className="mb-4">
            <label className="text-sm font-medium text-gray-700 mb-2 block">
              Vintage
            </label>
            <select
              value={vintage}
              onChange={(e) => setVintage(e.target.value)}
              className="w-full px-3 py-2 border rounded"
            >
              {vintageOptions.map(v => (
                <option key={v} value={v}>{v}</option>
              ))}
            </select>
            <p className="text-xs text-gray-500 mt-1">UPB: {formatCurrency(vintageData.upb)}</p>
          </div>

          <InputSlider
            label="Purchase Price"
            value={price}
            onChange={setPrice}
            min={50}
            max={110}
            step={0.5}
            unit="%"
            tooltip="Price paid as % of UPB. 95% means paying $0.95 per $1.00 of loan balance"
          />

          <InputSlider
            label="Annual CDR"
            value={cdr * 100}
            onChange={(v) => setCdr(v / 100)}
            min={1}
            max={30}
            step={0.1}
            unit="%"
            tooltip="Constant Default Rate - Annual rate at which loans default"
          />

          <InputSlider
            label="Annual CPR"
            value={cpr * 100}
            onChange={(v) => setCpr(v / 100)}
            min={5}
            max={40}
            step={0.5}
            unit="%"
            tooltip="Constant Prepayment Rate - Annual rate at which loans prepay"
          />

          <InputSlider
            label="Loss Severity"
            value={severity * 100}
            onChange={(v) => setSeverity(v / 100)}
            min={30}
            max={95}
            step={1}
            unit="%"
            tooltip="% of defaulted principal lost after recovery. 70% severity = 30% recovery"
          />

          <InputSlider
            label="Recovery Lag"
            value={lag}
            onChange={setLag}
            min={0}
            max={18}
            step={1}
            unit="mo"
            tooltip="Months between default and receiving recovery proceeds"
          />
        </div>

        {/* IRR Gauge */}
        <IRRGauge irr={irr} targetIrr={0.10} />

        {/* Solve for Price */}
        <SolveForPrice
          cashFlows={cashFlows}
          targetIrr={targetIrr}
          setTargetIrr={setTargetIrr}
          upb={vintageData.upb}
        />
      </div>

      {/* Cash Flow Chart */}
      <CashFlowChart cashFlows={cashFlows} />

      {/* Cash Flow Table */}
      <CashFlowTable
        cashFlows={cashFlows}
        showAll={showAllCashFlows}
        onToggle={() => setShowAllCashFlows(!showAllCashFlows)}
      />
    </div>
  );
}
