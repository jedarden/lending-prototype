import { SliderTextInput } from '@/components/ui/SliderTextInput';

export interface ProjectionInputsProps {
  // Purchase price (as percentage: 50-110)
  purchasePrice: number;
  onPurchasePriceChange: (value: number) => void;

  // Annual CDR (as percentage: 1-30)
  annualCDR: number;
  onAnnualCDRChange: (value: number) => void;

  // Annual CPR (as percentage: 5-40)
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
            max={30}
            step={0.5}
            suffix="%"
            info="Constant Default Rate - annualized default assumption"
          />

          <SliderTextInput
            label="Annual CPR"
            value={annualCPR}
            onChange={onAnnualCPRChange}
            min={5}
            max={40}
            step={1}
            suffix="%"
            info="Constant Prepayment Rate - annualized prepayment assumption"
          />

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
