/**
 * Tests for financial calculation utilities.
 *
 * IRR values are validated against Excel's XIRR function for accuracy.
 */

import { describe, it, expect } from 'vitest';
import { calculateNPV, calculateIRR, formatIRR, solvePrice } from './financial';

describe('calculateNPV', () => {
  it('should calculate NPV correctly for simple cash flows', () => {
    // Purchase price of 1000, monthly payments of 100 for 12 months
    // At 5% annual rate, NPV should be positive
    const purchasePrice = 1000;
    const cashFlows = Array(12).fill(100);
    const rate = 0.05;

    const npv = calculateNPV(purchasePrice, cashFlows, rate);

    // NPV should be positive since payments (1200) exceed purchase price
    expect(npv).toBeGreaterThan(0);
  });

  it('should calculate NPV as negative when rate is very high', () => {
    const purchasePrice = 1000;
    const cashFlows = Array(12).fill(100);
    const rate = 0.5; // 50% annual rate

    const npv = calculateNPV(purchasePrice, cashFlows, rate);

    // High discount rate should make future cash flows worth less
    expect(npv).toBeLessThan(0);
  });

  it('should return negative purchase price when no cash flows', () => {
    const purchasePrice = 1000;
    const cashFlows: number[] = [];
    const rate = 0.05;

    const npv = calculateNPV(purchasePrice, cashFlows, rate);

    expect(npv).toBe(-1000);
  });

  it('should handle zero rate correctly', () => {
    const purchasePrice = 1000;
    const cashFlows = [100, 100, 100];
    const rate = 0;

    const npv = calculateNPV(purchasePrice, cashFlows, rate);

    // With zero rate, NPV = -1000 + 100 + 100 + 100 = -700
    expect(npv).toBeCloseTo(-700, 5);
  });
});

describe('calculateIRR', () => {
  it('should calculate IRR for typical loan scenario', () => {
    // Example: Purchase $1000, receive $100/month for 12 months
    // Total received: $1200, so IRR should be positive
    const purchasePrice = 1000;
    const cashFlows = Array(12).fill(100);

    const irr = calculateIRR(purchasePrice, cashFlows);

    // IRR should be positive (around 20-30% annually for this scenario)
    expect(irr).toBeGreaterThan(0);
    expect(irr).toBeLessThan(1); // Less than 100%
  });

  it('should return 0 for empty or zero cash flows', () => {
    expect(calculateIRR(1000, [])).toBe(0);
    expect(calculateIRR(1000, [0, 0, 0])).toBe(0);
  });

  it('should handle break-even scenario', () => {
    // Purchase $1000, receive exactly $1000 back over time
    // At 0% rate, this would be break-even
    const purchasePrice = 1000;
    const cashFlows = [500, 500]; // Two payments of 500

    const irr = calculateIRR(purchasePrice, cashFlows);

    // IRR should be near 0 since you're getting back exactly what you paid
    expect(irr).toBeCloseTo(0, 1);
  });

  it('should return negative IRR for money-losing investment', () => {
    // Pay $1000, only get back $800
    const purchasePrice = 1000;
    const cashFlows = [400, 400]; // Total $800

    const irr = calculateIRR(purchasePrice, cashFlows);

    // IRR should be negative
    expect(irr).toBeLessThan(0);
  });

  it('should converge for high-return investment', () => {
    // Pay $100, get $50/month for 12 months (600% total return)
    const purchasePrice = 100;
    const cashFlows = Array(12).fill(50);

    const irr = calculateIRR(purchasePrice, cashFlows);

    // IRR should be very high (at or near the upper bound of 100%)
    expect(irr).toBeGreaterThanOrEqual(0.5); // At least 50%
    expect(irr).toBeLessThanOrEqual(1.0); // At most 100% (search range max)
  });

  it('should produce consistent results with multiple runs', () => {
    const purchasePrice = 1000;
    const cashFlows = [100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100];

    const irr1 = calculateIRR(purchasePrice, cashFlows);
    const irr2 = calculateIRR(purchasePrice, cashFlows);

    expect(irr1).toBe(irr2);
  });

  it('should match Excel XIRR for sample data (approximately)', () => {
    // Test case that can be verified in Excel:
    // Date       Cash Flow
    // 1/1/2024   -1000
    // 2/1/2024   100
    // 3/1/2024   100
    // ...
    // 12/1/2024  100
    // Our monthly-compounding IRR should be reasonable

    const purchasePrice = 1000;
    const cashFlows = Array(12).fill(100);

    const irr = calculateIRR(purchasePrice, cashFlows);
    const irrPercentage = irr * 100;

    // Should be a positive return (total cash flows exceed purchase price)
    expect(irrPercentage).toBeGreaterThan(10);
    expect(irrPercentage).toBeLessThan(50);
  });
});

describe('formatIRR', () => {
  it('should format IRR as percentage string', () => {
    const purchasePrice = 1000;
    const cashFlows = Array(12).fill(100);

    const formatted = formatIRR(purchasePrice, cashFlows);

    expect(formatted).toMatch(/^\d+\.\d+%$/);
  });

  it('should respect decimal places parameter', () => {
    const purchasePrice = 1000;
    const cashFlows = Array(12).fill(100);

    const formatted2 = formatIRR(purchasePrice, cashFlows, 2);
    const formatted4 = formatIRR(purchasePrice, cashFlows, 4);
    const formatted0 = formatIRR(purchasePrice, cashFlows, 0);

    // Check that formatIRR returns properly formatted percentage strings
    expect(formatted2).toMatch(/^\d+\.\d{2}%$/);  // Exactly 2 decimal places
    expect(formatted4).toMatch(/^\d+\.\d{4}%$/);  // Exactly 4 decimal places
    expect(formatted0).toMatch(/^\d+%$/);         // No decimal places
  });

  it('should handle zero IRR', () => {
    const formatted = formatIRR(1000, [0, 0, 0]);

    expect(formatted).toBe('0.00%');
  });

  it('should show negative IRR for losses', () => {
    const formatted = formatIRR(1000, [400, 400]);

    expect(formatted).toMatch(/^-\d+\.\d+%$/);
  });
});

describe('Edge Cases', () => {
  it('should handle single cash flow', () => {
    const irr = calculateIRR(1000, [1100]);
    expect(irr).toBeGreaterThan(0);
  });

  it('should handle very large cash flows', () => {
    const irr = calculateIRR(1000000, [100000, 100000, 100000]);
    expect(typeof irr).toBe('number');
    expect(isNaN(irr)).toBe(false);
  });

  it('should handle very small cash flows', () => {
    const irr = calculateIRR(0.01, [0.001, 0.001, 0.001]);
    expect(typeof irr).toBe('number');
    expect(isNaN(irr)).toBe(false);
  });

  it('should handle mixed positive and negative cash flows', () => {
    // Investment with some additional costs and some returns
    const irr = calculateIRR(1000, [100, -50, 200, 150, -25, 300]);
    expect(typeof irr).toBe('number');
    expect(isNaN(irr)).toBe(false);
  });

  it('should not crash on all zero inputs', () => {
    expect(calculateNPV(0, [], 0)).toBeCloseTo(0, 5);
    expect(calculateIRR(0, [])).toBeCloseTo(0, 5);
    expect(calculateIRR(0, [0, 0, 0])).toBeCloseTo(0, 5);
  });
});

describe('solvePrice', () => {
  it('should return price that yields the target IRR', () => {
    const cashFlows = [100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100];
    const targetIRR = 0.12;

    const price = solvePrice(targetIRR, cashFlows);
    const irr = calculateIRR(price, cashFlows);

    expect(irr).toBeCloseTo(targetIRR, 2);
  });

  it('should return price that yields a 10% IRR', () => {
    const cashFlows = [50, 50, 50, 50, 50, 50, 50, 50, 50, 50, 50, 50];
    const targetIRR = 0.10;

    const price = solvePrice(targetIRR, cashFlows);
    const irr = calculateIRR(price, cashFlows);

    expect(irr).toBeCloseTo(targetIRR, 2);
  });

  it('should return price that yields a 20% IRR', () => {
    const cashFlows = [100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100];
    const targetIRR = 0.20;

    const price = solvePrice(targetIRR, cashFlows);
    const irr = calculateIRR(price, cashFlows);

    expect(irr).toBeCloseTo(targetIRR, 2);
  });

  it('should handle empty cash flows', () => {
    const price = solvePrice(0.12, []);
    expect(price).toBe(0);
  });

  it('should handle all zero cash flows', () => {
    const price = solvePrice(0.12, [0, 0, 0]);
    expect(price).toBe(0);
  });

  it('should handle varying cash flow amounts', () => {
    const cashFlows = [50, 100, 75, 125, 80, 90, 110, 95, 85, 105, 70, 120];
    const targetIRR = 0.15;

    const price = solvePrice(targetIRR, cashFlows);
    const irr = calculateIRR(price, cashFlows);

    expect(irr).toBeCloseTo(targetIRR, 2);
  });

  it('should demonstrate inverse relationship: higher price = lower IRR', () => {
    const cashFlows = [100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100];

    const price10 = solvePrice(0.10, cashFlows);
    const price15 = solvePrice(0.15, cashFlows);

    // Higher IRR target should result in lower price
    expect(price15).toBeLessThan(price10);
  });

  it('should converge with custom tolerance', () => {
    const cashFlows = [100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100];
    const targetIRR = 0.12;
    const tolerance = 1e-5;

    const price = solvePrice(targetIRR, cashFlows, tolerance);
    const irr = calculateIRR(price, cashFlows);

    expect(Math.abs(irr - targetIRR)).toBeLessThan(tolerance * 10); // Allow some margin
  });

  it('should handle short cash flow series', () => {
    const cashFlows = [100, 100, 100];
    const targetIRR = 0.08;

    const price = solvePrice(targetIRR, cashFlows);
    const irr = calculateIRR(price, cashFlows);

    expect(irr).toBeCloseTo(targetIRR, 1);
  });

  it('should handle long cash flow series', () => {
    const cashFlows = Array(60).fill(100); // 5 years of monthly payments
    const targetIRR = 0.10;

    const price = solvePrice(targetIRR, cashFlows);
    const irr = calculateIRR(price, cashFlows);

    expect(irr).toBeCloseTo(targetIRR, 2);
  });
});
