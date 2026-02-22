/**
 * Tests for IRR and NPV calculations
 */

import { describe, it, expect } from 'vitest';
import { calculateNPV, calculateIRR, solvePrice } from '../../src/lib/calculations/irr';

describe('calculateNPV', () => {
  it('calculates NPV for simple cash flows', () => {
    // Purchase at 100, receive 110 after 1 period at 10% discount
    const npv = calculateNPV(100, [110], 0.10);
    expect(npv).toBeCloseTo(0, 5);
  });

  it('calculates NPV for multiple periods', () => {
    // 10% coupon bond: purchase 100, receive 10 for 3 periods + 110 at end
    const cashFlows = [10, 10, 110];
    const npv = calculateNPV(100, cashFlows, 0.10);
    expect(npv).toBeCloseTo(0, 5);
  });

  it('calculates NPV with zero cash flows', () => {
    const npv = calculateNPV(100, [0, 0, 0], 0.10);
    expect(npv).toBeCloseTo(-100, 5);
  });

  it('calculates NPV for monthly loan payments', () => {
    // 12 monthly payments of 9.17 to repay 100 loan at ~1% monthly
    const purchasePrice = 100;
    const cashFlows = Array(12).fill(9.17);
    const monthlyRate = 0.01;
    const npv = calculateNPV(purchasePrice, cashFlows, monthlyRate);
    // NPV should be near zero (small positive due to rounding)
    expect(npv).toBeGreaterThan(-1);
    expect(npv).toBeLessThan(5);
  });

  it('handles negative discount rates', () => {
    const npv = calculateNPV(100, [110], -0.05);
    // With negative discount, future value is worth more
    expect(npv).toBeGreaterThan(0);
  });
});

describe('calculateIRR', () => {
  it('calculates IRR for simple cash flows', () => {
    // Invest 100, receive 110 after 1 period => 10% return
    const irr = calculateIRR(100, [110]);
    expect(irr).toBeCloseTo(0.10, 4);
  });

  it('calculates IRR for annuity', () => {
    // Invest 100, receive 10 each period + 100 principal at end
    const cashFlows = [10, 10, 10, 10, 10, 10, 10, 10, 10, 110];
    const irr = calculateIRR(100, cashFlows);
    expect(irr).toBeCloseTo(0.10, 3);
  });

  it('calculates IRR for zero-coupon bond', () => {
    // Invest 100, receive nothing for 11 periods, 110 at end
    const cashFlows = new Array(11).fill(0);
    cashFlows.push(110);
    const irr = calculateIRR(100, cashFlows);
    expect(irr).toBeGreaterThan(0);
    expect(irr).toBeLessThan(0.01); // Less than 1% per period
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

  it('converges for realistic loan scenarios', () => {
    // Typical loan: monthly payments over 36 months
    const purchasePrice = 10000;
    const monthlyPayment = 322.55; // ~12% APR, 36 months
    const cashFlows = Array(36).fill(monthlyPayment);
    const irr = calculateIRR(purchasePrice, cashFlows);
    // Monthly IRR should be around 1%
    expect(irr).toBeGreaterThan(0.005);
    expect(irr).toBeLessThan(0.02);
  });

  it('handles loss-making investment', () => {
    // Invest 100, only get back 90
    const irr = calculateIRR(100, [90]);
    expect(irr).toBeLessThan(0);
  });

  it('handles high-return investment', () => {
    // Invest 100, get back 200
    const irr = calculateIRR(100, [200]);
    expect(irr).toBeCloseTo(1.0, 4);
  });

  it('verifies Excel XIRR compatibility (known values)', () => {
    // These values should match Excel's XIRR function
    const cashFlows = [100, 100, 100, 100, 1100]; // 10% coupon, 5 periods
    const irr = calculateIRR(1000, cashFlows);
    expect(irr).toBeCloseTo(0.10, 2);
  });
});

describe('solvePrice', () => {
  it('solves price for target IRR', () => {
    // What price gives 10% IRR for these cash flows?
    const cashFlows = [10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 110];
    const price = solvePrice(0.10, cashFlows);
    const irr = calculateIRR(price, cashFlows);
    expect(irr).toBeCloseTo(0.10, 3);
  });

  it('solves price for zero-coupon bond', () => {
    const cashFlows = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 100];
    const price = solvePrice(0.05, cashFlows);
    const irr = calculateIRR(price, cashFlows);
    expect(irr).toBeCloseTo(0.05, 3);
  });

  it('round-trip: price -> IRR -> price', () => {
    const originalPrice = 100;
    const cashFlows = [10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 110];
    const irr = calculateIRR(originalPrice, cashFlows);
    const calculatedPrice = solvePrice(irr, cashFlows);
    expect(calculatedPrice).toBeCloseTo(originalPrice, 1);
  });
});

describe('Edge Cases and Performance', () => {
  it('handles large number of periods efficiently', () => {
    const start = performance.now();
    const cashFlows = Array(360).fill(500); // 30-year mortgage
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
});
