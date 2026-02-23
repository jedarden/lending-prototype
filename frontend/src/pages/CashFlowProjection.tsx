import { useState, useMemo } from 'react';
import { projectCashFlows, calculateCashFlowSummary } from '../lib/calculations/cashflow';
import { calculateIRR, solvePrice } from '../lib/calculations/irr';
import { data } from '@/lib/data/loader';
import type { CashFlowInput } from '../lib/types';
import { InfoTooltip } from '@/components/ui/InfoTooltip';
import { CashFlowProjectionLoader } from '@/components/ui/LoadingSkeleton';
import { useDataLoading } from '@/hooks/useDataLoading';
import { useAnalytics } from '@/hooks/useAnalytics';
import { CashFlowChart } from '@/components/cashflow/CashFlowChart';
import { VintageTypeahead } from '@/components/ui/VintageTypeahead';

const defaultInput: CashFlowInput = {
  upb: 1000000,
  wac: 0.1250,
  wam: 36,
  cdr: 0.10,
  cpr: 0.12,
  lossSeverity: 0.40,
  recoveryLag: 6
};

// Sortable field types for the inline cash flow table
type SortField = 'month' | 'beginningBalance' | 'scheduledPrincipal' | 'scheduledInterest' | 'prepayment' | 'defaultPrincipal' | 'recovery' | 'netCashFlow';

// Sort icon component
function SortIcon({ direction }: { direction: 'asc' | 'desc' | null }) {
  return (
    <div className="inline-flex flex-col gap-0 -my-1 ml-1">
      <svg
        className={`w-3 h-3 ${direction === 'asc' ? 'text-blue-600' : 'text-gray-400'}`}
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 15l7-7 7 7" />
      </svg>
      <svg
        className={`w-3 h-3 ${direction === 'desc' ? 'text-blue-600' : 'text-gray-400'}`}
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M19 9l-7 7-7-7" />
      </svg>
    </div>
  );
}

export function CashFlowProjection() {
  const isLoading = useDataLoading(300);
  const { trackEvent } = useAnalytics(); // Track page views and interactions
  const [selectedVintage, setSelectedVintage] = useState<string>('');
  const [input, setInput] = useState<CashFlowInput>(defaultInput);
  const [pricePercent, setPricePercent] = useState(95);
  const [targetIRR, setTargetIRR] = useState(12);
  const [viewMode, setViewMode] = useState<'table' | 'chart'>('table');
  const [sortField, setSortField] = useState<SortField>('month');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');

  // Get available vintages from stratification data
  const vintages = useMemo(() => {
    return data.stratifications.vintage.map(v => v.segment).sort();
  }, []);

  // Calculate all derived values (must be before early return to satisfy Rules of Hooks)
  const cashFlows = useMemo(() => projectCashFlows(input), [input]);
  const summary = useMemo(() => calculateCashFlowSummary(cashFlows), [cashFlows]);

  const purchasePrice = input.upb * (pricePercent / 100);
  const cashFlowArray = cashFlows.map(cf => cf.netCashFlow);

  const irr = useMemo(() => {
    return calculateIRR(purchasePrice, cashFlowArray);
  }, [purchasePrice, cashFlowArray]);

  const priceForTargetIRR = useMemo(() => {
    const annualTarget = targetIRR / 100;
    return solvePrice(annualTarget, cashFlowArray);
  }, [targetIRR, cashFlowArray]);

  const totalCashFlow = summary.totalCashFlow;
  const totalReturn = ((totalCashFlow - purchasePrice) / purchasePrice) * 100;

  // Sort cash flows for table display
  const sortedCashFlows = useMemo(() => {
    return [...cashFlows].sort((a, b) => {
      const aVal = a[sortField];
      const bVal = b[sortField];
      const cmp = aVal - bVal;
      return sortDirection === 'asc' ? cmp : -cmp;
    });
  }, [cashFlows, sortField, sortDirection]);

  // Handle column header click for sorting
  const handleSort = (field: SortField) => {
    if (sortField === field) {
      // Toggle direction if clicking same field
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      // Set new field and default to asc for month, desc for others
      setSortField(field);
      setSortDirection(field === 'month' ? 'asc' : 'desc');
    }
  };

  // Early return for loading state (must come AFTER all hooks)
  if (isLoading) {
    return <CashFlowProjectionLoader />;
  }

  // Handle vintage selection
  const handleVintageChange = (vintage: string) => {
    setSelectedVintage(vintage);

    // Track vintage selection
    trackEvent('vintage_selected', {
      vintage: vintage || 'manual',
      has_data: !!vintage,
    });

    if (!vintage) {
      // Reset to default if no vintage selected
      setInput(defaultInput);
      return;
    }

    // Find vintage data
    const vintageStrat = data.stratifications.vintage.find(v => v.segment === vintage);
    const vintageCurve = data.performance.vintageCurves[vintage];
    const vintageAssumption = data.baseAssumptions.by_vintage.find(v => v.vintage === vintage);

    if (vintageStrat && vintageCurve && vintageAssumption) {
      setInput({
        upb: vintageStrat.upb,
        wac: vintageStrat.avg_rate,
        wam: vintageAssumption.wam,
        cdr: vintageCurve.cdr,
        cpr: vintageCurve.cpr,
        lossSeverity: data.baseAssumptions.loss_severity,
        recoveryLag: 6
      });
    }
  };

  return (
    <div className="p-4 sm:p-6 space-y-4 sm:space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-gray-900">Cash Flow Projection</h1>
        <p className="text-sm sm:text-base text-gray-600">Model future cash flows and calculate IRR</p>
      </div>

      {/* Vintage Picker */}
      <div className="bg-white rounded-lg border border-gray-200 p-4">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Select Vintage
        </label>
        <VintageTypeahead
          vintages={vintages}
          value={selectedVintage}
          onChange={handleVintageChange}
          placeholder="Type to search vintages (e.g., '2015')..."
        />
        {selectedVintage && (
          <p className="mt-2 text-sm text-gray-500">
            Using actual portfolio data for {selectedVintage}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
        {/* Inputs */}
        <div className="lg:col-span-1 space-y-4">
          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <h2 className="font-semibold text-gray-900 mb-4">Portfolio Parameters</h2>

            <InputControl
              label="UPB"
              value={input.upb}
              onChange={(val: number) => setInput({ ...input, upb: val })}
              min={100000}
              max={10000000}
              step={50000}
              prefix="$"
              info="Unpaid Principal Balance - the total outstanding loan amount in the portfolio"
            />

            <InputControl
              label="WAC"
              value={input.wac * 100}
              onChange={(val: number) => setInput({ ...input, wac: val / 100 })}
              min={5}
              max={25}
              step={0.25}
              suffix="%"
              info="Weighted Average Coupon - the average interest rate across all loans in the portfolio"
            />

            <InputControl
              label="WAM"
              value={input.wam}
              onChange={(val: number) => setInput({ ...input, wam: val })}
              min={12}
              max={65}
              step={1}
              suffix=" mo"
              info="Weighted Average Maturity - the average remaining term in months across all loans"
            />
          </div>

          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <h2 className="font-semibold text-gray-900 mb-4">Prepayment & Default Assumptions</h2>

            <InputControl
              label="CDR (Annual)"
              value={input.cdr * 100}
              onChange={(val: number) => setInput({ ...input, cdr: val / 100 })}
              min={0}
              max={30}
              step={0.5}
              suffix="%"
              info="Constant Default Rate - annualized default assumption"
            />

            <InputControl
              label="CPR (Annual)"
              value={input.cpr * 100}
              onChange={(val: number) => setInput({ ...input, cpr: val / 100 })}
              min={0}
              max={60}
              step={0.5}
              suffix="%"
              info="Constant Prepayment Rate - annualized prepayment assumption"
            />

            <InputControl
              label="Loss Severity"
              value={input.lossSeverity * 100}
              onChange={(val: number) => setInput({ ...input, lossSeverity: val / 100 })}
              min={0}
              max={105}
              step={5}
              suffix="%"
              info="Percentage of defaulted balance not recovered"
            />
          </div>

          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <h2 className="font-semibold text-gray-900 mb-4">Purchase Price</h2>

            <InputControl
              label="Price"
              value={pricePercent}
              onChange={setPricePercent}
              min={50}
              max={110}
              step={0.5}
              suffix="% of UPB"
              info="Purchase price as a percentage of the Unpaid Principal Balance"
            />

            <div className="mt-4 pt-4 border-t border-gray-200">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Purchase Price:</span>
                <span className="font-semibold">{formatCurrency(purchasePrice)}</span>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <h2 className="font-semibold text-gray-900 mb-4">Solve for Target IRR</h2>

            <InputControl
              label="Target IRR"
              value={targetIRR}
              onChange={setTargetIRR}
              min={0}
              max={30}
              step={0.5}
              suffix="%"
              info="Desired annual Internal Rate of Return - the solver will calculate the required purchase price to achieve this return"
            />

            <div className="mt-4 p-3 bg-blue-50 rounded-lg">
              <div className="text-xs text-blue-600 mb-1">Required Price:</div>
              <div className="text-lg font-bold text-blue-900">
                {formatCurrency(priceForTargetIRR)}
              </div>
              <div className="text-xs text-blue-600">
                {(priceForTargetIRR / input.upb * 100).toFixed(1)}% of UPB
              </div>
            </div>
          </div>
        </div>

        {/* Results */}
        <div className="lg:col-span-2 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <ResultCard
              label="IRR"
              value={(irr * 100).toFixed(2) + '%'}
              description="Internal Rate of Return"
              color={irr > 0.10 ? 'green' : irr > 0.05 ? 'yellow' : 'red'}
              info="Internal Rate of Return - the annualized return on investment accounting for the timing of all cash flows"
            />
            <ResultCard
              label="Total Return"
              value={totalReturn.toFixed(1) + '%'}
              description="ROI over life"
              color={totalReturn > 10 ? 'green' : totalReturn > 0 ? 'yellow' : 'red'}
              info="Total percentage return over the life of the investment, calculated as (total cash - purchase price) / purchase price"
            />
            <ResultCard
              label="Total Cash Flow"
              value={formatCurrency(summary.totalCashFlow)}
              description={summary.months + ' months'}
              info="Sum of all cash flows received over the entire investment period, including principal, interest, prepayments, and recoveries"
            />
            <ResultCard
              label="Multiple"
              value={(summary.totalCashFlow / purchasePrice).toFixed(2) + 'x'}
              description="Equity multiple"
              info="Equity multiple - total cash received divided by purchase price (e.g., 1.5x means you received $1.50 for every $1.00 invested)"
            />
          </div>

          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <h3 className="font-semibold text-gray-900 mb-4 text-sm sm:text-base">Cash Flow Summary</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4 text-sm">
              <div>
                <div className="flex items-center gap-1 text-gray-500">
                  <span>Scheduled Principal</span>
                  <InfoTooltip content="Regular monthly principal payments based on the amortization schedule" position="top" />
                </div>
                <div className="font-semibold">{formatCurrency(summary.totalPrincipal)}</div>
              </div>
              <div>
                <div className="flex items-center gap-1 text-gray-500">
                  <span>Scheduled Interest</span>
                  <InfoTooltip content="Regular monthly interest payments based on the weighted average coupon rate" position="top" />
                </div>
                <div className="font-semibold">{formatCurrency(summary.totalInterest)}</div>
              </div>
              <div>
                <div className="flex items-center gap-1 text-gray-500">
                  <span>Prepayments</span>
                  <InfoTooltip content="Early loan payoffs - principal returned ahead of schedule based on CPR assumption" position="top" />
                </div>
                <div className="font-semibold">{formatCurrency(summary.totalPrepayment)}</div>
              </div>
              <div>
                <div className="flex items-center gap-1 text-gray-500">
                  <span>Defaults</span>
                  <InfoTooltip content="Loan defaults and charge-offs - principal lost due to borrower defaults based on CDR assumption" position="top" />
                </div>
                <div className="font-semibold text-red-600">{formatCurrency(summary.totalDefault)}</div>
              </div>
              <div>
                <div className="flex items-center gap-1 text-gray-500">
                  <span>Recoveries</span>
                  <InfoTooltip content="Principal recovered from defaulted loans after the recovery lag period, adjusted for loss severity" position="top" />
                </div>
                <div className="font-semibold text-green-600">{formatCurrency(summary.totalRecovery)}</div>
              </div>
              <div>
                <div className="flex items-center gap-1 text-gray-500">
                  <span>Net Cash Flow</span>
                  <InfoTooltip content="Total net cash flow after accounting for all principal, interest, prepayments, defaults, and recoveries" position="top" />
                </div>
                <div className="font-semibold">{formatCurrency(summary.totalCashFlow)}</div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
            <div className="px-4 py-3 border-b border-gray-200 flex items-center justify-between">
              <h3 className="font-semibold text-gray-900 text-sm sm:text-base">Monthly Cash Flows</h3>
              <div className="flex gap-2">
                <button
                  onClick={() => setViewMode('table')}
                  className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${
                    viewMode === 'table'
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  Table
                </button>
                <button
                  onClick={() => setViewMode('chart')}
                  className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${
                    viewMode === 'chart'
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  Chart
                </button>
              </div>
            </div>
            {viewMode === 'table' ? (
              <div className="overflow-x-auto max-h-[500px] overflow-y-auto">
                <table className="min-w-full text-xs sm:text-sm">
                  <thead className="bg-gray-50 sticky top-0 z-10">
                    <tr>
                      <th
                        className="px-2 sm:px-3 py-2 text-left font-medium text-gray-600 whitespace-nowrap cursor-pointer hover:bg-gray-100 transition-colors select-none"
                        onClick={() => handleSort('month')}
                      >
                        <span className="inline-flex items-center">
                          Mo
                          <SortIcon direction={sortField === 'month' ? sortDirection : null} />
                        </span>
                      </th>
                      <th
                        className="px-2 sm:px-3 py-2 text-right font-medium text-gray-600 whitespace-nowrap cursor-pointer hover:bg-gray-100 transition-colors select-none"
                        onClick={() => handleSort('beginningBalance')}
                      >
                        <span className="inline-flex items-center justify-end">
                          Balance
                          <SortIcon direction={sortField === 'beginningBalance' ? sortDirection : null} />
                        </span>
                      </th>
                      <th
                        className="px-2 sm:px-3 py-2 text-right font-medium text-gray-600 whitespace-nowrap cursor-pointer hover:bg-gray-100 transition-colors select-none"
                        onClick={() => handleSort('scheduledPrincipal')}
                      >
                        <span className="inline-flex items-center justify-end">
                          Principal
                          <SortIcon direction={sortField === 'scheduledPrincipal' ? sortDirection : null} />
                        </span>
                      </th>
                      <th
                        className="px-2 sm:px-3 py-2 text-right font-medium text-gray-600 whitespace-nowrap cursor-pointer hover:bg-gray-100 transition-colors select-none"
                        onClick={() => handleSort('scheduledInterest')}
                      >
                        <span className="inline-flex items-center justify-end">
                          Interest
                          <SortIcon direction={sortField === 'scheduledInterest' ? sortDirection : null} />
                        </span>
                      </th>
                      <th
                        className="px-2 sm:px-3 py-2 text-right font-medium text-gray-600 whitespace-nowrap cursor-pointer hover:bg-gray-100 transition-colors select-none"
                        onClick={() => handleSort('prepayment')}
                      >
                        <span className="inline-flex items-center justify-end">
                          Prepay
                          <SortIcon direction={sortField === 'prepayment' ? sortDirection : null} />
                        </span>
                      </th>
                      <th
                        className="px-2 sm:px-3 py-2 text-right font-medium text-gray-600 whitespace-nowrap cursor-pointer hover:bg-gray-100 transition-colors select-none"
                        onClick={() => handleSort('defaultPrincipal')}
                      >
                        <span className="inline-flex items-center justify-end">
                          Default
                          <SortIcon direction={sortField === 'defaultPrincipal' ? sortDirection : null} />
                        </span>
                      </th>
                      <th
                        className="px-2 sm:px-3 py-2 text-right font-medium text-gray-600 whitespace-nowrap cursor-pointer hover:bg-gray-100 transition-colors select-none"
                        onClick={() => handleSort('recovery')}
                      >
                        <span className="inline-flex items-center justify-end">
                          Recovery
                          <SortIcon direction={sortField === 'recovery' ? sortDirection : null} />
                        </span>
                      </th>
                      <th
                        className="px-2 sm:px-3 py-2 text-right font-medium text-gray-600 whitespace-nowrap cursor-pointer hover:bg-gray-100 transition-colors select-none"
                        onClick={() => handleSort('netCashFlow')}
                      >
                        <span className="inline-flex items-center justify-end">
                          Net CF
                          <SortIcon direction={sortField === 'netCashFlow' ? sortDirection : null} />
                        </span>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {sortedCashFlows.slice(0, 60).map((cf) => (
                      <tr key={cf.month} className="hover:bg-gray-50">
                        <td className="px-2 sm:px-3 py-1 text-gray-600 whitespace-nowrap">{cf.month}</td>
                        <td className="px-2 sm:px-3 py-1 text-right text-gray-700 whitespace-nowrap">{formatCurrency(cf.beginningBalance)}</td>
                        <td className="px-2 sm:px-3 py-1 text-right text-gray-700 whitespace-nowrap">{formatCurrency(cf.scheduledPrincipal)}</td>
                        <td className="px-2 sm:px-3 py-1 text-right text-gray-700 whitespace-nowrap">{formatCurrency(cf.scheduledInterest)}</td>
                        <td className="px-2 sm:px-3 py-1 text-right text-green-700 whitespace-nowrap">{formatCurrency(cf.prepayment)}</td>
                        <td className="px-2 sm:px-3 py-1 text-right text-red-700 whitespace-nowrap">{formatCurrency(cf.defaultPrincipal)}</td>
                        <td className="px-2 sm:px-3 py-1 text-right text-blue-700 whitespace-nowrap">{formatCurrency(cf.recovery)}</td>
                        <td className="px-2 sm:px-3 py-1 text-right font-medium text-gray-900 whitespace-nowrap">{formatCurrency(cf.netCashFlow)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-4">
                <CashFlowChart cashFlows={cashFlows} />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function InputControl({
  label,
  value,
  onChange,
  min,
  max,
  step,
  prefix = '',
  suffix = '',
  format: formatProp,
  info
}: {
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
}) {
  void formatProp; // Intentionally unused for now
  return (
    <div className="mb-4">
      <div className="flex items-center gap-2 mb-1">
        <label className="block text-sm font-medium text-gray-700">{label}</label>
        {info && <InfoTooltip content={info} position="right" />}
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full mb-2"
      />
      <div className="flex items-center gap-2">
        <span className="text-sm text-gray-500">{prefix}</span>
        <input
          type="number"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          className="flex-1 px-2 py-1 border rounded text-sm"
        />
        <span className="text-sm text-gray-500">{suffix}</span>
      </div>
    </div>
  );
}

function ResultCard({ label, value, description, color, info }: {
  label: string;
  value: string;
  description: string;
  color?: 'green' | 'yellow' | 'red';
  info?: string;
}) {
  const colorClasses = {
    green: 'bg-green-50 border-green-200 text-green-900',
    yellow: 'bg-yellow-50 border-yellow-200 text-yellow-900',
    red: 'bg-red-50 border-red-200 text-red-900'
  };

  return (
    <div className={`rounded-lg border p-4 ${color ? colorClasses[color] : 'bg-white border-gray-200'}`}>
      <div className="flex items-center gap-2 text-sm opacity-70">
        <span>{label}</span>
        {info && <InfoTooltip content={info} position="top" />}
      </div>
      <div className="text-xl font-bold">{value}</div>
      <div className="text-xs opacity-60">{description}</div>
    </div>
  );
}

function formatCurrency(value: number): string {
  if (value >= 1e6) return '$' + (value / 1e6).toFixed(2) + 'M';
  if (value >= 1e3) return '$' + (value / 1e3).toFixed(1) + 'K';
  return '$' + value.toFixed(0);
}
