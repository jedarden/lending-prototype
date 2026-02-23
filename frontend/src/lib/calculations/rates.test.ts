import { describe, it, expect } from 'vitest';
import { annualToMonthly, monthlyToAnnual } from './rates';

describe('annualToMonthly', () => {
  it('converts 12% annual to ~1.06% monthly', () => {
    const monthly = annualToMonthly(0.12);
    expect(monthly).toBeCloseTo(0.01060, 5);
  });

  it('converts 10% annual to correct monthly rate', () => {
    const monthly = annualToMonthly(0.10);
    // 1 - (1 - 0.10)^(1/12) = 1 - 0.90^(1/12) ≈ 0.00874
    expect(monthly).toBeCloseTo(0.00874, 5);
  });

  it('converts 5% annual to correct monthly rate', () => {
    const monthly = annualToMonthly(0.05);
    expect(monthly).toBeCloseTo(0.00427, 5);
  });

  it('handles zero rate', () => {
    expect(annualToMonthly(0)).toBe(0);
  });

  it('handles 100% rate', () => {
    expect(annualToMonthly(1)).toBe(1);
  });

  it('handles negative rate as zero', () => {
    expect(annualToMonthly(-0.05)).toBe(0);
  });

  it('handles rate > 100% as 1', () => {
    expect(annualToMonthly(1.5)).toBe(1);
  });

  it('produces non-linear conversion', () => {
    // Verify it's NOT simply dividing by 12
    const monthly = annualToMonthly(0.12);
    expect(monthly).not.toBeCloseTo(0.01, 5); // NOT 1%
    expect(monthly).toBeCloseTo(0.01060, 5); // Actually ~1.06%
  });
});

describe('monthlyToAnnual', () => {
  it('converts 1% monthly to ~11.36% annual', () => {
    const annual = monthlyToAnnual(0.01);
    // 1 - (1 - 0.01)^12 = 1 - 0.99^12 ≈ 0.1136
    expect(annual).toBeCloseTo(0.1136, 4);
  });

  it('converts 0.5% monthly to correct annual rate', () => {
    const annual = monthlyToAnnual(0.005);
    // 1 - (1 - 0.005)^12 = 1 - 0.995^12 ≈ 0.05838
    expect(annual).toBeCloseTo(0.05838, 4);
  });

  it('handles zero rate', () => {
    expect(monthlyToAnnual(0)).toBe(0);
  });

  it('handles 100% monthly rate', () => {
    expect(monthlyToAnnual(1)).toBe(1);
  });

  it('produces correct compounding', () => {
    // 2% monthly should NOT be 24% annual (that's simple interest)
    const annual = monthlyToAnnual(0.02);
    expect(annual).not.toBeCloseTo(0.24, 2);
    // 1 - (1 - 0.02)^12 = 1 - 0.98^12 ≈ 0.2153
    expect(annual).toBeCloseTo(0.2153, 4); // Actually ~21.53%
  });
});

describe('rate conversion round-trip', () => {
  it('converts annual -> monthly -> annual correctly', () => {
    const originalAnnual = 0.12;
    const monthly = annualToMonthly(originalAnnual);
    const backToAnnual = monthlyToAnnual(monthly);

    expect(backToAnnual).toBeCloseTo(originalAnnual, 5);
  });

  it('converts monthly -> annual -> monthly correctly', () => {
    const originalMonthly = 0.01;
    const annual = monthlyToAnnual(originalMonthly);
    const backToMonthly = annualToMonthly(annual);

    expect(backToMonthly).toBeCloseTo(originalMonthly, 5);
  });

  it('handles multiple round-trip conversions', () => {
    const testRates = [0.05, 0.10, 0.12, 0.20, 0.30];

    testRates.forEach(rate => {
      const monthly = annualToMonthly(rate);
      const backToAnnual = monthlyToAnnual(monthly);
      expect(backToAnnual).toBeCloseTo(rate, 5);
    });
  });
});

describe('mathematical relationships', () => {
  it('verifies compounding formula correctness', () => {
    // For annual = 0.12, monthly should satisfy: 0.12 = 1 - (1 - monthly)^12
    const annual = 0.12;
    const monthly = annualToMonthly(annual);

    const calculatedAnnual = 1 - Math.pow(1 - monthly, 12);
    expect(calculatedAnnual).toBeCloseTo(annual, 10);
  });

  it('verifies survival rate interpretation', () => {
    // If 12% default annually, survival rate is 88%
    // Monthly: (0.88)^(1/12) ≈ 0.9894 survival, so 1.06% default monthly
    const cdr = 0.12;
    const survivalAnnual = 1 - cdr; // 0.88
    const survivalMonthly = Math.pow(survivalAnnual, 1/12); // ~0.9894
    const mdr = 1 - survivalMonthly; // ~0.0106

    expect(mdr).toBeCloseTo(annualToMonthly(cdr), 5);
  });

  it('verifies edge case: very small rates', () => {
    // For small rates, monthly ≈ annual / 12 (linear approximation)
    const smallAnnual = 0.001; // 0.1%
    const monthly = annualToMonthly(smallAnnual);
    const linearApprox = smallAnnual / 12;

    // Should be very close for small rates
    expect(Math.abs(monthly - linearApprox) / linearApprox).toBeLessThan(0.05); // Within 5%
  });

  it('verifies edge case: large rates', () => {
    // For large rates, compounding effect is significant
    const largeAnnual = 0.50; // 50%
    const monthly = annualToMonthly(largeAnnual);
    const linearApprox = largeAnnual / 12; // 4.17%

    // Actual monthly should be GREATER than linear approximation for survival rate formula
    // Formula: 1 - (1 - 0.50)^(1/12) = 1 - 0.50^(1/12) ≈ 0.0561
    expect(monthly).toBeGreaterThan(linearApprox);
    expect(monthly).toBeCloseTo(0.0561, 4); // ~5.61%, not 4.17%
  });
});

describe('realistic loan scenarios', () => {
  it('converts typical CPR rates correctly', () => {
    // Common CPR values in mortgage finance
    const cpr10 = annualToMonthly(0.10); // 10% CPR
    const cpr20 = annualToMonthly(0.20); // 20% CPR
    const cpr30 = annualToMonthly(0.30); // 30% CPR

    expect(cpr10).toBeCloseTo(0.00874, 4); // ~0.874% SMM
    expect(cpr20).toBeCloseTo(0.01842, 4); // ~1.842% SMM
    expect(cpr30).toBeCloseTo(0.02929, 4); // ~2.929% SMM
  });

  it('converts typical CDR rates correctly', () => {
    // Common CDR values in consumer lending
    const cdr5 = annualToMonthly(0.05); // 5% CDR
    const cdr10 = annualToMonthly(0.10); // 10% CDR
    const cdr15 = annualToMonthly(0.15); // 15% CDR

    expect(cdr5).toBeCloseTo(0.00427, 4); // ~0.427% MDR
    expect(cdr10).toBeCloseTo(0.00874, 4); // ~0.874% MDR
    expect(cdr15).toBeCloseTo(0.01345, 4); // ~1.345% MDR
  });
});
