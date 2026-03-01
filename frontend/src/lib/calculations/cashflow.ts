// ============================================================================
// Cash Flow Projection Module
// Projects monthly cash flows for a loan portfolio given assumptions
// ============================================================================

import type { CashFlowInput, MonthlyCashFlow } from '../types';
import {
  validateUPB,
  validateWAC,
  validateWAM,
  validateAnnualRate,
  validateLossSeverity,
} from './precision';

/**
 * Project monthly cash flows for a loan portfolio
 *
 * Uses standard amortization with prepayments and defaults:
 * - Scheduled payments follow level pay amortization
 * - Prepayments use SMM (Single Monthly Mortality) derived from CPR
 * - Defaults use MDR (Monthly Default Rate) derived from CDR
 * - Recoveries lag defaults by a specified period
 *
 * @param input - Cash flow projection parameters
 * @returns Array of monthly cash flows
 * @throws Error if input parameters are invalid
 */
export function projectCashFlows(input: CashFlowInput): MonthlyCashFlow[] {
  const { upb, wac, wam, cdr, cpr, lossSeverity, recoveryLag } = input;

  // Validate inputs for financial accuracy
  validateUPB(upb);
  validateWAC(wac);
  validateWAM(wam);
  validateAnnualRate(cdr, 'CDR');
  validateAnnualRate(cpr, 'CPR');
  validateLossSeverity(lossSeverity);

  if (recoveryLag < 0 || recoveryLag > 24) {
    throw new Error(`Recovery lag must be between 0 and 24 months, got ${recoveryLag}`);
  }

  // Convert annual rates to monthly
  const smm = 1 - Math.pow(1 - cpr, 1/12);  // Single Monthly Mortality
  const mdr = 1 - Math.pow(1 - cdr, 1/12);  // Monthly Default Rate
  const monthlyRate = wac / 12;

  const cashFlows: MonthlyCashFlow[] = [];
  let balance = upb;
  const defaultQueue: number[] = new Array(recoveryLag).fill(0);

  const maxMonths = Math.ceil(wam) + 12; // Add buffer for prepayments

  for (let month = 1; month <= maxMonths && balance > 0.01; month++) {
    const remainingMonths = Math.max(wam - month + 1, 1);

    // Scheduled payment (level pay amortization)
    const scheduledPayment = balance * (
      monthlyRate / (1 - Math.pow(1 + monthlyRate, -remainingMonths))
    );

    const scheduledInterest = balance * monthlyRate;
    const scheduledPrincipal = Math.min(scheduledPayment - scheduledInterest, balance);

    // Prepayment (applied to balance after scheduled principal)
    const prepayment = (balance - scheduledPrincipal) * smm;

    // Default (applied to balance after scheduled principal and prepayment)
    const defaultPrincipal = (balance - scheduledPrincipal - prepayment) * mdr;

    // Recovery (from defaults N months ago)
    defaultQueue.push(defaultPrincipal);
    const recoveredDefault = defaultQueue.shift() || 0;
    const recovery = recoveredDefault * (1 - lossSeverity);

    // Ending balance
    const endingBalance = Math.max(
      balance - scheduledPrincipal - prepayment - defaultPrincipal,
      0
    );

    // Net cash flow to investor (principal + interest + prepayment + recovery)
    const netCashFlow = scheduledPrincipal + scheduledInterest + prepayment + recovery;

    cashFlows.push({
      month,
      beginningBalance: balance,
      scheduledPrincipal,
      scheduledInterest,
      prepayment,
      defaultPrincipal,
      recovery,
      endingBalance,
      netCashFlow,
    });

    balance = endingBalance;

    // Break if balance is essentially zero
    if (balance < 0.01) break;
  }

  return cashFlows;
}

/**
 * Calculate summary statistics from projected cash flows
 *
 * Returns unrounded values for maximum precision. Rounding should be
 * applied at display time using roundToCents() utility.
 *
 * @param cashFlows - Array of monthly cash flows
 * @returns Summary statistics
 */
export function calculateCashFlowSummary(cashFlows: MonthlyCashFlow[]) {
  const totalPrincipal = cashFlows.reduce((sum, cf) => sum + cf.scheduledPrincipal, 0);
  const totalInterest = cashFlows.reduce((sum, cf) => sum + cf.scheduledInterest, 0);
  const totalPrepayment = cashFlows.reduce((sum, cf) => sum + cf.prepayment, 0);
  const totalDefault = cashFlows.reduce((sum, cf) => sum + cf.defaultPrincipal, 0);
  const totalRecovery = cashFlows.reduce((sum, cf) => sum + cf.recovery, 0);
  const totalCashFlow = cashFlows.reduce((sum, cf) => sum + cf.netCashFlow, 0);

  return {
    totalPrincipal,
    totalInterest,
    totalPrepayment,
    totalDefault,
    totalRecovery,
    totalCashFlow,
    months: cashFlows.length,
    finalBalance: cashFlows[cashFlows.length - 1]?.endingBalance || 0,
  };
}
