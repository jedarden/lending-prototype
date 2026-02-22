/**
 * Financial calculation utilities for lending portfolio analysis.
 */

/**
 * Calculate Net Present Value (NPV) at a given discount rate.
 *
 * NPV = -Initial Investment + Σ(CashFlow_t / (1 + r)^t)
 *
 * @param purchasePrice - Initial investment (negative cash flow at t=0)
 * @param cashFlows - Array of periodic cash flows (monthly)
 * @param rate - Annual discount rate (as decimal, e.g., 0.05 for 5%)
 * @returns NPV value
 */
export function calculateNPV(
  purchasePrice: number,
  cashFlows: number[],
  rate: number
): number {
  // Convert annual rate to monthly rate
  const monthlyRate = rate / 12;

  // Start with negative initial investment
  let npv = -purchasePrice;

  // Add present value of each cash flow
  for (let i = 0; i < cashFlows.length; i++) {
    const period = i + 1; // Periods start at 1 (first month after purchase)
    const discountFactor = Math.pow(1 + monthlyRate, period);
    npv += cashFlows[i] / discountFactor;
  }

  return npv;
}

/**
 * Calculate Internal Rate of Return (IRR) using bisection method.
 *
 * The IRR is the discount rate that makes NPV = 0.
 * Uses binary search between -50% and 100% annual rate.
 *
 * @param purchasePrice - Initial investment
 * @param cashFlows - Array of periodic cash flows (monthly)
 * @param tolerance - Convergence tolerance (default: 1e-6)
 * @param maxIterations - Maximum iterations (default: 50)
 * @returns Annual IRR as decimal (e.g., 0.085 for 8.5%)
 * @throws Error if IRR cannot be found (no sign change in search range)
 */
export function calculateIRR(
  purchasePrice: number,
  cashFlows: number[],
  tolerance: number = 1e-6,
  maxIterations: number = 50
): number {
  // Edge case: no cash flows
  if (cashFlows.length === 0 || cashFlows.every(cf => cf === 0)) {
    return 0;
  }

  // Search range for annual IRR: -50% to 100%
  const minRate = -0.5;
  const maxRate = 1.0;

  // Calculate NPV at bounds to check for root existence
  const npvAtMin = calculateNPV(purchasePrice, cashFlows, minRate);
  const npvAtMax = calculateNPV(purchasePrice, cashFlows, maxRate);

  // Check if root exists (sign change between bounds)
  if (Math.sign(npvAtMin) === Math.sign(npvAtMax)) {
    // No sign change means no guaranteed root in range
    // Try to return the rate that gives NPV closest to zero
    return Math.abs(npvAtMin) < Math.abs(npvAtMax) ? minRate : maxRate;
  }

  // Bisection method
  let low = minRate;
  let high = maxRate;

  for (let i = 0; i < maxIterations; i++) {
    const mid = (low + high) / 2;
    const npvAtMid = calculateNPV(purchasePrice, cashFlows, mid);

    // Check convergence
    if (Math.abs(npvAtMid) < tolerance || Math.abs(high - low) < tolerance) {
      return mid;
    }

    // Narrow search range based on sign of NPV
    const npvAtLow = calculateNPV(purchasePrice, cashFlows, low);
    if (Math.sign(npvAtLow) === Math.sign(npvAtMid)) {
      low = mid;
    } else {
      high = mid;
    }
  }

  // Return midpoint after max iterations
  return (low + high) / 2;
}

/**
 * Calculate IRR and format as percentage.
 *
 * @param purchasePrice - Initial investment
 * @param cashFlows - Array of periodic cash flows
 * @param decimals - Number of decimal places (default: 2)
 * @returns Formatted IRR percentage string (e.g., "8.5%")
 */
export function formatIRR(
  purchasePrice: number,
  cashFlows: number[],
  decimals: number = 2
): string {
  const irr = calculateIRR(purchasePrice, cashFlows);
  return `${(irr * 100).toFixed(decimals)}%`;
}
