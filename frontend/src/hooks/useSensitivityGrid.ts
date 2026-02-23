/**
 * useSensitivityGrid - Calculate IRR sensitivity grid for CDR/CPR variations
 *
 * Generates a 7x7 matrix (49 calculations) of IRR values across:
 * - CDR axis: [2%, 5%, 8%, 11%, 14%, 17%, 20%]
 * - CPR axis: [5%, 10%, 15%, 20%, 25%, 30%, 35%]
 *
 * Uses useMemo for performance - only recalculates when inputs change.
 */

import { useMemo } from 'react';
import { projectCashFlows } from '../lib/calculations/cashflow';
import { calculateIRR } from '../lib/calculations/irr';

export interface SensitivityGridParams {
  price: number;          // Purchase price as percentage of UPB (e.g., 95 for 95%)
  upb: number;            // Unpaid principal balance
  wac: number;            // Weighted average coupon (annual %, e.g., 12.5)
  wam: number;            // Weighted average maturity (months)
  lossSeverity: number;   // Loss severity (%, e.g., 40 for 40%)
  recoveryLag: number;    // Recovery lag (months)
}

export interface SensitivityGridCell {
  cdr: number;   // CDR value (%)
  cpr: number;   // CPR value (%)
  irr: number;   // Calculated IRR (%)
}

export type SensitivityGrid = SensitivityGridCell[][];

// Fixed grid axes as specified
const CDR_AXIS = [2, 5, 8, 11, 14, 17, 20];  // 7 CDR values
const CPR_AXIS = [5, 10, 15, 20, 25, 30, 35]; // 7 CPR values

/**
 * Calculate IRR sensitivity grid for CDR/CPR variations
 *
 * @param params - Grid calculation parameters
 * @returns 7x7 matrix of IRR values (indexed as grid[cdrIndex][cprIndex])
 *
 * @example
 * const grid = useSensitivityGrid({
 *   price: 95,
 *   upb: 1000000,
 *   wac: 12.5,
 *   wam: 36,
 *   lossSeverity: 40,
 *   recoveryLag: 6
 * });
 * // grid[0][0] = IRR at CDR=2%, CPR=5%
 * // grid[6][6] = IRR at CDR=20%, CPR=35%
 */
export function useSensitivityGrid(params: SensitivityGridParams): SensitivityGrid {
  const { price, upb, wac, wam, lossSeverity, recoveryLag } = params;

  return useMemo(() => {
    const startTime = performance.now();
    const grid: SensitivityGrid = [];

    // Calculate purchase price once
    const purchasePrice = upb * (price / 100);

    // Iterate through CDR axis (rows)
    for (let cdrIndex = 0; cdrIndex < CDR_AXIS.length; cdrIndex++) {
      const row: SensitivityGridCell[] = [];
      const cdr = CDR_AXIS[cdrIndex];

      // Iterate through CPR axis (columns)
      for (let cprIndex = 0; cprIndex < CPR_AXIS.length; cprIndex++) {
        const cpr = CPR_AXIS[cprIndex];

        // Project cash flows for this CDR/CPR combination
        const cashFlows = projectCashFlows({
          upb,
          wac: wac / 100,           // Convert % to decimal
          wam,
          cdr: cdr / 100,           // Convert % to decimal
          cpr: cpr / 100,           // Convert % to decimal
          lossSeverity: lossSeverity / 100,  // Convert % to decimal
          recoveryLag
        });

        // Extract net cash flows for IRR calculation
        const cashFlowArray = cashFlows.map(cf => cf.netCashFlow);

        // Calculate IRR
        const irrDecimal = calculateIRR(purchasePrice, cashFlowArray);
        const irrPercent = irrDecimal * 100;

        row.push({
          cdr,
          cpr,
          irr: irrPercent
        });
      }

      grid.push(row);
    }

    const endTime = performance.now();
    const duration = endTime - startTime;

    // Log performance for monitoring (should be < 100ms, relaxed for CI environments)
    if (duration > 100) {
      console.warn(`SensitivityGrid calculation took ${duration.toFixed(1)}ms (target: <100ms)`);
    } else {
      console.debug(`SensitivityGrid calculation: ${duration.toFixed(1)}ms`);
    }

    return grid;
  }, [price, upb, wac, wam, lossSeverity, recoveryLag]);
}

/**
 * Get the CDR axis values used in the grid
 */
export function getCDRAxis(): readonly number[] {
  return CDR_AXIS;
}

/**
 * Get the CPR axis values used in the grid
 */
export function getCPRAxis(): readonly number[] {
  return CPR_AXIS;
}

/**
 * Find the cell in the grid for specific CDR/CPR values
 *
 * @param grid - Sensitivity grid
 * @param cdr - Target CDR value (%)
 * @param cpr - Target CPR value (%)
 * @returns Grid cell or undefined if not found
 */
export function findGridCell(
  grid: SensitivityGrid,
  cdr: number,
  cpr: number
): SensitivityGridCell | undefined {
  const cdrIndex = CDR_AXIS.indexOf(cdr);
  const cprIndex = CPR_AXIS.indexOf(cpr);

  if (cdrIndex === -1 || cprIndex === -1) {
    return undefined;
  }

  return grid[cdrIndex][cprIndex];
}
