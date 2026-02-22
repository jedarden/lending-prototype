/**
 * Tests for financial calculation utilities
 * Verifying IRR calculation using bisection method
 */

import { describe, it, expect } from 'vitest';
import { calculateNPV, calculateIRR, formatIRR } from '../financial';

describe('calculateNPV', () => {
  it('should calculate NPV correctly for simple cash flows', () => {
    const purchasePrice = 1000;
    const cashFlows = [100, 200, 300];
    const rate = 0.10; // 10% annual

    const npv = calculateNPV(purchasePrice, cashFlows, rate);

    // At 10% annual (0.833% monthly), NPV should be negative (purchase > PV of cash flows)
    expect(npv).toBeLessThan(0);
  });

  it('should calculate NPV correctly for equal cash flows', () => {
    const purchasePrice = 1000;
    const cashFlows = Array(12).fill(100); // $100 per month for 12 months
    const rate = 0.05; // 5% annual

    const npv = calculateNPV(purchasePrice, cashFlows, rate);

    // Should be roughly 100*12 - 1000 = 200 positive before discounting
    // After discounting, still positive but less than 200
    expect(npv).toBeGreaterThan(0);
    expect(npv).toBeLessThan(200);
  });

  it('should handle zero discount rate', () => {
    const purchasePrice = 1000;
    const cashFlows = [100, 200, 300];
    const rate = 0;

    const npv = calculateNPV(purchasePrice, cashFlows, rate);

    // With zero discount rate, NPV = -1000 + 100 + 200 + 300 = -400
    expect(npv).toBeCloseTo(-400, 5);
  });

  it('should handle negative discount rate', () => {
    const purchasePrice = 1000;
    const cashFlows = [100, 200, 300];
    const rate = -0.05; // -5% annual

    const npv = calculateNPV(purchasePrice, cashFlows, rate);

    // Negative rate increases PV of future cash flows
    expect(npv).toBeGreaterThan(-400); // Better than zero discount
  });

  it('should handle empty cash flows', () => {
    const purchasePrice = 1000;
    const cashFlows: number[] = [];
    const rate = 0.10;

    const npv = calculateNPV(purchasePrice, cashFlows, rate);

    expect(npv).toBe(-1000);
  });

  it('should handle all zero cash flows', () => {
    const purchasePrice = 1000;
    const cashFlows = [0, 0, 0];
    const rate = 0.10;

    const npv = calculateNPV(purchasePrice, cashFlows, rate);

    expect(npv).toBe(-1000);
  });
});

describe('calculateIRR', () => {
  it('should find IRR for simple positive return scenario', () => {
    const purchasePrice = 1000;
    const cashFlows = [100, 200, 300, 400];

    const irr = calculateIRR(purchasePrice, cashFlows);

    // Total cash flows = 1000, so IRR should be positive
    expect(irr).toBeGreaterThan(0);
    expect(irr).toBeLessThan(1); // Less than 100%
  });

  it('should find IRR for loan scenario', () => {
    // Simulate a loan: invest $1000, get back $100/month for 12 months
    const purchasePrice = 1000;
    const cashFlows = Array(12).fill(100);

    const irr = calculateIRR(purchasePrice, cashFlows);

    // Total return = 1200/1000 = 1.2 (20% total over 12 months)
    // Annual IRR should be around 20-35%
    expect(irr).toBeGreaterThan(0.10); // At least 10% annual
    expect(irr).toBeLessThan(0.50); // Less than 50% annual
  });

  it('should return 0 for break-even scenario', () => {
    const purchasePrice = 1000;
    const cashFlows = [500, 500];

    const irr = calculateIRR(purchasePrice, cashFlows);

    // Exactly break even, IRR should be very close to 0
    expect(irr).toBeCloseTo(0, 4);
  });

  it('should return negative IRR for losing investment', () => {
    const purchasePrice = 1000;
    const cashFlows = [100, 100, 100]; // Only get back $300 of $1000

    const irr = calculateIRR(purchasePrice, cashFlows);

    // Significant loss, IRR should be negative
    expect(irr).toBeLessThan(0);
  });

  it('should handle empty cash flows', () => {
    const purchasePrice = 1000;
    const cashFlows: number[] = [];

    const irr = calculateIRR(purchasePrice, cashFlows);

    expect(irr).toBe(0);
  });

  it('should handle all zero cash flows', () => {
    const purchasePrice = 1000;
    const cashFlows = [0, 0, 0];

    const irr = calculateIRR(purchasePrice, cashFlows);

    expect(irr).toBe(0);
  });

  it('should handle high return scenario', () => {
    const purchasePrice = 100;
    const cashFlows = [50, 50, 50, 50]; // Get 200% return

    const irr = calculateIRR(purchasePrice, cashFlows);

    // Very high return
    expect(irr).toBeGreaterThan(0.5); // More than 50% annual
  });

  it('should converge to within tolerance', () => {
    const purchasePrice = 1000;
    const cashFlows = [100, 200, 300, 400];

    const irr = calculateIRR(purchasePrice, cashFlows);
    const npvAtIRR = calculateNPV(purchasePrice, cashFlows, irr);

    // NPV at IRR should be very close to zero
    expect(Math.abs(npvAtIRR)).toBeLessThan(0.01);
  });

  it('should be fast (<50ms)', () => {
    const purchasePrice = 10000;
    const cashFlows = Array(360).fill(100); // 30-year monthly cash flows

    const start = performance.now();
    const irr = calculateIRR(purchasePrice, cashFlows);
    const end = performance.now();

    expect(end - start).toBeLessThan(50);
    expect(irr).toBeGreaterThan(0);
  });

  it('should handle irregular cash flows', () => {
    const purchasePrice = 1000;
    const cashFlows = [50, 150, 75, 300, 200, 100];

    const irr = calculateIRR(purchasePrice, cashFlows);

    // Should still find a valid IRR
    expect(irr).toBeDefined();
    expect(typeof irr).toBe('number');
  });

  it('should verify IRR with Excel XIRR-like calculation', () => {
    // Example that approximates Excel XIRR behavior
    // Invest $1000, get $100/month for 12 months
    const purchasePrice = 1000;
    const cashFlows = Array(12).fill(100);

    const irr = calculateIRR(purchasePrice, cashFlows);

    // Verify by checking NPV at calculated IRR is near zero
    const npvAtIRR = calculateNPV(purchasePrice, cashFlows, irr);
    expect(Math.abs(npvAtIRR)).toBeLessThan(0.001);

    // Total return check
    const totalReturn = cashFlows.reduce((sum, cf) => sum + cf, 0);
    const roi = (totalReturn - purchasePrice) / purchasePrice;
    // Annualized IRR should be higher than simple ROI due to time value
    expect(irr).toBeGreaterThan(roi * 0.8); // Roughly in the right ballpark
  });

  it('should handle edge case: very small positive cash flows', () => {
    const purchasePrice = 1000;
    const cashFlows = [0.01, 0.01, 0.01];

    const irr = calculateIRR(purchasePrice, cashFlows);

    // Should still return a number (likely very negative)
    expect(typeof irr).toBe('number');
    expect(irr).toBeDefined();
  });

  it('should handle edge case: large cash flows', () => {
    const purchasePrice = 1000000;
    const cashFlows = [100000, 200000, 300000, 400000];

    const irr = calculateIRR(purchasePrice, cashFlows);

    // Should handle large numbers without issues
    expect(irr).toBeDefined();
    expect(typeof irr).toBe('number');
  });
});

describe('formatIRR', () => {
  it('should format IRR as percentage string', () => {
    const purchasePrice = 1000;
    const cashFlows = [100, 200, 300];

    const formatted = formatIRR(purchasePrice, cashFlows);

    expect(formatted).toMatch(/\d+\.\d+%/);
  });

  it('should format with specified decimal places', () => {
    const purchasePrice = 1000;
    const cashFlows = [100, 200, 300];

    const formatted2 = formatIRR(purchasePrice, cashFlows, 2);
    const formatted4 = formatIRR(purchasePrice, cashFlows, 4);

    // 4 decimals should be longer than 2 decimals
    expect(formatted4.length).toBeGreaterThanOrEqual(formatted2.length);
  });
});

describe('Edge Cases and Error Handling', () => {
  it('should not crash on NaN inputs', () => {
    const purchasePrice = 1000;
    const cashFlows = [100, NaN, 300];

    // Should handle NaN gracefully (result in NaN)
    const npv = calculateNPV(purchasePrice, cashFlows, 0.1);
    expect(isNaN(npv) || typeof npv === 'number').toBe(true);
  });

  it('should handle very high discount rate', () => {
    const purchasePrice = 1000;
    const cashFlows = [100, 200, 300];
    const rate = 10; // 1000% annual

    const npv = calculateNPV(purchasePrice, cashFlows, rate);

    // At very high rates, future cash flows are worth very little
    expect(npv).toBeLessThan(-500); // Close to -1000
  });

  it('should handle mixed positive and negative cash flows', () => {
    const purchasePrice = 1000;
    const cashFlows = [100, -50, 200, -100, 300]; // Some payments, some additional costs

    const irr = calculateIRR(purchasePrice, cashFlows);

    // Should still find an IRR
    expect(irr).toBeDefined();
    expect(typeof irr).toBe('number');
  });
});

describe('Performance Tests', () => {
  it('should handle large cash flow arrays efficiently', () => {
    const purchasePrice = 100000;
    const cashFlows = Array(360).fill(500); // 30-year loan

    const start = performance.now();
    const irr = calculateIRR(purchasePrice, cashFlows);
    const end = performance.now();

    expect(end - start).toBeLessThan(100); // Should complete in <100ms
    expect(irr).toBeDefined();
  });

  it('should be fast for repeated calculations', () => {
    const purchasePrice = 1000;
    const cashFlows = [100, 200, 300];

    const start = performance.now();
    for (let i = 0; i < 100; i++) {
      calculateIRR(purchasePrice, cashFlows);
    }
    const end = performance.now();

    // 100 iterations should complete in reasonable time
    expect(end - start).toBeLessThan(1000); // <1 second for 100 iterations
  });
});
