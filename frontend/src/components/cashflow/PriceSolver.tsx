import { useState, useCallback } from 'react';
import { solvePrice } from '../../lib/calculations/irr';

export interface PriceSolverProps {
  /** Array of monthly cash flows */
  cashFlows: number[];
  /** Initial UPB (for calculating percentage) */
  upb: number;
  /** Default target IRR percentage (default: 10) */
  defaultTargetIRR?: number;
  /** Callback when price is calculated */
  onCalculate?: (price: number, targetIRR: number) => void;
}

export function PriceSolver({
  cashFlows,
  upb,
  defaultTargetIRR = 10,
  onCalculate
}: PriceSolverProps) {
  const [targetIRR, setTargetIRR] = useState(defaultTargetIRR);
  const [inputValue, setInputValue] = useState(String(defaultTargetIRR));
  const [result, setResult] = useState<number | null>(null);
  const [isCalculating, setIsCalculating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInputValue(e.target.value);
    setError(null);
  };

  const handleCalculate = useCallback(() => {
    const parsedIRR = parseFloat(inputValue);

    // Validate input
    if (isNaN(parsedIRR)) {
      setError('Please enter a valid number');
      return;
    }

    if (parsedIRR < 0) {
      setError('Target IRR cannot be negative');
      return;
    }

    if (parsedIRR > 100) {
      setError('Target IRR cannot exceed 100%');
      return;
    }

    if (cashFlows.length === 0) {
      setError('No cash flows available');
      return;
    }

    if (upb <= 0) {
      setError('UPB must be positive');
      return;
    }

    setIsCalculating(true);
    setTargetIRR(parsedIRR);

    // Use setTimeout to allow UI to update with spinner
    // Even though calculation is fast, this provides visual feedback
    setTimeout(() => {
      try {
        const annualTarget = parsedIRR / 100;
        const price = solvePrice(annualTarget, cashFlows);
        setResult(price);
        setError(null);
        onCalculate?.(price, parsedIRR);
      } catch {
        setError('Calculation failed');
        setResult(null);
      } finally {
        setIsCalculating(false);
      }
    }, 50);
  }, [inputValue, cashFlows, upb, onCalculate]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleCalculate();
    }
  };

  const pricePercent = result !== null && upb > 0
    ? (result / upb * 100).toFixed(1)
    : null;

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-4">
      <h2 className="font-semibold text-gray-900 mb-4">Price Solver</h2>
      <p className="text-sm text-gray-600 mb-4">
        Calculate the purchase price needed to achieve a target IRR
      </p>

      <div className="space-y-4">
        {/* Target IRR Input */}
        <div>
          <label
            htmlFor="target-irr-input"
            className="block text-sm font-medium text-gray-700 mb-1"
          >
            Target IRR
          </label>
          <div className="flex items-center gap-2">
            <input
              id="target-irr-input"
              type="text"
              value={inputValue}
              onChange={handleInputChange}
              onKeyDown={handleKeyDown}
              placeholder="10"
              className={`flex-1 px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                error ? 'border-red-300' : 'border-gray-300'
              }`}
              disabled={isCalculating}
            />
            <span className="text-gray-500 font-medium">%</span>
          </div>
          {error && (
            <p className="mt-1 text-sm text-red-600">{error}</p>
          )}
        </div>

        {/* Calculate Button */}
        <button
          onClick={handleCalculate}
          disabled={isCalculating}
          className="w-full px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:bg-blue-400 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
        >
          {isCalculating ? (
            <>
              <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                  fill="none"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                />
              </svg>
              <span>Calculating...</span>
            </>
          ) : (
            <span>Calculate Price</span>
          )}
        </button>

        {/* Result Display */}
        {result !== null && !error && (
          <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
            <div className="text-sm text-blue-600 mb-1">
              Price for {targetIRR}% IRR:
            </div>
            <div className="text-xl font-bold text-blue-900">
              {formatCurrency(result)}
            </div>
            {pricePercent !== null && (
              <div className="text-sm text-blue-600 mt-1">
                {pricePercent}% of UPB
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function formatCurrency(value: number): string {
  if (value >= 1e6) return '$' + (value / 1e6).toFixed(2) + 'M';
  if (value >= 1e3) return '$' + (value / 1e3).toFixed(1) + 'K';
  return '$' + value.toFixed(0);
}
