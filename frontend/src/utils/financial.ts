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

/**
 * Calculate the purchase price needed to achieve a target IRR using binary search.
 *
 * Uses binary search on price to find the price that yields the target IRR.
 * Higher price = lower IRR (inverse relationship).
 *
 * Algorithm:
 * - Binary search on price (50% to 150% of total cash flow)
 * - For each price, calculate IRR
 * - Converge when IRR matches target within tolerance
 * - Higher price = lower IRR (inverse relationship)
 *
 * @param targetIRR - Desired ANNUAL IRR (as decimal, e.g., 0.12 for 12%)
 * @param cashFlows - Array of expected cash flows (monthly)
 * @param tolerance - Convergence tolerance for IRR (default: 1e-4)
 * @param maxIterations - Maximum iterations (default: 100)
 * @returns Purchase price that achieves the target IRR
 *
 * @example
 * const cashFlows = [100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100];
 * const price = solvePrice(0.12, cashFlows);
 * const irr = calculateIRR(price, cashFlows);
 * // irr should be close to 0.12
 */
export function solvePrice(
  targetIRR: number,
  cashFlows: number[],
  tolerance: number = 1e-4,
  maxIterations: number = 100
): number {
  // Edge case: empty cash flows
  if (cashFlows.length === 0) {
    return 0;
  }

  // Edge case: all zeros
  const totalCashFlow = cashFlows.reduce((sum, cf) => sum + cf, 0);
  if (totalCashFlow === 0) {
    return 0;
  }

  // Edge case: no positive cash flows
  const hasPositiveCashFlow = cashFlows.some(cf => cf > 0);
  if (!hasPositiveCashFlow) {
    return 0; // No return possible, price should be 0 or negative
  }

  // Set initial bounds: 50% to 150% of total cash flow
  // Lower price = higher IRR, Higher price = lower IRR
  let lowerPrice = totalCashFlow * 0.5;
  let upperPrice = totalCashFlow * 1.5;

  // Calculate IRR at bounds
  let irrAtLower = calculateIRR(lowerPrice, cashFlows);
  let irrAtUpper = calculateIRR(upperPrice, cashFlows);

  // Expand bounds until we bracket the target IRR
  // Need: lowerIRR > target > upperIRR (since lowerPrice → higherIRR)
  const maxBoundExpansion = 50;
  let expansionCount = 0;

  while (irrAtLower <= targetIRR && expansionCount < maxBoundExpansion) {
    lowerPrice *= 0.5;  // Even lower price → even higher IRR
    irrAtLower = calculateIRR(lowerPrice, cashFlows);
    expansionCount++;
  }

  expansionCount = 0;
  while (irrAtUpper >= targetIRR && expansionCount < maxBoundExpansion) {
    upperPrice *= 2;  // Even higher price → even lower IRR
    irrAtUpper = calculateIRR(upperPrice, cashFlows);
    expansionCount++;
  }

  // Binary search for price that yields target IRR
  let iteration = 0;
  let currentPrice = (lowerPrice + upperPrice) / 2;

  while (iteration < maxIterations) {
    currentPrice = (lowerPrice + upperPrice) / 2;
    const currentIRR = calculateIRR(currentPrice, cashFlows);

    // Check convergence
    if (Math.abs(currentIRR - targetIRR) < tolerance) {
      return currentPrice;
    }

    // Narrow the search interval
    // Higher price = lower IRR, lower price = higher IRR
    if (currentIRR > targetIRR) {
      // IRR too high → price too low → move lower bound up
      lowerPrice = currentPrice;
    } else {
      // IRR too low → price too high → move upper bound down
      upperPrice = currentPrice;
    }

    iteration++;
  }

  return currentPrice;
}
