/**
 * Rate conversion utilities for annual/monthly rate transformations.
 *
 * These functions handle the mathematical conversion between annual and monthly rates,
 * accounting for compounding effects. The relationship is NOT linear:
 * - 12% annual ≈ 1.06% monthly (not 1%)
 * - This is because (1 - 0.01060)^12 ≈ 0.88 (88% survival rate)
 */

/**
 * Convert annual rate to monthly (SMM/MDR).
 *
 * Formula: monthly = 1 - (1 - annual)^(1/12)
 *
 * This formula ensures that when compounded over 12 months, the monthly rate
 * produces the exact annual rate.
 *
 * @param annualRate - The annual rate (e.g., 0.12 for 12%)
 * @returns The equivalent monthly rate (e.g., ~0.01060 for ~1.06%)
 *
 * @example
 * ```typescript
 * annualToMonthly(0.12) // Returns ~0.01060 (~1.06% monthly)
 * annualToMonthly(0.00) // Returns 0
 * annualToMonthly(1.00) // Returns 1
 * ```
 */
export function annualToMonthly(annualRate: number): number {
  if (annualRate <= 0) return 0;
  if (annualRate >= 1) return 1;
  return 1 - Math.pow(1 - annualRate, 1/12);
}

/**
 * Convert monthly rate to annual.
 *
 * Formula: annual = 1 - (1 - monthly)^12
 *
 * This formula compounds the monthly rate over 12 periods to get the annual rate.
 *
 * @param monthlyRate - The monthly rate (e.g., 0.01 for 1%)
 * @returns The equivalent annual rate (e.g., ~0.1136 for ~11.36%)
 *
 * @example
 * ```typescript
 * monthlyToAnnual(0.01) // Returns ~0.1136 (~11.36% annual)
 * monthlyToAnnual(0.00) // Returns 0
 * monthlyToAnnual(1.00) // Returns 1
 * ```
 */
export function monthlyToAnnual(monthlyRate: number): number {
  return 1 - Math.pow(1 - monthlyRate, 12);
}
