/**
 * IRR and NPV calculations for loan portfolio analysis
 * using bisection method for root finding
 */

/**
 * Calculate Net Present Value (NPV) of a series of cash flows
 *
 * @param purchasePrice - Initial investment (negative cash flow at t=0)
 * @param cashFlows - Array of future cash flows (indexed by month)
 * @param rate - ANNUAL discount rate (as decimal, e.g., 0.10 for 10%)
 * @returns NPV value
 *
 * @example
 * calculateNPV(100, [10, 10, 10, 110], 0.10) // Returns ~0 (annual rate)
 */
export function calculateNPV(
  purchasePrice: number,
  cashFlows: number[],
  rate: number
): number {
  // Convert annual rate to monthly rate for monthly cash flows
  const monthlyRate = rate / 12;

  // Initial investment (negative cash flow at t=0)
  let npv = -purchasePrice;

  // Discount each future cash flow to present value
  for (let t = 0; t < cashFlows.length; t++) {
    const cashFlow = cashFlows[t];
    if (cashFlow !== 0) {
      // Discount factor: 1 / (1 + monthlyRate)^t
      const discountFactor = 1 / Math.pow(1 + monthlyRate, t + 1);
      npv += cashFlow * discountFactor;
    }
  }

  return npv;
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
 * @returns Annual IRR as decimal (e.g., 0.10 for 10%)
 *
 * @example
 * calculateIRR(100, [10, 10, 10, 110]) // Returns ~0.10
 */
export function calculateIRR(
  purchasePrice: number,
  cashFlows: number[],
  tolerance: number = 1e-6,
  maxIterations: number = 50
): number {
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

  // Search bounds for annual IRR (as decimal)
  // -50% to +100% covers most realistic loan scenarios
  let lowerRate = -0.5;  // -50%
  let upperRate = 1.0;   // +100%

  // Calculate NPV at bounds
  let npvAtLower = calculateNPV(purchasePrice, cashFlows, lowerRate);
  let npvAtUpper = calculateNPV(purchasePrice, cashFlows, upperRate);

  // Expand bounds if needed to find sign change
  const maxBoundExpansion = 10;
  let expansionCount = 0;

  while (Math.sign(npvAtLower) === Math.sign(npvAtUpper) && expansionCount < maxBoundExpansion) {
    // Try expanding upper bound
    upperRate *= 2;
    npvAtUpper = calculateNPV(purchasePrice, cashFlows, upperRate);

    if (Math.sign(npvAtLower) === Math.sign(npvAtUpper)) {
      // Try expanding lower bound
      lowerRate = Math.max(lowerRate * 2, -0.99); // Cap at -99%
      npvAtLower = calculateNPV(purchasePrice, cashFlows, lowerRate);
    }

    expansionCount++;
  }

  // If still no sign change, return 0 as fallback
  if (Math.sign(npvAtLower) === Math.sign(npvAtUpper)) {
    return 0;
  }

  // Bisection method
  let iteration = 0;
  let currentRate = 0;
  let currentNPV = 0;

  while (iteration < maxIterations) {
    // Midpoint of current interval
    currentRate = (lowerRate + upperRate) / 2;
    currentNPV = calculateNPV(purchasePrice, cashFlows, currentRate);

    // Check convergence
    if (Math.abs(currentNPV) < tolerance) {
      break;
    }

    // Narrow the interval
    if (Math.sign(currentNPV) === Math.sign(npvAtLower)) {
      lowerRate = currentRate;
      npvAtLower = currentNPV;
    } else {
      upperRate = currentRate;
      npvAtUpper = currentNPV;
    }

    iteration++;
  }

  return currentRate;
}

/**
 * Calculate the purchase price needed to achieve a target IRR
 *
 * @param targetIRR - Desired annual IRR (as decimal)
 * @param cashFlows - Array of expected cash flows
 * @returns Purchase price that achieves the target IRR
 *
 * @example
 * solvePrice(0.10, [10, 10, 10, 110]) // Returns ~100
 */
export function solvePrice(
  targetIRR: number,
  cashFlows: number[]
): number {
  let price = 0;

  for (let t = 0; t < cashFlows.length; t++) {
    const cashFlow = cashFlows[t];
    if (cashFlow !== 0) {
      // Discount each cash flow to present value at target rate
      const discountFactor = 1 / Math.pow(1 + targetIRR, t + 1);
      price += cashFlow * discountFactor;
    }
  }

  return price;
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
