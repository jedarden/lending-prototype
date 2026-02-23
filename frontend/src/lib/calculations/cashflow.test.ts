import { describe, it, expect } from 'vitest';
import { projectCashFlows, calculateCashFlowSummary } from './cashflow';
import type { CashFlowInput } from '../types';

describe('projectCashFlows', () => {
  const baseInput: CashFlowInput = {
    upb: 100000,
    wac: 0.06, // 6% annual
    wam: 120, // 120 months (10 years)
    cdr: 0.05, // 5% annual default rate
    cpr: 0.10, // 10% annual prepayment rate
    lossSeverity: 0.40, // 40% loss severity
    recoveryLag: 6, // 6 month recovery lag
  };

  it('generates monthly cash flows', () => {
    const cashFlows = projectCashFlows(baseInput);

    expect(cashFlows.length).toBeGreaterThan(0);
    expect(cashFlows.length).toBeLessThanOrEqual(132); // WAM + buffer

    // First month should have beginning balance = UPB
    expect(cashFlows[0].beginningBalance).toBe(100000);
  });

  it('calculates correct monthly interest', () => {
    const cashFlows = projectCashFlows(baseInput);
    const firstMonth = cashFlows[0];

    const expectedInterest = 100000 * (0.06 / 12); // $500
    expect(firstMonth.scheduledInterest).toBeCloseTo(expectedInterest, 1);
  });

  it('decreases balance over time', () => {
    const cashFlows = projectCashFlows(baseInput);

    // Balance should decrease monotonically
    for (let i = 1; i < cashFlows.length; i++) {
      expect(cashFlows[i].beginningBalance).toBeLessThanOrEqual(
        cashFlows[i - 1].beginningBalance
      );
    }

    // Final balance should be near zero
    const finalBalance = cashFlows[cashFlows.length - 1].endingBalance;
    expect(finalBalance).toBeLessThan(100); // Within $100 of zero
  });

  it('includes prepayments when CPR > 0', () => {
    const cashFlows = projectCashFlows(baseInput);

    // Early months should have prepayment > 0
    const hasPreps = cashFlows.slice(0, 50).some(cf => cf.prepayment > 0);
    expect(hasPreps).toBe(true);
  });

  it('includes defaults when CDR > 0', () => {
    const cashFlows = projectCashFlows(baseInput);

    // Early months should have defaults > 0
    const hasDefaults = cashFlows.slice(0, 50).some(cf => cf.defaultPrincipal > 0);
    expect(hasDefaults).toBe(true);
  });

  it('includes recoveries after lag period', () => {
    const input = { ...baseInput, recoveryLag: 3 };
    const cashFlows = projectCashFlows(input);

    // Recoveries should start after lag period
    const hasRecovery = cashFlows.slice(4, 50).some(cf => cf.recovery > 0);
    expect(hasRecovery).toBe(true);

    // No recoveries in first N months (lag period)
    for (let i = 0; i < 3; i++) {
      expect(cashFlows[i].recovery).toBe(0);
    }
  });

  it('handles zero CPR (no prepayments)', () => {
    const input = { ...baseInput, cpr: 0 };
    const cashFlows = projectCashFlows(input);

    // All prepayments should be zero
    cashFlows.forEach(cf => {
      expect(cf.prepayment).toBe(0);
    });
  });

  it('handles zero CDR (no defaults)', () => {
    const input = { ...baseInput, cdr: 0 };
    const cashFlows = projectCashFlows(input);

    // All defaults should be zero
    cashFlows.forEach(cf => {
      expect(cf.defaultPrincipal).toBe(0);
      expect(cf.recovery).toBe(0); // No recoveries if no defaults
    });
  });

  it('handles 100% loss severity (no recoveries)', () => {
    const input = { ...baseInput, lossSeverity: 1.0 };
    const cashFlows = projectCashFlows(input);

    // All recoveries should be zero
    cashFlows.forEach(cf => {
      expect(cf.recovery).toBe(0);
    });
  });

  it('handles 0% loss severity (full recoveries)', () => {
    const input = { ...baseInput, lossSeverity: 0, recoveryLag: 1 };
    const cashFlows = projectCashFlows(input);

    // Recovery should equal prior period's default
    if (cashFlows.length > 2) {
      const month1Default = cashFlows[0].defaultPrincipal;
      const month2Recovery = cashFlows[1].recovery;
      expect(month2Recovery).toBeCloseTo(month1Default, 1);
    }
  });

  it('maintains balance consistency', () => {
    const cashFlows = projectCashFlows(baseInput);

    // For each month: endingBalance = beginningBalance - scheduled - prepayment - default
    cashFlows.forEach(cf => {
      const expectedEnding = cf.beginningBalance
        - cf.scheduledPrincipal
        - cf.prepayment
        - cf.defaultPrincipal;

      expect(cf.endingBalance).toBeCloseTo(expectedEnding, 1);
    });
  });

  it('calculates net cash flow correctly', () => {
    const cashFlows = projectCashFlows(baseInput);

    // Net cash flow = scheduled + interest + prepayment + recovery
    cashFlows.forEach(cf => {
      const expected = cf.scheduledPrincipal + cf.scheduledInterest
        + cf.prepayment + cf.recovery;

      expect(cf.netCashFlow).toBeCloseTo(expected, 1);
    });
  });
});

describe('calculateCashFlowSummary', () => {
  const baseInput: CashFlowInput = {
    upb: 100000,
    wac: 0.06,
    wam: 120,
    cdr: 0.05,
    cpr: 0.10,
    lossSeverity: 0.40,
    recoveryLag: 6,
  };

  it('calculates correct totals', () => {
    const cashFlows = projectCashFlows(baseInput);
    const summary = calculateCashFlowSummary(cashFlows);

    expect(summary.totalPrincipal).toBeGreaterThan(0);
    expect(summary.totalInterest).toBeGreaterThan(0);
    expect(summary.totalPrepayment).toBeGreaterThan(0);
    expect(summary.totalDefault).toBeGreaterThan(0);
    expect(summary.totalRecovery).toBeGreaterThan(0);
    expect(summary.totalCashFlow).toBeGreaterThan(0);
  });

  it('sums principal components close to UPB', () => {
    const cashFlows = projectCashFlows(baseInput);
    const summary = calculateCashFlowSummary(cashFlows);

    // Total principal returned = scheduled + prepayment + recovery - defaults
    // Should approximately equal initial UPB (within loss severity)
    const totalPrincipalReturned = summary.totalPrincipal
      + summary.totalPrepayment
      + summary.totalRecovery;

    // Should be less than UPB due to defaults and loss severity
    expect(totalPrincipalReturned).toBeLessThan(baseInput.upb);
    expect(totalPrincipalReturned).toBeGreaterThan(baseInput.upb * 0.85); // At least 85%
  });

  it('calculates correct number of months', () => {
    const cashFlows = projectCashFlows(baseInput);
    const summary = calculateCashFlowSummary(cashFlows);

    expect(summary.months).toBe(cashFlows.length);
  });

  it('returns final balance near zero', () => {
    const cashFlows = projectCashFlows(baseInput);
    const summary = calculateCashFlowSummary(cashFlows);

    expect(summary.finalBalance).toBeLessThan(100);
    expect(summary.finalBalance).toBeGreaterThanOrEqual(0);
  });

  it('handles edge case: empty cash flows', () => {
    const summary = calculateCashFlowSummary([]);

    expect(summary.totalPrincipal).toBe(0);
    expect(summary.totalInterest).toBe(0);
    expect(summary.totalCashFlow).toBe(0);
    expect(summary.months).toBe(0);
    expect(summary.finalBalance).toBe(0);
  });
});

describe('SMM/MDR conversions', () => {
  it('converts CPR to SMM correctly', () => {
    // 10% CPR should convert to ~0.874% SMM
    // Formula: SMM = 1 - (1 - CPR)^(1/12)
    const cpr = 0.10;
    const smm = 1 - Math.pow(1 - cpr, 1/12);

    expect(smm).toBeCloseTo(0.00874, 4);
  });

  it('converts CDR to MDR correctly', () => {
    // 5% CDR should convert to ~0.427% MDR
    const cdr = 0.05;
    const mdr = 1 - Math.pow(1 - cdr, 1/12);

    expect(mdr).toBeCloseTo(0.00427, 5);
  });

  it('verifies SMM compounds back to CPR', () => {
    const cpr = 0.10;
    const smm = 1 - Math.pow(1 - cpr, 1/12);
    const cprCheck = 1 - Math.pow(1 - smm, 12);

    expect(cprCheck).toBeCloseTo(cpr, 5);
  });

  it('verifies MDR compounds back to CDR', () => {
    const cdr = 0.05;
    const mdr = 1 - Math.pow(1 - cdr, 1/12);
    const cdrCheck = 1 - Math.pow(1 - mdr, 12);

    expect(cdrCheck).toBeCloseTo(cdr, 5);
  });
});

describe('Recovery lag implementation', () => {
  it('delays recoveries by correct number of months', () => {
    const input: CashFlowInput = {
      upb: 100000,
      wac: 0.06,
      wam: 120,
      cdr: 0.10, // High default rate to make it visible
      cpr: 0,
      lossSeverity: 0.40,
      recoveryLag: 3,
    };

    const cashFlows = projectCashFlows(input);

    // Month 1 has a default, month 4 should have corresponding recovery
    if (cashFlows.length >= 4) {
      const month1Default = cashFlows[0].defaultPrincipal;
      const month4Recovery = cashFlows[3].recovery;

      const expectedRecovery = month1Default * (1 - input.lossSeverity);
      expect(month4Recovery).toBeCloseTo(expectedRecovery, 1);
    }
  });
});
