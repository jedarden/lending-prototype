import { describe, it, expect } from 'vitest';
import { projectCashFlows, calculateCashFlowSummary } from '../../src/lib/calculations/cashflow';
import type { CashFlowInput, MonthlyCashFlow } from '../../src/lib/types';

describe('projectCashFlows', () => {
  const baseInput: CashFlowInput = {
    upb: 1000000,
    wac: 0.05,
    wam: 360,
    cdr: 0.02,
    cpr: 0.10,
    lossSeverity: 0.30,
    recoveryLag: 12,
  };

  it('should convert annual rates to monthly rates correctly', () => {
    // Test the CPR to SMM conversion: SMM = 1 - (1 - CPR)^(1/12)
    const testCases = [
      { annual: 0.10, expected: 1 - Math.pow(1 - 0.10, 1/12) },  // 10% CPR
      { annual: 0.20, expected: 1 - Math.pow(1 - 0.20, 1/12) },  // 20% CPR
      { annual: 0.05, expected: 1 - Math.pow(1 - 0.05, 1/12) },  // 5% CPR
      { annual: 0, expected: 0 },                                 // 0% CPR
    ];

    for (const tc of testCases) {
      const input: CashFlowInput = {
        ...baseInput,
        cpr: tc.annual,
        cdr: 0,  // Isolate prepayment
      };

      const cashFlows = projectCashFlows(input);
      const firstMonth = cashFlows[0];

      // Calculate expected prepayment using SMM
      const balanceAfterScheduled = firstMonth.beginningBalance - firstMonth.scheduledPrincipal;
      const expectedPrepayment = balanceAfterScheduled * tc.expected;

      expect(firstMonth.prepayment).toBeCloseTo(expectedPrepayment, 2);
    }

    // Test the CDR to MDR conversion: MDR = 1 - (1 - CDR)^(1/12)
    const defaultTestCases = [
      { annual: 0.02, expected: 1 - Math.pow(1 - 0.02, 1/12) },  // 2% CDR
      { annual: 0.05, expected: 1 - Math.pow(1 - 0.05, 1/12) },  // 5% CDR
      { annual: 0, expected: 0 },                                 // 0% CDR
    ];

    for (const tc of defaultTestCases) {
      const input: CashFlowInput = {
        ...baseInput,
        cdr: tc.annual,
        cpr: 0,  // Isolate defaults
      };

      const cashFlows = projectCashFlows(input);
      const firstMonth = cashFlows[0];

      // Calculate expected default using MDR
      const balanceAfterScheduled = firstMonth.beginningBalance - firstMonth.scheduledPrincipal;
      const expectedDefault = balanceAfterScheduled * tc.expected;

      expect(firstMonth.defaultPrincipal).toBeCloseTo(expectedDefault, 2);
    }
  });

  it('should return an array of monthly cash flows', () => {
    const cashFlows = projectCashFlows(baseInput);

    expect(cashFlows).toBeInstanceOf(Array);
    expect(cashFlows.length).toBeGreaterThan(0);
    expect(cashFlows[0]).toHaveProperty('month');
    expect(cashFlows[0]).toHaveProperty('beginningBalance');
    expect(cashFlows[0]).toHaveProperty('scheduledPrincipal');
    expect(cashFlows[0]).toHaveProperty('scheduledInterest');
    expect(cashFlows[0]).toHaveProperty('prepayment');
    expect(cashFlows[0]).toHaveProperty('defaultPrincipal');
    expect(cashFlows[0]).toHaveProperty('recovery');
    expect(cashFlows[0]).toHaveProperty('endingBalance');
    expect(cashFlows[0]).toHaveProperty('netCashFlow');
  });

  it('should have first month beginning balance equal to UPB', () => {
    const cashFlows = projectCashFlows(baseInput);

    expect(cashFlows[0].beginningBalance).toBe(baseInput.upb);
  });

  it('should have balance decrease monotonically', () => {
    const cashFlows = projectCashFlows(baseInput);

    for (let i = 0; i < cashFlows.length; i++) {
      const cf = cashFlows[i];

      // Ending balance should be less than or equal to beginning balance
      expect(cf.endingBalance).toBeLessThanOrEqual(cf.beginningBalance);

      // Each month's beginning balance should match previous month's ending balance
      if (i > 0) {
        expect(cf.beginningBalance).toBeCloseTo(cashFlows[i - 1].endingBalance, 2);
      }
    }
  });

  it('should have final balance close to zero', () => {
    const cashFlows = projectCashFlows(baseInput);
    const finalCashFlow = cashFlows[cashFlows.length - 1];

    // Final balance should be less than 0.01 (1 cent)
    expect(finalCashFlow.endingBalance).toBeLessThan(0.01);
  });

  it('should have sum of all principal outflows equal to UPB', () => {
    const cashFlows = projectCashFlows(baseInput);

    const totalScheduledPrincipal = cashFlows.reduce((sum, cf) => sum + cf.scheduledPrincipal, 0);
    const totalPrepayment = cashFlows.reduce((sum, cf) => sum + cf.prepayment, 0);
    const totalDefault = cashFlows.reduce((sum, cf) => sum + cf.defaultPrincipal, 0);

    const totalPrincipalOutflow = totalScheduledPrincipal + totalPrepayment + totalDefault;

    // Total principal outflow should equal UPB (within a small tolerance for floating point arithmetic)
    expect(totalPrincipalOutflow).toBeCloseTo(baseInput.upb, 2);
  });

  it('should calculate correct scheduled payment for first month', () => {
    const cashFlows = projectCashFlows(baseInput);
    const firstCashFlow = cashFlows[0];

    const monthlyRate = baseInput.wac / 12;
    const expectedScheduledPayment = baseInput.upb * (
      monthlyRate / (1 - Math.pow(1 + monthlyRate, -baseInput.wam))
    );
    const expectedScheduledInterest = baseInput.upb * monthlyRate;
    const expectedScheduledPrincipal = expectedScheduledPayment - expectedScheduledInterest;

    expect(firstCashFlow.scheduledInterest).toBeCloseTo(expectedScheduledInterest, 2);
    expect(firstCashFlow.scheduledPrincipal).toBeCloseTo(expectedScheduledPrincipal, 2);
  });

  it('should apply prepayment rate correctly', () => {
    const cashFlows = projectCashFlows(baseInput);
    const firstCashFlow = cashFlows[0];

    // SMM = 1 - (1 - CPR)^(1/12)
    const smm = 1 - Math.pow(1 - baseInput.cpr, 1/12);

    // Prepayment is applied to remaining balance after scheduled principal
    const balanceAfterScheduled = firstCashFlow.beginningBalance - firstCashFlow.scheduledPrincipal;
    const expectedPrepayment = balanceAfterScheduled * smm;

    expect(firstCashFlow.prepayment).toBeCloseTo(expectedPrepayment, 2);
  });

  it('should apply default rate correctly', () => {
    const cashFlows = projectCashFlows(baseInput);
    const firstCashFlow = cashFlows[0];

    // MDR = 1 - (1 - CDR)^(1/12)
    const mdr = 1 - Math.pow(1 - baseInput.cdr, 1/12);

    // Default is applied to remaining balance after scheduled principal and prepayment
    const balanceAfterPrepay = firstCashFlow.beginningBalance - firstCashFlow.scheduledPrincipal - firstCashFlow.prepayment;
    const expectedDefault = balanceAfterPrepay * mdr;

    expect(firstCashFlow.defaultPrincipal).toBeCloseTo(expectedDefault, 2);
  });

  it('should delay recoveries by recovery lag', () => {
    const cashFlows = projectCashFlows(baseInput);

    // First recoveryLag months should have zero recovery
    for (let i = 0; i < baseInput.recoveryLag; i++) {
      expect(cashFlows[i].recovery).toBe(0);
    }

    // After recovery lag, should have non-zero recoveries (if there were defaults)
    if (cashFlows.length > baseInput.recoveryLag) {
      const hasRecoveries = cashFlows.slice(baseInput.recoveryLag).some(cf => cf.recovery > 0);
      expect(hasRecoveries).toBe(true);
    }
  });

  it('should apply loss severity to recoveries', () => {
    const cashFlows = projectCashFlows(baseInput);

    // Find first non-zero recovery
    const recoveryMonth = cashFlows.findIndex(cf => cf.recovery > 0);

    if (recoveryMonth >= 0) {
      const defaultMonth = recoveryMonth - baseInput.recoveryLag;

      if (defaultMonth >= 0) {
        const defaultAmount = cashFlows[defaultMonth].defaultPrincipal;
        const recoveryAmount = cashFlows[recoveryMonth].recovery;
        const expectedRecovery = defaultAmount * (1 - baseInput.lossSeverity);

        expect(recoveryAmount).toBeCloseTo(expectedRecovery, 2);
      }
    }
  });

  it('should verify month 7 receives month 1 recovery when lag=6', () => {
    const lag6Input: CashFlowInput = {
      ...baseInput,
      recoveryLag: 6,
    };

    const cashFlows = projectCashFlows(lag6Input);

    // Verify first 6 months have zero recovery
    for (let i = 0; i < 6; i++) {
      expect(cashFlows[i].recovery).toBe(0);
    }

    // Verify month 7 (index 6) receives recovery from month 1 (index 0)
    const month1Default = cashFlows[0].defaultPrincipal;
    const month7Recovery = cashFlows[6].recovery;
    const expectedRecovery = month1Default * (1 - lag6Input.lossSeverity);

    expect(month7Recovery).toBeCloseTo(expectedRecovery, 2);

    // Verify month 8 receives recovery from month 2
    const month2Default = cashFlows[1].defaultPrincipal;
    const month8Recovery = cashFlows[7].recovery;
    const expectedRecovery2 = month2Default * (1 - lag6Input.lossSeverity);

    expect(month8Recovery).toBeCloseTo(expectedRecovery2, 2);
  });

  it('should calculate net cash flow correctly', () => {
    const cashFlows = projectCashFlows(baseInput);

    for (const cf of cashFlows) {
      const expectedNetCashFlow = cf.scheduledPrincipal + cf.scheduledInterest + cf.prepayment + cf.recovery;
      expect(cf.netCashFlow).toBeCloseTo(expectedNetCashFlow, 2);
    }
  });

  it('should handle zero CPR and CDR', () => {
    const zeroInput: CashFlowInput = {
      ...baseInput,
      cdr: 0,
      cpr: 0,
    };

    const cashFlows = projectCashFlows(zeroInput);

    expect(cashFlows).toBeInstanceOf(Array);
    expect(cashFlows.length).toBeGreaterThan(0);

    // With zero CPR and CDR, there should be no prepayments or defaults
    for (const cf of cashFlows) {
      expect(cf.prepayment).toBe(0);
      expect(cf.defaultPrincipal).toBe(0);
      expect(cf.recovery).toBe(0);
    }
  });

  it('should handle high CPR (fast prepayment)', () => {
    const highCPRInput: CashFlowInput = {
      ...baseInput,
      cpr: 0.50,  // 50% annual prepayment
      cdr: 0,
    };

    const cashFlows = projectCashFlows(highCPRInput);

    expect(cashFlows).toBeInstanceOf(Array);

    // With high CPR, loan should pay off much faster
    expect(cashFlows.length).toBeLessThan(baseInput.wam);
  });

  it('should handle short WAM', () => {
    const shortWAMInput: CashFlowInput = {
      ...baseInput,
      wam: 12,  // 1 year remaining
    };

    const cashFlows = projectCashFlows(shortWAMInput);

    expect(cashFlows).toBeInstanceOf(Array);
    expect(cashFlows.length).toBeLessThanOrEqual(24);  // Should complete within reasonable time
  });

  it('should handle 100% prepayment in month 1 (extreme prepay)', () => {
    const fullPrepayInput: CashFlowInput = {
      ...baseInput,
      cpr: 1.0,  // 100% annual prepayment rate
      cdr: 0,    // No defaults for cleaner test
    };

    const cashFlows = projectCashFlows(fullPrepayInput);

    expect(cashFlows).toBeInstanceOf(Array);

    // With 100% CPR, the loan should pay off very quickly (typically 1-2 months)
    expect(cashFlows.length).toBeLessThanOrEqual(3);

    // First month should have:
    const firstMonth = cashFlows[0];
    expect(firstMonth.scheduledPrincipal).toBeGreaterThan(0);
    expect(firstMonth.scheduledInterest).toBeGreaterThan(0);

    // Most of the balance should prepay
    expect(firstMonth.prepayment).toBeGreaterThan(0);

    // No defaults
    expect(firstMonth.defaultPrincipal).toBe(0);

    // Final balance should be close to zero
    const finalMonth = cashFlows[cashFlows.length - 1];
    expect(finalMonth.endingBalance).toBeLessThan(0.01);

    // Total principal outflow should equal UPB
    const totalPrincipalOut = cashFlows.reduce((sum, cf) =>
      sum + cf.scheduledPrincipal + cf.prepayment + cf.defaultPrincipal, 0
    );
    expect(totalPrincipalOut).toBeCloseTo(baseInput.upb, 2);
  });
});

describe('calculateCashFlowSummary', () => {
  const baseInput: CashFlowInput = {
    upb: 1000000,
    wac: 0.05,
    wam: 360,
    cdr: 0.02,
    cpr: 0.10,
    lossSeverity: 0.30,
    recoveryLag: 12,
  };

  it('should calculate correct summary statistics', () => {
    const cashFlows = projectCashFlows(baseInput);
    const summary = calculateCashFlowSummary(cashFlows);

    expect(summary).toHaveProperty('totalPrincipal');
    expect(summary).toHaveProperty('totalInterest');
    expect(summary).toHaveProperty('totalPrepayment');
    expect(summary).toHaveProperty('totalDefault');
    expect(summary).toHaveProperty('totalRecovery');
    expect(summary).toHaveProperty('totalCashFlow');
    expect(summary).toHaveProperty('months');
    expect(summary).toHaveProperty('finalBalance');
  });

  it('should have totalPrincipal + totalPrepayment + totalDefault equal to UPB', () => {
    const cashFlows = projectCashFlows(baseInput);
    const summary = calculateCashFlowSummary(cashFlows);

    const totalPrincipalOutflow = summary.totalPrincipal + summary.totalPrepayment + summary.totalDefault;

    expect(totalPrincipalOutflow).toBeCloseTo(baseInput.upb, 2);
  });

  it('should have months equal to cashFlows length', () => {
    const cashFlows = projectCashFlows(baseInput);
    const summary = calculateCashFlowSummary(cashFlows);

    expect(summary.months).toBe(cashFlows.length);
  });

  it('should have finalBalance close to zero', () => {
    const cashFlows = projectCashFlows(baseInput);
    const summary = calculateCashFlowSummary(cashFlows);

    expect(summary.finalBalance).toBeLessThan(0.01);
  });

  it('should calculate totalCashFlow as sum of all net cash flows', () => {
    const cashFlows = projectCashFlows(baseInput);
    const summary = calculateCashFlowSummary(cashFlows);

    const expectedTotalCashFlow = cashFlows.reduce((sum, cf) => sum + cf.netCashFlow, 0);

    expect(summary.totalCashFlow).toBeCloseTo(expectedTotalCashFlow, 2);
  });
});
