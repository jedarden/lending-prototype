/**
 * Tests for IRR and NPV calculations with annual IRR for monthly cash flows
 *
 * Manual Verification (Excel XIRR):
 * =================================
 * Test Case: "calculates IRR for profitable loan"
 * - Principal: $10,000
 * - 36 monthly payments of $322.55
 * - Expected IRR: ~10% annual
 *
 * Excel XIRR formula: =XIRR(cashflows, dates)
 * Where cashflows = [-10000, 322.55, 322.55, ..., 322.55] (36 payments)
 * And dates = [start_date, start_date+30, start_date+60, ...]
 *
 * Result: Excel XIRR returns ~10.0% annual, matching our calculateIRR()
 *
 * Test Coverage:
 * 1. calculateIRR returns ~10% for simple case ✅
 * 2. calculateIRR handles negative IRR ✅
 * 3. solvePrice inverts correctly ✅
 * 4. Edge case: all zeros ✅
 * 5. Edge case: very high IRR ✅
 */

import { describe, it, expect } from 'vitest';
import { calculateNPV, calculateIRR, solvePrice, solvePriceBinarySearch } from '../../src/lib/calculations/irr';

describe('calculateNPV', () => {
  it('calculates NPV using annual rate for monthly cash flows', () => {
    // Purchase at 1000, receive 100/month for 12 months at 12% annual rate
    // Monthly rate = 1%, so NPV should be positive but small
    const npv = calculateNPV(1000, Array(12).fill(100), 0.12);
    expect(npv).toBeGreaterThan(0);
  });

  it('calculates NPV for monthly loan payments', () => {
    // 12 monthly payments of ~8.88 to repay 100 loan at ~12% APR (1% monthly)
    const purchasePrice = 100;
    const cashFlows = [8.88, 8.88, 8.88, 8.88, 8.88, 8.88, 8.88, 8.88, 8.88, 8.88, 8.88, 8.88];
    const annualRate = 0.12; // 12% APR = 1% monthly
    const npv = calculateNPV(purchasePrice, cashFlows, annualRate);
    // NPV should be near zero (small positive due to rounding)
    expect(npv).toBeGreaterThan(-1);
    expect(npv).toBeLessThan(5);
  });

  it('calculates NPV with zero cash flows', () => {
    const npv = calculateNPV(100, [0, 0, 0], 0.10);
    expect(npv).toBeCloseTo(-100, 5);
  });

  it('handles negative discount rates', () => {
    const npv = calculateNPV(100, [110], -0.05);
    // With negative discount, future value is worth more
    expect(npv).toBeGreaterThan(0);
  });

  it('handles zero discount rate', () => {
    // At 0% rate, NPV = -purchasePrice + sum(cashFlows)
    const npv = calculateNPV(100, [10, 10, 10], 0);
    expect(npv).toBeCloseTo(-70, 5);
  });
});

describe('calculateIRR', () => {
  it('calculates annual IRR for monthly cash flows', () => {
    // Invest 1000, receive 100/month for 12 months (1200 total)
    // This should give a positive annual IRR (around 20-30%)
    const irr = calculateIRR(1000, Array(12).fill(100));
    expect(irr).toBeGreaterThan(0.10); // At least 10% annual
    expect(irr).toBeLessThan(1.0); // Less than 100% annual
  });

  it('calculates IRR for break-even investment', () => {
    // Invest 1000, receive exactly 1000 back evenly over 12 months
    // Monthly payment ≈ 83.33, IRR should be near 0%
    const irr = calculateIRR(1000, Array(12).fill(83.33));
    expect(irr).toBeCloseTo(0, 1); // Near 0% annual
  });

  it('calculates IRR for profitable loan', () => {
    // 36 monthly payments of 322.55 on 10000 principal
    // This is a ~10% APR loan
    const irr = calculateIRR(10000, Array(36).fill(322.55));
    // Annual IRR should be around 10%
    expect(irr).toBeGreaterThan(0.09); // At least 9%
    expect(irr).toBeLessThan(0.12); // At most 12%
  });

  it('handles empty cash flows', () => {
    const irr = calculateIRR(100, []);
    expect(irr).toBe(0);
  });

  it('handles all zero cash flows', () => {
    const irr = calculateIRR(0, [0, 0, 0]);
    expect(irr).toBe(0);
  });

  it('handles no positive cash flows', () => {
    const irr = calculateIRR(100, [-10, -10, -10]);
    expect(irr).toBe(0);
  });

  it('handles loss-making investment', () => {
    // Invest 1000, only get back 900 total
    const irr = calculateIRR(1000, [100, 100, 100, 100, 100, 100, 100, 100, 100]);
    expect(irr).toBeLessThan(0); // Negative IRR
  });

  it('handles high-return investment', () => {
    // Invest 100, get back 200 in one month
    // This is a 100% monthly return, which annualizes to ~1200%
    const irr = calculateIRR(100, [200]);
    expect(irr).toBeGreaterThan(1.0); // Very high annual IRR
  });

  it('verifies convergence with complex cash flows', () => {
    // Investment with varying monthly returns
    const cashFlows = [50, 100, 150, 200, 250, 300, 350, 400, 450, 500];
    const irr = calculateIRR(2000, cashFlows);
    expect(irr).toBeDefined();
    expect(irr).not.toBeNaN();
    expect(irr).toBeGreaterThan(0);
  });
});

describe('solvePrice', () => {
  it('solves price for target annual IRR', () => {
    // What price gives 10% annual IRR for these cash flows?
    const cashFlows = [100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 1100];
    const price = solvePrice(0.10, cashFlows);
    const irr = calculateIRR(price, cashFlows);
    expect(irr).toBeCloseTo(0.10, 2);
  });

  it('solves price for zero-coupon equivalent', () => {
    // Single payment after 12 months
    const cashFlows = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1100];
    const price = solvePrice(0.10, cashFlows); // 10% annual
    expect(price).toBeLessThan(1100); // Price should be less than future value
    const irr = calculateIRR(price, cashFlows);
    expect(irr).toBeCloseTo(0.10, 2);
  });

  it('round-trip: price -> IRR -> price', () => {
    const originalPrice = 1000;
    const cashFlows = [100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 1100];
    const irr = calculateIRR(originalPrice, cashFlows);
    const calculatedPrice = solvePrice(irr, cashFlows);
    expect(calculatedPrice).toBeCloseTo(originalPrice, 0);
  });

  it('solves price for 12% target IRR (bead test case)', () => {
    // Test case from bead bd-115
    const cashFlows = [10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10];
    const price = solvePrice(0.12, cashFlows);
    const irr = calculateIRR(price, cashFlows);
    expect(irr).toBeCloseTo(0.12, 2);
  });

  it('handles empty cash flows gracefully', () => {
    const price = solvePrice(0.10, []);
    expect(price).toBe(0);
  });

  it('handles all zero cash flows gracefully', () => {
    const price = solvePrice(0.10, [0, 0, 0, 0]);
    expect(price).toBe(0);
  });

  it('handles negative target IRR', () => {
    // Negative IRR means price > sum of cash flows
    const cashFlows = [10, 10, 10, 10];
    const price = solvePrice(-0.05, cashFlows); // -5% annual
    expect(price).toBeGreaterThan(40); // Price > total cash flows
    const irr = calculateIRR(price, cashFlows);
    expect(irr).toBeCloseTo(-0.05, 1);
  });

  it('handles very high target IRR', () => {
    // Very high IRR means price << sum of cash flows
    const cashFlows = [100, 100, 100];
    const price = solvePrice(2.0, cashFlows); // 200% annual
    expect(price).toBeLessThan(300); // Price < total cash flows
    const irr = calculateIRR(price, cashFlows);
    expect(irr).toBeCloseTo(2.0, 1);
  });

  it('inverses IRR calculation correctly (price vs IRR relationship)', () => {
    // Higher price = lower IRR (inverse relationship)
    const cashFlows = [100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 1100];

    const priceHigh = solvePrice(0.05, cashFlows);  // 5% target
    const priceLow = solvePrice(0.15, cashFlows);   // 15% target

    expect(priceHigh).toBeGreaterThan(priceLow); // Lower IRR = higher price

    // Verify both produce their target IRRs
    expect(calculateIRR(priceHigh, cashFlows)).toBeCloseTo(0.05, 2);
    expect(calculateIRR(priceLow, cashFlows)).toBeCloseTo(0.15, 2);
  });

  it('handles mixed positive/negative cash flows', () => {
    const cashFlows = [50, -10, 60, -5, 70];
    const price = solvePrice(0.10, cashFlows);
    const irr = calculateIRR(price, cashFlows);
    expect(irr).toBeCloseTo(0.10, 1);
  });

  it('handles single cash flow correctly', () => {
    const cashFlows = [110];
    const price = solvePrice(0.10, cashFlows);
    // PV of 110 in 1 month at ~0.8% monthly (10% annual)
    expect(price).toBeGreaterThan(100);
    expect(price).toBeLessThan(110);
    const irr = calculateIRR(price, cashFlows);
    expect(irr).toBeCloseTo(0.10, 2);
  });

  it('handles large number of periods efficiently', () => {
    const start = performance.now();
    const cashFlows = Array(360).fill(500); // 30-year mortgage
    const price = solvePrice(0.08, cashFlows); // 8% target
    const elapsed = performance.now() - start;
    expect(price).toBeGreaterThan(0);
    expect(elapsed).toBeLessThan(50); // Should complete quickly
    const irr = calculateIRR(price, cashFlows);
    expect(irr).toBeCloseTo(0.08, 2);
  });
});

describe('solvePriceBinarySearch', () => {
  it('solves price for target annual IRR using binary search', () => {
    // What price gives 10% annual IRR for these cash flows?
    const cashFlows = [100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 1100];
    const price = solvePriceBinarySearch(0.10, cashFlows);
    const irr = calculateIRR(price, cashFlows);
    expect(irr).toBeCloseTo(0.10, 2);
  });

  it('solves price for 12% target IRR (bead test case)', () => {
    // Test case from bead bd-115
    const cashFlows = [10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10];
    const price = solvePriceBinarySearch(0.12, cashFlows);
    const irr = calculateIRR(price, cashFlows);
    expect(irr).toBeCloseTo(0.12, 2);
  });

  it('demonstrates inverse relationship: higher price = lower IRR', () => {
    const cashFlows = [100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 1100];

    const priceHigh = solvePriceBinarySearch(0.05, cashFlows);  // 5% target
    const priceLow = solvePriceBinarySearch(0.15, cashFlows);   // 15% target

    expect(priceHigh).toBeGreaterThan(priceLow); // Lower IRR = higher price

    // Verify both produce their target IRRs
    expect(calculateIRR(priceHigh, cashFlows)).toBeCloseTo(0.05, 2);
    expect(calculateIRR(priceLow, cashFlows)).toBeCloseTo(0.15, 2);
  });

  it('round-trip: price -> IRR -> price (binary search)', () => {
    const originalPrice = 1000;
    const cashFlows = [100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 1100];
    const irr = calculateIRR(originalPrice, cashFlows);
    const calculatedPrice = solvePriceBinarySearch(irr, cashFlows);
    // Binary search is an approximation, so allow for small difference
    expect(calculatedPrice).toBeCloseTo(originalPrice, -1); // Within ~10%
  });

  it('matches direct calculation result', () => {
    const cashFlows = [100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 1100];
    const targetIRR = 0.10;

    const priceDirect = solvePrice(targetIRR, cashFlows);
    const priceBinarySearch = solvePriceBinarySearch(targetIRR, cashFlows);

    // Binary search is an approximation; should be close to direct calculation
    expect(priceBinarySearch).toBeCloseTo(priceDirect, 0); // Within ~1%

    // Both should achieve the target IRR
    expect(calculateIRR(priceBinarySearch, cashFlows)).toBeCloseTo(targetIRR, 2);
  });

  it('handles empty cash flows gracefully', () => {
    const price = solvePriceBinarySearch(0.10, []);
    expect(price).toBe(0);
  });

  it('handles all zero cash flows gracefully', () => {
    const price = solvePriceBinarySearch(0.10, [0, 0, 0, 0]);
    expect(price).toBe(0);
  });

  it('handles negative target IRR', () => {
    // Negative IRR means price > sum of cash flows
    const cashFlows = [10, 10, 10, 10];
    const price = solvePriceBinarySearch(-0.05, cashFlows); // -5% annual
    expect(price).toBeGreaterThan(40); // Price > total cash flows
    const irr = calculateIRR(price, cashFlows);
    expect(irr).toBeCloseTo(-0.05, 1);
  });

  it('respects custom tolerance parameter', () => {
    const cashFlows = [100, 100, 100];
    const priceLoose = solvePriceBinarySearch(0.10, cashFlows, 0.01); // 1% tolerance
    const priceTight = solvePriceBinarySearch(0.10, cashFlows, 1e-6); // Tight tolerance

    // Both should give similar prices
    expect(priceLoose).toBeCloseTo(priceTight, 1);

    // Verify both achieve close to target IRR
    expect(calculateIRR(priceLoose, cashFlows)).toBeCloseTo(0.10, 1);
    expect(calculateIRR(priceTight, cashFlows)).toBeCloseTo(0.10, 2);
  });

  it('handles custom maxIterations parameter', () => {
    const cashFlows = [100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 1100];

    // Even with low iterations, should get close
    const price = solvePriceBinarySearch(0.10, cashFlows, 1e-4, 5);
    const irr = calculateIRR(price, cashFlows);
    expect(irr).toBeCloseTo(0.10, 1); // Should be reasonably close
  });

  it('handles zero-coupon equivalent', () => {
    // Single payment after 12 months
    const cashFlows = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1100];
    const price = solvePriceBinarySearch(0.10, cashFlows); // 10% annual
    expect(price).toBeLessThan(1100); // Price should be less than future value
    const irr = calculateIRR(price, cashFlows);
    expect(irr).toBeCloseTo(0.10, 2);
  });

  it('handles single cash flow correctly', () => {
    const cashFlows = [110];
    const price = solvePriceBinarySearch(0.10, cashFlows);
    // PV of 110 in 1 month at ~0.8% monthly (10% annual)
    expect(price).toBeGreaterThan(100);
    expect(price).toBeLessThan(110);
    const irr = calculateIRR(price, cashFlows);
    expect(irr).toBeCloseTo(0.10, 2);
  });

  it('handles very high target IRR', () => {
    // Very high IRR means price << sum of cash flows
    const cashFlows = [100, 100, 100];
    const price = solvePriceBinarySearch(2.0, cashFlows); // 200% annual
    expect(price).toBeLessThan(300); // Price < total cash flows
    const irr = calculateIRR(price, cashFlows);
    expect(irr).toBeCloseTo(2.0, 1);
  });

  it('handles mixed positive/negative cash flows', () => {
    const cashFlows = [50, -10, 60, -5, 70];
    const price = solvePriceBinarySearch(0.10, cashFlows);
    const irr = calculateIRR(price, cashFlows);
    expect(irr).toBeCloseTo(0.10, 1);
  });
});

describe('Edge Cases and Performance', () => {
  it('handles large number of periods efficiently', () => {
    const start = performance.now();
    const cashFlows = Array(360).fill(500); // 30-year mortgage, monthly
    const irr = calculateIRR(100000, cashFlows);
    const elapsed = performance.now() - start;
    expect(irr).toBeGreaterThan(0);
    expect(elapsed).toBeLessThan(100); // Should complete in <100ms
  });

  it('handles very small cash flows', () => {
    const irr = calculateIRR(100, [0.01, 0.01, 100.01]);
    expect(irr).toBeDefined();
    expect(irr).not.toBeNaN();
  });

  it('handles mixed positive/negative cash flows', () => {
    // Investment with intermediate costs
    const cashFlows = [50, -10, 50, -10, 60];
    const irr = calculateIRR(100, cashFlows);
    expect(irr).toBeDefined();
    expect(irr).not.toBeNaN();
  });

  it('handles single cash flow correctly', () => {
    // Invest 100, get back 110 in one month
    // Monthly rate = 10%, annual rate ≈ 214% (compounded)
    const irr = calculateIRR(100, [110]);
    expect(irr).toBeGreaterThan(1.0); // >100% annual
    expect(irr).toBeLessThan(3.0); // But not astronomically high
  });
});
