import { SliderTextInput } from '@/components/ui/SliderTextInput';

export interface ProjectionInputsProps {
  // Purchase price (as percentage: 50-110)
  purchasePrice: number;
  onPurchasePriceChange: (value: number) => void;

  // Annual CDR (as percentage: 1-100)
  annualCDR: number;
  onAnnualCDRChange: (value: number) => void;

  // Annual CPR (as percentage: 5-100)
  annualCPR: number;
  onAnnualCPRChange: (value: number) => void;

  // Loss Severity (as percentage: 30-95)
  lossSeverity: number;
  onLossSeverityChange: (value: number) => void;

  // Recovery Lag (in months: 0-18)
  recoveryLag: number;
  onRecoveryLagChange: (value: number) => void;

  // Vintage selector
  selectedVintage: string;
  onVintageChange: (vintage: string) => void;
  availableVintages: string[];
}

export function ProjectionInputs({
  purchasePrice,
  onPurchasePriceChange,
  annualCDR,
  onAnnualCDRChange,
  annualCPR,
  onAnnualCPRChange,
  lossSeverity,
  onLossSeverityChange,
  recoveryLag,
  onRecoveryLagChange,
  selectedVintage,
  onVintageChange,
  availableVintages,
}: ProjectionInputsProps) {
  // Validate CDR + CPR sum
  const totalRunoff = annualCDR + annualCPR;
  const hasRunoffWarning = totalRunoff > 100;

  return (
    <div className="space-y-4">
      {/* Vintage Selector */}
      <div className="bg-white rounded-lg border border-gray-200 p-4">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Select Vintage
        </label>
        <select
          value={selectedVintage}
          onChange={(e) => onVintageChange(e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
        >
          <option value="">Manual Input (Custom)</option>
          {availableVintages.map(vintage => (
            <option key={vintage} value={vintage}>
              {vintage}
            </option>
          ))}
        </select>
        {selectedVintage && (
          <p className="mt-2 text-sm text-gray-500">
            Using actual portfolio data for {selectedVintage}
          </p>
        )}
      </div>

      {/* Purchase Price Input */}
      <div className="bg-white rounded-lg border border-gray-200 p-4">
        <h3 className="font-semibold text-gray-900 mb-4">Purchase Price</h3>
        <SliderTextInput
          label="Price"
          value={purchasePrice}
          onChange={onPurchasePriceChange}
          min={50}
          max={110}
          step={0.5}
          suffix="% of UPB"
          info="Purchase price as a percentage of the Unpaid Principal Balance"
        />
      </div>

      {/* Prepayment & Default Assumptions */}
      <div className="bg-white rounded-lg border border-gray-200 p-4">
        <h3 className="font-semibold text-gray-900 mb-4">Prepayment & Default Assumptions</h3>

        <div className="space-y-4">
          <SliderTextInput
            label="Annual CDR"
            value={annualCDR}
            onChange={onAnnualCDRChange}
            min={1}
            max={100}
            step={0.5}
            suffix="%"
            info="Constant Default Rate - annualized default assumption"
            warning={hasRunoffWarning ? `CDR + CPR = ${totalRunoff.toFixed(1)}% exceeds 100%` : undefined}
          />

          <SliderTextInput
            label="Annual CPR"
            value={annualCPR}
            onChange={onAnnualCPRChange}
            min={5}
            max={100}
            step={1}
            suffix="%"
            info="Constant Prepayment Rate - annualized prepayment assumption"
            warning={hasRunoffWarning ? `CDR + CPR = ${totalRunoff.toFixed(1)}% exceeds 100%` : undefined}
          />

          {/* Runoff Warning Banner */}
          {hasRunoffWarning && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
              <div className="flex items-start gap-2">
                <svg className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
                <div className="flex-1">
                  <p className="text-sm font-medium text-yellow-800">
                    High Runoff Rate
                  </p>
                  <p className="text-xs text-yellow-700 mt-1">
                    Combined CDR + CPR is {totalRunoff.toFixed(1)}%, which exceeds 100%. This may result in the entire portfolio running off faster than expected. Please verify these assumptions are intentional.
                  </p>
                </div>
              </div>
            </div>
          )}

          <SliderTextInput
            label="Loss Severity"
            value={lossSeverity}
            onChange={onLossSeverityChange}
            min={30}
            max={95}
            step={5}
            suffix="%"
            info="Percentage of defaulted balance not recovered"
          />

          <SliderTextInput
            label="Recovery Lag"
            value={recoveryLag}
            onChange={onRecoveryLagChange}
            min={0}
            max={18}
            step={1}
            suffix=" months"
            info="Time delay between default and recovery of remaining principal"
          />
        </div>
      </div>
    </div>
  );
}
