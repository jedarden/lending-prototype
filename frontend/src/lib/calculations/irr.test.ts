import { describe, it, expect } from 'vitest';
import {
  calculateNPV,
  calculateIRR,
  solvePrice,
  solvePriceBinarySearch,
  formatIRR,
  getIRRColor,
  getIRRStatus,
} from './irr';

describe('calculateNPV', () => {
  it('calculates correct NPV for known cash flows', () => {
    // Simple case: $1000 investment, $300/month for 4 months at 12% annual
    const npv = calculateNPV(1000, [300, 300, 300, 300], 0.12);

    // Expected: -1000 + 300/(1.01)^1 + 300/(1.01)^2 + 300/(1.01)^3 + 300/(1.01)^4
    // ≈ -1000 + 297 + 294 + 291 + 288 = 170
    expect(npv).toBeGreaterThan(160);
    expect(npv).toBeLessThan(180);
  });

  it('returns negative NPV when rate is too high', () => {
    const npv = calculateNPV(1000, [100, 100, 100, 100], 0.50); // 50% annual
    expect(npv).toBeLessThan(0);
  });

  it('returns positive NPV when rate is low', () => {
    const npv = calculateNPV(1000, [300, 300, 300, 300], 0.01); // 1% annual
    expect(npv).toBeGreaterThan(0);
  });

  it('handles zero cash flows', () => {
    const npv = calculateNPV(1000, [0, 0, 0, 0], 0.10);
    expect(npv).toBe(-1000); // Only initial investment
  });

  it('handles zero rate', () => {
    const npv = calculateNPV(1000, [300, 300, 300, 300], 0);
    expect(npv).toBe(-1000 + 300 + 300 + 300 + 300); // No discounting
    expect(npv).toBe(200);
  });
});

describe('calculateIRR', () => {
  it('calculates correct IRR for known cash flows', () => {
    // Realistic: $100k investment, $900/month for 120 months (total $108k)
    // This should yield a modest positive IRR
    const irr = calculateIRR(100000, Array(120).fill(900));

    expect(irr).toBeGreaterThan(0.01); // At least 1% annual
    expect(irr).toBeLessThan(0.06); // Less than 6% annual

    // Verify: NPV at this IRR should be ~0
    const npv = calculateNPV(100000, Array(120).fill(900), irr);
    expect(Math.abs(npv)).toBeLessThan(100); // Within $100 of zero
  });

  it('handles edge case: empty cash flows', () => {
    const irr = calculateIRR(1000, []);
    expect(irr).toBe(0);
  });

  it('handles edge case: all zeros', () => {
    const irr = calculateIRR(0, [0, 0, 0, 0]);
    expect(irr).toBe(0);
  });

  it('handles edge case: no positive cash flows', () => {
    const irr = calculateIRR(1000, [-10, -10, -10, -10]);
    expect(irr).toBe(0); // No return possible
  });

  it('calculates negative IRR for bad investment', () => {
    const irr = calculateIRR(1000, [50, 50, 50, 50]);
    expect(irr).toBeLessThan(0); // Losing money
  });

  it('calculates high IRR for good investment', () => {
    const irr = calculateIRR(1000, [500, 500, 500, 500]);
    expect(irr).toBeGreaterThan(0.50); // Over 50% annual return
  });

  it('converges for realistic loan portfolio', () => {
    // Realistic loan portfolio: $100k UPB, monthly payments ~$900 for 120 months
    const cashFlows = new Array(120).fill(900);
    const irr = calculateIRR(95000, cashFlows); // Purchase at discount

    expect(irr).toBeGreaterThan(0.01); // At least 1% annual
    expect(irr).toBeLessThan(0.08); // Less than 8% annual
  });
});

describe('solvePrice', () => {
  it('inverts IRR calculation correctly', () => {
    const cashFlows = [300, 300, 300, 300];
    const targetIRR = 0.12; // 12% annual

    // Calculate price for target IRR
    const price = solvePrice(targetIRR, cashFlows);

    // Verify: IRR at this price should match target
    const actualIRR = calculateIRR(price, cashFlows);
    expect(Math.abs(actualIRR - targetIRR)).toBeLessThan(0.001); // Within 0.1%
  });

  it('finds lower price for higher target IRR', () => {
    const cashFlows = [300, 300, 300, 300];

    const price10 = solvePrice(0.10, cashFlows);
    const price20 = solvePrice(0.20, cashFlows);

    expect(price20).toBeLessThan(price10); // Higher IRR = lower price
  });

  it('finds higher price for lower target IRR', () => {
    const cashFlows = [300, 300, 300, 300];

    const price5 = solvePrice(0.05, cashFlows);
    const price10 = solvePrice(0.10, cashFlows);

    expect(price5).toBeGreaterThan(price10); // Lower IRR = higher price
  });

  it('handles zero target IRR', () => {
    const cashFlows = [300, 300, 300, 300];
    const price = solvePrice(0, cashFlows);

    expect(price).toBe(1200); // Sum of cash flows (no discounting)
  });

  it('handles negative target IRR', () => {
    const cashFlows = [300, 300, 300, 300];
    const price = solvePrice(-0.10, cashFlows);

    expect(price).toBeGreaterThan(1200); // Negative discount = higher price
  });
});

describe('solvePriceBinarySearch', () => {
  it('matches solvePrice results', () => {
    const cashFlows = [300, 300, 300, 300];
    const targetIRR = 0.12;

    const priceAnalytic = solvePrice(targetIRR, cashFlows);
    const priceBinary = solvePriceBinarySearch(targetIRR, cashFlows);

    // Should be within 1% of each other
    expect(Math.abs(priceBinary - priceAnalytic) / priceAnalytic).toBeLessThan(0.01);
  });

  it('handles edge case: empty cash flows', () => {
    const price = solvePriceBinarySearch(0.10, []);
    expect(price).toBe(0);
  });

  it('handles edge case: all zeros', () => {
    const price = solvePriceBinarySearch(0.10, [0, 0, 0, 0]);
    expect(price).toBe(0);
  });
});

describe('formatIRR', () => {
  it('formats positive IRR with plus sign', () => {
    expect(formatIRR(0.123)).toBe('+12.3%');
    expect(formatIRR(0.10)).toBe('+10.0%');
  });

  it('formats negative IRR without plus sign', () => {
    expect(formatIRR(-0.05)).toBe('-5.0%');
    expect(formatIRR(-0.123)).toBe('-12.3%');
  });

  it('formats zero IRR', () => {
    expect(formatIRR(0)).toBe('+0.0%');
  });
});

describe('getIRRColor', () => {
  it('returns correct color for excellent IRR', () => {
    expect(getIRRColor(0.15, 0.10)).toBe('text-emerald-600'); // 150% of target
  });

  it('returns correct color for above-target IRR', () => {
    expect(getIRRColor(0.11, 0.10)).toBe('text-green-600'); // 110% of target
  });

  it('returns correct color for near-target IRR', () => {
    expect(getIRRColor(0.09, 0.10)).toBe('text-yellow-600'); // 90% of target
  });

  it('returns correct color for below-target IRR', () => {
    expect(getIRRColor(0.05, 0.10)).toBe('text-orange-600'); // 50% of target
  });

  it('returns correct color for negative IRR', () => {
    expect(getIRRColor(-0.05, 0.10)).toBe('text-red-600');
  });
});

describe('getIRRStatus', () => {
  it('returns correct status for excellent IRR', () => {
    expect(getIRRStatus(0.15, 0.10)).toBe('Excellent');
  });

  it('returns correct status for above-target IRR', () => {
    expect(getIRRStatus(0.11, 0.10)).toBe('Above Target');
  });

  it('returns correct status for near-target IRR', () => {
    expect(getIRRStatus(0.09, 0.10)).toBe('Near Target');
  });

  it('returns correct status for below-target IRR', () => {
    expect(getIRRStatus(0.05, 0.10)).toBe('Below Target');
  });

  it('returns correct status for negative IRR', () => {
    expect(getIRRStatus(-0.05, 0.10)).toBe('Negative Return');
  });
});
