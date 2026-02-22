/**
 * Tests for rate conversion utilities (annual <-> monthly)
 *
 * Key Test Cases:
 * 1. Standard conversion: 12% annual → ~0.948% monthly
 * 2. Edge cases: 0%, 100%
 * 3. Round-trip verification: annual → monthly → annual
 * 4. Compounding verification: (1 - monthly)^12 = (1 - annual)
 */

import { describe, it, expect } from 'vitest';
import { annualToMonthly, monthlyToAnnual } from '../../src/lib/calculations/rates';

describe('annualToMonthly', () => {
  it('converts 12% annual to approximately 1% monthly', () => {
    const monthly = annualToMonthly(0.12);
    // 12% annual should give ~1.06% monthly (close to 1%, but not exact due to compounding)
    expect(monthly).toBeGreaterThan(0.010);
    expect(monthly).toBeLessThan(0.011);
    expect(monthly).toBeCloseTo(0.010596, 5); // ~1.06%
  });

  it('converts common annual rates correctly', () => {
    // 6% annual
    const monthly6 = annualToMonthly(0.06);
    expect(monthly6).toBeCloseTo(0.005143, 5); // ~0.5143%

    // 24% annual
    const monthly24 = annualToMonthly(0.24);
    expect(monthly24).toBeCloseTo(0.022610, 5); // ~2.261%
  });

  it('handles 0% annual rate', () => {
    expect(annualToMonthly(0.0)).toBe(0);
  });

  it('handles negative annual rates (returns 0)', () => {
    expect(annualToMonthly(-0.05)).toBe(0);
  });

  it('handles 100% annual rate', () => {
    expect(annualToMonthly(1.0)).toBe(1);
  });

  it('handles rates exceeding 100% (returns 1)', () => {
    expect(annualToMonthly(1.5)).toBe(1);
  });

  it('verifies compounding relationship: (1 - monthly)^12 = (1 - annual)', () => {
    const annual = 0.12;
    const monthly = annualToMonthly(annual);

    // Compound monthly rate over 12 periods
    const compoundedSurvivalRate = Math.pow(1 - monthly, 12);
    const expectedSurvivalRate = 1 - annual;

    expect(compoundedSurvivalRate).toBeCloseTo(expectedSurvivalRate, 10);
  });

  it('verifies compounding for various rates', () => {
    const testRates = [0.03, 0.06, 0.09, 0.15, 0.20, 0.30];

    testRates.forEach(annual => {
      const monthly = annualToMonthly(annual);
      const compoundedSurvivalRate = Math.pow(1 - monthly, 12);
      const expectedSurvivalRate = 1 - annual;

      expect(compoundedSurvivalRate).toBeCloseTo(expectedSurvivalRate, 10);
    });
  });
});

describe('monthlyToAnnual', () => {
  it('converts 1% monthly to approximately 11.36% annual', () => {
    const annual = monthlyToAnnual(0.01);
    // 1% monthly compounds to ~11.36% annual (not 12%)
    expect(annual).toBeGreaterThan(0.11);
    expect(annual).toBeLessThan(0.12);
    expect(annual).toBeCloseTo(0.113615, 5); // ~11.36%
  });

  it('converts common monthly rates correctly', () => {
    // 0.5% monthly
    const annual05 = monthlyToAnnual(0.005);
    expect(annual05).toBeCloseTo(0.058377, 5); // ~5.84%

    // 2% monthly
    const annual2 = monthlyToAnnual(0.02);
    expect(annual2).toBeCloseTo(0.215283, 5); // ~21.53%
  });

  it('handles 0% monthly rate', () => {
    expect(monthlyToAnnual(0.0)).toBe(0);
  });

  it('handles 100% monthly rate', () => {
    expect(monthlyToAnnual(1.0)).toBe(1);
  });

  it('demonstrates non-linear relationship', () => {
    // 1% monthly does NOT equal 12% annual
    const annual = monthlyToAnnual(0.01);
    expect(annual).not.toBeCloseTo(0.12);
    expect(annual).toBeCloseTo(0.113615, 5);
  });
});

describe('Round-trip conversions', () => {
  it('round-trip: annual → monthly → annual (preserves original)', () => {
    const testRates = [0.03, 0.06, 0.09, 0.12, 0.15, 0.20, 0.24, 0.30];

    testRates.forEach(original => {
      const monthly = annualToMonthly(original);
      const backToAnnual = monthlyToAnnual(monthly);

      expect(backToAnnual).toBeCloseTo(original, 10);
    });
  });

  it('round-trip: monthly → annual → monthly (preserves original)', () => {
    const testRates = [0.005, 0.01, 0.015, 0.02, 0.025, 0.03];

    testRates.forEach(original => {
      const annual = monthlyToAnnual(original);
      const backToMonthly = annualToMonthly(annual);

      expect(backToMonthly).toBeCloseTo(original, 10);
    });
  });
});

describe('Edge cases', () => {
  it('handles very small rates', () => {
    const monthly = annualToMonthly(0.0001);
    expect(monthly).toBeGreaterThan(0);
    expect(monthly).toBeLessThan(0.0001);

    // Verify round-trip
    const backToAnnual = monthlyToAnnual(monthly);
    expect(backToAnnual).toBeCloseTo(0.0001, 10);
  });

  it('handles rates close to 100%', () => {
    const monthly = annualToMonthly(0.99);
    expect(monthly).toBeGreaterThan(0);
    expect(monthly).toBeLessThan(1);

    // Verify compounding
    const compoundedSurvivalRate = Math.pow(1 - monthly, 12);
    expect(compoundedSurvivalRate).toBeCloseTo(0.01, 10);
  });

  it('handles boundary conditions consistently', () => {
    // Just below 0
    expect(annualToMonthly(-0.0001)).toBe(0);

    // Just above 1
    expect(annualToMonthly(1.0001)).toBe(1);

    // Exactly 0
    expect(annualToMonthly(0)).toBe(0);
    expect(monthlyToAnnual(0)).toBe(0);

    // Exactly 1
    expect(annualToMonthly(1)).toBe(1);
    expect(monthlyToAnnual(1)).toBe(1);
  });
});

describe('Verification test case from task', () => {
  it('verifies 12% annual → ~1% monthly (as specified in bead)', () => {
    const annual = 0.12;
    const monthly = annualToMonthly(annual);

    // Should be close to 1% (0.01), but not exactly 1%
    expect(monthly).toBeCloseTo(0.01, 1); // Within 0.1 percentage points

    // More precise: should be ~1.06%
    expect(monthly).toBeCloseTo(0.010596, 5);

    // Verify the compounding relationship
    const compounded = 1 - Math.pow(1 - monthly, 12);
    expect(compounded).toBeCloseTo(annual, 10);
  });
});
