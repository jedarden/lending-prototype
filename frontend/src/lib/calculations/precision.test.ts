import { describe, it, expect } from 'vitest';
import {
  roundToCents,
  roundToBasis,
  roundToPercentage,
  sumMonetary,
  weightedAverage,
  validateMonetary,
  validateRate,
  validatePercentage,
  validateUPB,
  validateWAC,
  validateWAM,
  validateAnnualRate,
  validateLossSeverity,
  monetaryEqual,
  rateEqual,
  clamp,
  safeDivide,
} from './precision';

describe('roundToCents', () => {
  it('rounds to 2 decimal places', () => {
    expect(roundToCents(123.456)).toBe(123.46);
    expect(roundToCents(123.454)).toBe(123.45);
    expect(roundToCents(100.005)).toBe(100.01);
  });

  it('handles JavaScript rounding behavior (round half up)', () => {
    // JavaScript's Math.round uses "round half up" (away from zero for .5)
    expect(roundToCents(1.235)).toBe(1.24);
    expect(roundToCents(1.245)).toBe(1.25);
    // Note: 1.255 * 100 = 125.499999... due to floating point, rounds to 125
    expect(roundToCents(1.255)).toBe(1.25);
    // But 1.2551 rounds correctly to 1.26
    expect(roundToCents(1.2551)).toBe(1.26);
  });

  it('handles edge cases', () => {
    expect(roundToCents(0)).toBe(0);
    expect(roundToCents(0.001)).toBe(0);
    expect(roundToCents(0.009)).toBe(0.01);
    expect(roundToCents(-1.234)).toBe(-1.23);
  });
});

describe('roundToBasis', () => {
  it('rounds to 6 decimal places', () => {
    expect(roundToBasis(0.1234567)).toBe(0.123457);
    expect(roundToBasis(0.1234564)).toBe(0.123456);
  });

  it('handles small rates', () => {
    expect(roundToBasis(0.000001)).toBe(0.000001);
    expect(roundToBasis(0.0000004)).toBe(0);
  });
});

describe('roundToPercentage', () => {
  it('rounds to 4 decimal places as decimal', () => {
    expect(roundToPercentage(0.12345)).toBe(0.1235);
    expect(roundToPercentage(0.12344)).toBe(0.1234);
  });

  it('displays correctly as percentage', () => {
    const result = roundToPercentage(0.12345);
    expect((result * 100).toFixed(2)).toBe('12.35');
  });
});

describe('sumMonetary', () => {
  it('sums and rounds to cents', () => {
    // 1.234 + 2.345 + 3.456 = 7.035, rounds to 7.04
    expect(sumMonetary([1.234, 2.345, 3.456])).toBe(7.04);
    expect(sumMonetary([0.004, 0.004, 0.004])).toBe(0.01);
  });

  it('handles empty array', () => {
    expect(sumMonetary([])).toBe(0);
  });

  it('handles negative values', () => {
    expect(sumMonetary([10, -5.555, 3.333])).toBe(7.78);
  });
});

describe('weightedAverage', () => {
  it('calculates weighted average correctly', () => {
    expect(weightedAverage([10, 20, 30], [0.2, 0.3, 0.5])).toBe(23);
  });

  it('throws error for mismatched lengths', () => {
    expect(() => weightedAverage([10, 20], [0.5])).toThrow();
  });

  it('throws error for weights not summing to 1', () => {
    expect(() => weightedAverage([10, 20], [0.4, 0.7])).toThrow();
    expect(() => weightedAverage([10, 20], [0.5, 0.4])).toThrow();
  });

  it('allows small rounding errors in weights', () => {
    expect(weightedAverage([10, 20], [0.5001, 0.4999])).toBeCloseTo(15, 2);
  });
});

describe('validateMonetary', () => {
  it('accepts valid monetary values', () => {
    expect(() => validateMonetary(100, 'Test')).not.toThrow();
    expect(() => validateMonetary(0, 'Test')).not.toThrow();
    expect(() => validateMonetary(1000.50, 'Test')).not.toThrow();
  });

  it('throws error for negative values', () => {
    expect(() => validateMonetary(-1, 'Test')).toThrow('must be non-negative');
  });

  it('throws error for NaN', () => {
    expect(() => validateMonetary(NaN, 'Test')).toThrow('must be a number');
  });

  it('throws error for infinite', () => {
    expect(() => validateMonetary(Infinity, 'Test')).toThrow('must be finite');
  });
});

describe('validateRate', () => {
  it('accepts valid rates', () => {
    expect(() => validateRate(0, 'Test')).not.toThrow();
    expect(() => validateRate(0.5, 'Test')).not.toThrow();
    expect(() => validateRate(1, 'Test')).not.toThrow();
  });

  it('throws error for negative rates', () => {
    expect(() => validateRate(-0.01, 'Test')).toThrow('must be between 0 and 1');
  });

  it('throws error for rates > 1', () => {
    expect(() => validateRate(1.01, 'Test')).toThrow('must be between 0 and 1');
  });

  it('throws error for NaN', () => {
    expect(() => validateRate(NaN, 'Test')).toThrow('must be a number');
  });

  it('throws error for infinite', () => {
    expect(() => validateRate(Infinity, 'Test')).toThrow('must be finite');
  });
});

describe('validatePercentage', () => {
  it('accepts valid percentages', () => {
    expect(() => validatePercentage(0, 'Test')).not.toThrow();
    expect(() => validatePercentage(0.5, 'Test')).not.toThrow();
    expect(() => validatePercentage(-0.5, 'Test')).not.toThrow();
    expect(() => validatePercentage(2, 'Test')).not.toThrow();
  });

  it('throws error for values < -1', () => {
    expect(() => validatePercentage(-1.01, 'Test')).toThrow('must be between -100% and 1000%');
  });

  it('throws error for values > 10', () => {
    expect(() => validatePercentage(10.01, 'Test')).toThrow('must be between -100% and 1000%');
  });
});

describe('validateUPB', () => {
  it('accepts valid UPB values', () => {
    expect(() => validateUPB(1000)).not.toThrow();
    expect(() => validateUPB(100000)).not.toThrow();
    expect(() => validateUPB(1000000)).not.toThrow();
  });

  it('throws error for UPB < 1000', () => {
    expect(() => validateUPB(999)).toThrow('must be at least $1,000');
  });

  it('throws error for UPB > 1B', () => {
    expect(() => validateUPB(1_000_000_001)).toThrow('must be less than $1B');
  });
});

describe('validateWAC', () => {
  it('accepts valid WAC values', () => {
    expect(() => validateWAC(0.01)).not.toThrow();
    expect(() => validateWAC(0.06)).not.toThrow();
    expect(() => validateWAC(0.20)).not.toThrow();
  });

  it('throws error for WAC < 1%', () => {
    expect(() => validateWAC(0.009)).toThrow('must be at least 1%');
  });

  it('throws error for WAC > 30%', () => {
    expect(() => validateWAC(0.31)).toThrow('must be at most 30%');
  });
});

describe('validateWAM', () => {
  it('accepts valid WAM values', () => {
    expect(() => validateWAM(12)).not.toThrow();
    expect(() => validateWAM(60)).not.toThrow();
    expect(() => validateWAM(360)).not.toThrow();
  });

  it('throws error for WAM < 12', () => {
    expect(() => validateWAM(11)).toThrow('must be at least 12 months');
  });

  it('throws error for WAM > 360', () => {
    expect(() => validateWAM(361)).toThrow('must be at most 360 months');
  });
});

describe('validateAnnualRate', () => {
  it('accepts valid annual rates', () => {
    expect(() => validateAnnualRate(0, 'CDR')).not.toThrow();
    expect(() => validateAnnualRate(0.05, 'CDR')).not.toThrow();
    expect(() => validateAnnualRate(1, 'CDR')).not.toThrow();
  });

  it('throws error for rates > 100%', () => {
    expect(() => validateAnnualRate(1.01, 'CDR')).toThrow('must be between 0 and 1');
  });
});

describe('validateLossSeverity', () => {
  it('accepts valid loss severity values', () => {
    expect(() => validateLossSeverity(0)).not.toThrow();
    expect(() => validateLossSeverity(0.4)).not.toThrow();
    expect(() => validateLossSeverity(1)).not.toThrow();
  });

  it('throws error for severity > 100%', () => {
    expect(() => validateLossSeverity(1.01)).toThrow('must be between 0 and 1');
  });
});

describe('monetaryEqual', () => {
  it('returns true for equal values', () => {
    expect(monetaryEqual(100.00, 100.00)).toBe(true);
    expect(monetaryEqual(100.004, 100.01)).toBe(true);
  });

  it('returns false for different values', () => {
    expect(monetaryEqual(100, 101)).toBe(false);
    expect(monetaryEqual(100.00, 100.02)).toBe(false);
  });

  it('handles floating point precision', () => {
    expect(monetaryEqual(0.1 + 0.2, 0.3)).toBe(true);
    expect(monetaryEqual(100.006, 100.01)).toBe(true);
  });
});

describe('rateEqual', () => {
  it('returns true for equal rates within 1 bp', () => {
    expect(rateEqual(0.10, 0.10)).toBe(true);
    expect(rateEqual(0.10001, 0.10002)).toBe(true);
  });

  it('returns false for different rates > 1 bp', () => {
    expect(rateEqual(0.10, 0.1002)).toBe(false);
  });

  it('handles basis point comparison', () => {
    // 0.05001 - 0.05 = 0.00001 < 0.0001, so equal
    expect(rateEqual(0.05, 0.05001)).toBe(true);
    // Note: 0.0501 - 0.05 = 0.00009999999999999386 < 0.0001 due to floating point
    expect(rateEqual(0.05, 0.0501)).toBe(true);
    // 0.0502 - 0.05 = 0.0002 > 0.0001, so not equal
    expect(rateEqual(0.05, 0.0502)).toBe(false);
  });
});

describe('clamp', () => {
  it('returns value within bounds', () => {
    expect(clamp(5, 0, 10)).toBe(5);
  });

  it('clamps to max', () => {
    expect(clamp(15, 0, 10)).toBe(10);
  });

  it('clamps to min', () => {
    expect(clamp(-5, 0, 10)).toBe(0);
  });

  it('handles negative bounds', () => {
    expect(clamp(-15, -10, 10)).toBe(-10);
  });
});

describe('safeDivide', () => {
  it('returns quotient for valid division', () => {
    expect(safeDivide(10, 2)).toBe(5);
    expect(safeDivide(7, 3)).toBeCloseTo(2.333, 3);
  });

  it('returns fallback for division by zero', () => {
    expect(safeDivide(10, 0)).toBe(0);
    expect(safeDivide(10, 0, -1)).toBe(-1);
  });

  it('handles very small denominators', () => {
    expect(safeDivide(10, 1e-15)).toBe(0);
  });
});
