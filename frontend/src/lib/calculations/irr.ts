/**
 * IRR and NPV calculations for loan portfolio analysis
 * using bisection method for root finding
 */

import { trackIRRCalculation } from '../performance';
import {
  validateMonetary,
  validatePercentage,
  roundToCents,
  safeDivide
} from './precision';

/**
 * Calculate Net Present Value (NPV) of a series of cash flows
 *
 * @param purchasePrice - Initial investment (negative cash flow at t=0)
 * @param cashFlows - Array of future cash flows (indexed by month)
 * @param rate - ANNUAL discount rate (as decimal, e.g., 0.10 for 10%)
 * @returns NPV value rounded to cents
 *
 * @example
 * calculateNPV(1000, [100, 100, 100, 100], 0.12) // NPV at 12% annual
 */
export function calculateNPV(
  purchasePrice: number,
  cashFlows: number[],
  rate: number
): number {
  // Validate inputs
  validateMonetary(purchasePrice, 'Purchase price');
  validatePercentage(rate, 'Discount rate');

  // Convert annual rate to monthly rate for monthly cash flows
  const monthlyRate = rate / 12;

  // Initial investment (negative cash flow at t=0)
  let npv = -purchasePrice;

  // Discount each future cash flow to present value
  for (let t = 0; t < cashFlows.length; t++) {
    const cashFlow = cashFlows[t];
    if (cashFlow !== 0) {
      // Discount factor: 1 / (1 + monthlyRate)^(t+1)
      const discountFactor = 1 / Math.pow(1 + monthlyRate, t + 1);
      npv += cashFlow * discountFactor;
    }
  }

  return roundToCents(npv);
}

/**
 * Calculate Internal Rate of Return (IRR) using bisection method
 *
 * The IRR is the discount rate that makes NPV = 0.
 * Uses binary search on the interval where NPV changes sign.
 *
 * @param purchasePrice - Initial investment amount
 * @param cashFlows - Array of future cash flows (indexed by month)
 * @param tolerance - Convergence tolerance (default: 1e-6)
 * @param maxIterations - Maximum iterations (default: 50)
 * @returns Annual IRR as decimal (e.g., 0.10 for 10% annual)
 *
 * @example
 * calculateIRR(1000, [100, 100, 100, 100]) // Returns annual IRR
 */
export function calculateIRR(
  purchasePrice: number,
  cashFlows: number[],
  tolerance: number = 1e-6,
  maxIterations: number = 50
): number {
  const startTime = performance.now();

  // Validate inputs
  validateMonetary(purchasePrice, 'Purchase price');

  // Validate tolerance is positive
  if (tolerance <= 0) {
    throw new Error(`Tolerance must be positive, got ${tolerance}`);
  }

  // Validate maxIterations is positive
  if (maxIterations <= 0) {
    throw new Error(`Max iterations must be positive, got ${maxIterations}`);
  }

  // Edge case: empty cash flows
  if (cashFlows.length === 0) {
    return 0;
  }

  // Edge case: all zeros
  const totalCashFlow = cashFlows.reduce((sum, cf) => sum + cf, 0);
  if (totalCashFlow === 0 && purchasePrice === 0) {
    return 0;
  }

  // Edge case: no positive cash flows
  const hasPositiveCashFlow = cashFlows.some(cf => cf > 0);
  if (!hasPositiveCashFlow) {
    return 0; // No return possible
  }

  // Search bounds for MONTHLY IRR (as decimal)
  // -50% to +100% monthly covers most realistic loan scenarios
  let lowerMonthlyRate = -0.5;  // -50% monthly
  let upperMonthlyRate = 1.0;   // +100% monthly

  // Helper function to calculate NPV at a given MONTHLY rate
  const npvAtMonthlyRate = (monthlyRate: number): number => {
    let npv = -purchasePrice;
    for (let t = 0; t < cashFlows.length; t++) {
      const cashFlow = cashFlows[t];
      if (cashFlow !== 0) {
        const discountFactor = 1 / Math.pow(1 + monthlyRate, t + 1);
        npv += cashFlow * discountFactor;
      }
    }
    return npv;
  };

  // Calculate NPV at bounds using monthly rates
  let npvAtLower = npvAtMonthlyRate(lowerMonthlyRate);
  let npvAtUpper = npvAtMonthlyRate(upperMonthlyRate);

  // Expand bounds if needed to find sign change
  const maxBoundExpansion = 10;
  let expansionCount = 0;

  while (Math.sign(npvAtLower) === Math.sign(npvAtUpper) && expansionCount < maxBoundExpansion) {
    // Try expanding upper bound
    upperMonthlyRate *= 2;
    npvAtUpper = npvAtMonthlyRate(upperMonthlyRate);

    if (Math.sign(npvAtLower) === Math.sign(npvAtUpper)) {
      // Try expanding lower bound
      lowerMonthlyRate = Math.max(lowerMonthlyRate * 2, -0.99); // Cap at -99%
      npvAtLower = npvAtMonthlyRate(lowerMonthlyRate);
    }

    expansionCount++;
  }

  // If still no sign change, return 0 as fallback
  if (Math.sign(npvAtLower) === Math.sign(npvAtUpper)) {
    return 0;
  }

  // Bisection method to find MONTHLY IRR
  let iteration = 0;
  let currentMonthlyRate = 0;
  let currentNPV = 0;

  while (iteration < maxIterations) {
    // Midpoint of current interval
    currentMonthlyRate = (lowerMonthlyRate + upperMonthlyRate) / 2;
    currentNPV = npvAtMonthlyRate(currentMonthlyRate);

    // Check convergence
    if (Math.abs(currentNPV) < tolerance) {
      break;
    }

    // Narrow the interval
    if (Math.sign(currentNPV) === Math.sign(npvAtLower)) {
      lowerMonthlyRate = currentMonthlyRate;
      npvAtLower = currentNPV;
    } else {
      upperMonthlyRate = currentMonthlyRate;
      npvAtUpper = currentNPV;
    }

    iteration++;
  }

  // Convert monthly IRR to annual IRR using compound interest formula
  // annual = (1 + monthly)^12 - 1
  const annualIRR = Math.pow(1 + currentMonthlyRate, 12) - 1;

  // Track performance
  const duration = performance.now() - startTime;
  trackIRRCalculation(duration, {
    cash_flows_length: cashFlows.length,
    iterations: iteration,
    purchase_price: purchasePrice,
  });

  return annualIRR;
}

/**
 * Calculate the purchase price needed to achieve a target IRR
 *
 * Uses direct present value calculation - exact and efficient.
 *
 * @param targetIRR - Desired ANNUAL IRR (as decimal)
 * @param cashFlows - Array of expected cash flows (monthly)
 * @returns Purchase price that achieves the target IRR, rounded to cents
 *
 * @example
 * solvePrice(0.10, [100, 100, 100, 100]) // Returns PV at 10% annual
 */
export function solvePrice(
  targetIRR: number,
  cashFlows: number[]
): number {
  // Validate inputs
  validatePercentage(targetIRR, 'Target IRR');

  // Convert annual rate to monthly rate using compound formula inverse
  // annual = (1 + monthly)^12 - 1  =>  monthly = (1 + annual)^(1/12) - 1
  const monthlyRate = Math.pow(1 + targetIRR, 1 / 12) - 1;

  let price = 0;

  for (let t = 0; t < cashFlows.length; t++) {
    const cashFlow = cashFlows[t];
    if (cashFlow !== 0) {
      // Discount each cash flow to present value at monthly target rate
      const discountFactor = 1 / Math.pow(1 + monthlyRate, t + 1);
      price += cashFlow * discountFactor;
    }
  }

  return roundToCents(price);
}

/**
 * Calculate purchase price for target IRR using binary search.
 *
 * This alternative implementation demonstrates the inverse relationship
 * between purchase price and IRR: higher price = lower IRR.
 *
 * Algorithm:
 * - Binary search on price using calculateIRR to find target
 * - Converge when IRR matches target within tolerance
 * - Higher price = lower IRR (inverse relationship)
 *
 * @param targetIRR - Desired ANNUAL IRR (as decimal)
 * @param cashFlows - Array of expected cash flows (monthly)
 * @param tolerance - Convergence tolerance for IRR (default: 1e-4)
 * @param maxIterations - Maximum iterations (default: 100)
 * @returns Purchase price that achieves the target IRR
 *
 * @example
 * solvePriceBinarySearch(0.12, [10, 10, 10, ...])
 * // Returns price that yields ~12% annual IRR
 */
export function solvePriceBinarySearch(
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

  // Use direct calculation as starting point for bounds
  const directPrice = solvePrice(targetIRR, cashFlows);

  // Set initial bounds around the direct price
  // Lower price = higher IRR, Higher price = lower IRR
  let lowerPrice = directPrice * 0.8;   // Lower price → higher IRR
  let upperPrice = directPrice * 1.2;   // Higher price → lower IRR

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
  let currentPrice = directPrice;  // Start with direct price as initial guess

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

/**
 * Alias for solvePrice - matches naming in implementation docs
 */
export function solvePriceForTargetIRR(
  targetIRR: number,
  cashFlows: number[]
): number {
  return solvePrice(targetIRR, cashFlows);
}

/**
 * Format IRR as percentage string with sign
 */
export function formatIRR(irr: number): string {
  const pct = irr * 100;
  if (irr < 0) return `${pct.toFixed(1)}%`;
  return `+${pct.toFixed(1)}%`;
}

/**
 * Get Tailwind CSS color class for IRR based on target
 */
export function getIRRColor(irr: number, target: number = 0.10): string {
  if (irr >= target * 1.2) return 'text-emerald-600';
  if (irr >= target) return 'text-green-600';
  if (irr >= target * 0.8) return 'text-yellow-600';
  if (irr >= 0) return 'text-orange-600';
  return 'text-red-600';
}

/**
 * Get status text for IRR
 */
export function getIRRStatus(irr: number, target: number = 0.10): string {
  if (irr >= target * 1.2) return 'Excellent';
  if (irr >= target) return 'Above Target';
  if (irr >= target * 0.8) return 'Near Target';
  if (irr >= 0) return 'Below Target';
  return 'Negative Return';
}
