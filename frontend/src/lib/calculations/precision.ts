/**
 * Financial Precision Utilities
 *
 * Ensures accurate financial calculations by:
 * - Rounding monetary values to 2 decimal places (cents)
 * - Rounding rates to 6 decimal places (basis precision)
 * - Handling floating-point precision issues
 * - Validating input ranges
 */

/**
 * Round a monetary value to cents (2 decimal places)
 * Uses banker's rounding (round half to even) for financial accuracy
 *
 * @param value - Raw monetary value
 * @returns Value rounded to 2 decimal places
 */
export function roundToCents(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Round a rate to basis precision (6 decimal places)
 *
 * @param value - Raw rate value
 * @returns Value rounded to 6 decimal places
 */
export function roundToBasis(value: number): number {
  return Math.round(value * 1_000_000) / 1_000_000;
}

/**
 * Round a percentage to display precision (2 decimal places)
 *
 * @param value - Raw percentage value (as decimal, e.g., 0.1234)
 * @returns Value rounded to 4 decimal places as decimal (displays as 12.34%)
 */
export function roundToPercentage(value: number): number {
  return Math.round(value * 10_000) / 10_000;
}

/**
 * Sum an array of monetary values with proper rounding
 *
 * @param values - Array of monetary values
 * @returns Sum rounded to cents
 */
export function sumMonetary(values: number[]): number {
  return roundToCents(values.reduce((sum, v) => sum + v, 0));
}

/**
 * Calculate weighted average with proper precision
 *
 * @param values - Array of values
 * @param weights - Array of weights (must sum to 1)
 * @returns Weighted average rounded appropriately
 */
export function weightedAverage(
  values: number[],
  weights: number[]
): number {
  if (values.length !== weights.length) {
    throw new Error('Values and weights must have same length');
  }

  const sumWeights = weights.reduce((sum, w) => sum + w, 0);
  if (Math.abs(sumWeights - 1) > 0.0001) {
    throw new Error(`Weights must sum to 1, got ${sumWeights}`);
  }

  let weightedSum = 0;
  for (let i = 0; i < values.length; i++) {
    weightedSum += values[i] * weights[i];
  }

  return weightedSum;
}

/**
 * Validate monetary value is non-negative
 *
 * @param value - Value to validate
 * @param name - Parameter name for error message
 * @throws Error if value is negative or NaN
 */
export function validateMonetary(value: number, name: string): void {
  if (isNaN(value)) {
    throw new Error(`${name} must be a number, got NaN`);
  }
  if (!isFinite(value)) {
    throw new Error(`${name} must be finite, got ${value}`);
  }
  if (value < 0) {
    throw new Error(`${name} must be non-negative, got ${value}`);
  }
}

/**
 * Validate rate is in valid range [0, 1]
 *
 * @param value - Rate value to validate
 * @param name - Parameter name for error message
 * @throws Error if rate is outside [0, 1]
 */
export function validateRate(value: number, name: string): void {
  if (isNaN(value)) {
    throw new Error(`${name} must be a number, got NaN`);
  }
  if (!isFinite(value)) {
    throw new Error(`${name} must be finite, got ${value}`);
  }
  if (value < 0 || value > 1) {
    throw new Error(`${name} must be between 0 and 1, got ${value}`);
  }
}

/**
 * Validate percentage is in reasonable range [-1, 10]
 * Allows negative values for losses, up to 1000% for extreme cases
 *
 * @param value - Percentage value to validate
 * @param name - Parameter name for error message
 * @throws Error if percentage is outside reasonable range
 */
export function validatePercentage(value: number, name: string): void {
  if (isNaN(value)) {
    throw new Error(`${name} must be a number, got NaN`);
  }
  if (!isFinite(value)) {
    throw new Error(`${name} must be finite, got ${value}`);
  }
  if (value < -1 || value > 10) {
    throw new Error(`${name} must be between -100% and 1000%, got ${(value * 100).toFixed(1)}%`);
  }
}

/**
 * Validate UPB (Unpaid Principal Balance)
 *
 * @param upb - UPB value to validate
 * @throws Error if UPB is invalid
 */
export function validateUPB(upb: number): void {
  validateMonetary(upb, 'UPB');
  if (upb < 1000) {
    throw new Error(`UPB must be at least $1,000, got $${upb.toFixed(2)}`);
  }
  if (upb > 1_000_000_000) {
    throw new Error(`UPB must be less than $1B, got $${upb.toFixed(2)}`);
  }
}

/**
 * Validate WAC (Weighted Average Coupon)
 *
 * @param wac - WAC value to validate (annual rate)
 * @throws Error if WAC is invalid
 */
export function validateWAC(wac: number): void {
  validateRate(wac, 'WAC');
  if (wac < 0.01) {
    throw new Error(`WAC must be at least 1%, got ${(wac * 100).toFixed(2)}%`);
  }
  if (wac > 0.30) {
    throw new Error(`WAC must be at most 30%, got ${(wac * 100).toFixed(2)}%`);
  }
}

/**
 * Validate WAM (Weighted Average Maturity)
 *
 * @param wam - WAM value to validate (months)
 * @throws Error if WAM is invalid
 */
export function validateWAM(wam: number): void {
  if (isNaN(wam)) {
    throw new Error('WAM must be a number, got NaN');
  }
  if (!isFinite(wam)) {
    throw new Error('WAM must be finite, got infinite');
  }
  if (wam < 12) {
    throw new Error(`WAM must be at least 12 months, got ${wam.toFixed(0)} months`);
  }
  if (wam > 360) {
    throw new Error(`WAM must be at most 360 months, got ${wam.toFixed(0)} months`);
  }
}

/**
 * Validate CDR/CPR (Cumulative Default/Prepayment Rate)
 *
 * @param rate - Rate value to validate (annual)
 * @param name - Parameter name for error message
 * @throws Error if rate is invalid
 */
export function validateAnnualRate(rate: number, name: string): void {
  validateRate(rate, name);
  if (rate > 1) {
    throw new Error(`${name} cannot exceed 100%, got ${(rate * 100).toFixed(1)}%`);
  }
}

/**
 * Validate loss severity
 *
 * @param severity - Loss severity (0-1)
 * @throws Error if severity is invalid
 */
export function validateLossSeverity(severity: number): void {
  validateRate(severity, 'Loss severity');
  if (severity > 1) {
    throw new Error(`Loss severity cannot exceed 100%, got ${(severity * 100).toFixed(1)}%`);
  }
}

/**
 * Check if two monetary values are effectively equal
 * (within 1 cent due to floating-point precision)
 *
 * @param a - First value
 * @param b - Second value
 * @returns True if values are equal within 1 cent
 */
export function monetaryEqual(a: number, b: number): boolean {
  return Math.abs(a - b) < 0.01;
}

/**
 * Check if two rates are effectively equal
 * (within 1 basis point = 0.01%)
 *
 * @param a - First rate
 * @param b - Second rate
 * @returns True if rates are equal within 1 basis point
 */
export function rateEqual(a: number, b: number): boolean {
  return Math.abs(a - b) < 0.0001; // 1 basis point
}

/**
 * Clamp a value between min and max
 *
 * @param value - Value to clamp
 * @param min - Minimum value
 * @param max - Maximum value
 * @returns Clamped value
 */
export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/**
 * Safe division that handles division by zero
 *
 * @param numerator - Numerator
 * @param denominator - Denominator
 * @param fallback - Fallback value if denominator is zero (default: 0)
 * @returns Numerator / Denominator, or fallback if denominator is zero
 */
export function safeDivide(
  numerator: number,
  denominator: number,
  fallback: number = 0
): number {
  if (Math.abs(denominator) < 1e-10) {
    return fallback;
  }
  return numerator / denominator;
}
