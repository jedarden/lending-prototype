// ============================================================================
// Color Distance Calculation Tests
// Tests for LAB color space conversion and Delta E calculation
// ============================================================================

import { describe, it, expect } from 'vitest';
import {
  hexToRgb,
  hexToLab,
  colorDistance,
  findMostDistinctColor,
} from './colorDistance';

describe('colorDistance utilities', () => {
  describe('hexToRgb', () => {
    it('converts hex to RGB (with #)', () => {
      const result = hexToRgb('#3b82f6');
      expect(result).toEqual({ r: 59, g: 130, b: 246 });
    });

    it('converts hex to RGB (without #)', () => {
      const result = hexToRgb('3b82f6');
      expect(result).toEqual({ r: 59, g: 130, b: 246 });
    });

    it('handles black', () => {
      const result = hexToRgb('#000000');
      expect(result).toEqual({ r: 0, g: 0, b: 0 });
    });

    it('handles white', () => {
      const result = hexToRgb('#ffffff');
      expect(result).toEqual({ r: 255, g: 255, b: 255 });
    });
  });

  describe('hexToLab', () => {
    it('converts black to LAB', () => {
      const result = hexToLab('#000000');
      expect(result.l).toBeCloseTo(0, 1);
      expect(result.a).toBeCloseTo(0, 1);
      expect(result.b).toBeCloseTo(0, 1);
    });

    it('converts white to LAB', () => {
      const result = hexToLab('#ffffff');
      expect(result.l).toBeCloseTo(100, 1);
      expect(result.a).toBeCloseTo(0, 1);
      expect(result.b).toBeCloseTo(0, 1);
    });

    it('converts red to LAB', () => {
      const result = hexToLab('#ff0000');
      // Red in LAB space has high L, high a (red), and some b
      expect(result.l).toBeGreaterThan(50);
      expect(result.a).toBeGreaterThan(50);
    });

    it('converts blue to LAB', () => {
      const result = hexToLab('#0000ff');
      // Blue in LAB space has low L, negative a (green direction), negative b (blue direction)
      expect(result.l).toBeLessThan(50);
      expect(result.b).toBeLessThan(0);
    });

    it('converts green to LAB', () => {
      const result = hexToLab('#00ff00');
      // Green in LAB space has high L, negative a (green), high b (yellow)
      expect(result.l).toBeGreaterThan(80);
      expect(result.a).toBeLessThan(0);
    });
  });

  describe('colorDistance', () => {
    it('returns 0 for identical colors', () => {
      const distance = colorDistance('#3b82f6', '#3b82f6');
      expect(distance).toBe(0);
    });

    it('returns large distance for black and white', () => {
      const distance = colorDistance('#000000', '#ffffff');
      expect(distance).toBeGreaterThan(50);
    });

    it('returns symmetric distances', () => {
      const d1 = colorDistance('#ff0000', '#0000ff');
      const d2 = colorDistance('#0000ff', '#ff0000');
      expect(d1).toBeCloseTo(d2, 10);
    });

    it('returns smaller distance for similar colors', () => {
      const distanceSimilar = colorDistance('#3b82f6', '#4b92f6'); // Similar blues
      const distanceDifferent = colorDistance('#3b82f6', '#ff0000'); // Blue vs Red
      expect(distanceSimilar).toBeLessThan(distanceDifferent);
    });

    it('red and green are far apart', () => {
      const distance = colorDistance('#ff0000', '#00ff00');
      expect(distance).toBeGreaterThan(40);
    });

    it('blue and yellow are far apart', () => {
      const distance = colorDistance('#0000ff', '#ffff00');
      expect(distance).toBeGreaterThan(60);
    });
  });

  describe('findMostDistinctColor', () => {
    const presetColors = [
      '#3b82f6', // blue
      '#10b981', // green
      '#f59e0b', // amber
      '#ef4444', // red
      '#a855f7', // purple
      '#ec4899', // pink
    ];

    it('returns first color when no existing colors', () => {
      const result = findMostDistinctColor(presetColors, []);
      expect(result).toBe(presetColors[0]);
    });

    it('avoids existing blue color', () => {
      const existing = ['#3b82f6']; // Blue
      const result = findMostDistinctColor(presetColors, existing);
      // Should not return blue
      expect(result).not.toBe('#3b82f6');
    });

    it('finds most distinct from multiple existing colors', () => {
      const existing = [
        '#3b82f6', // Blue
        '#10b981', // Green
      ];
      const result = findMostDistinctColor(presetColors, existing);
      // Should not return blue or green
      expect(result).not.toBe('#3b82f6');
      expect(result).not.toBe('#10b981');
      // Should be one of the remaining colors
      expect(presetColors).toContain(result);
    });

    it('recommends red when blue, green, and purple are used', () => {
      const existing = [
        '#3b82f6', // Blue
        '#10b981', // Green
        '#a855f7', // Purple
      ];
      const result = findMostDistinctColor(presetColors, existing);
      // Red or Amber should be most distinct from blue/green/purple
      expect(['#ef4444', '#f59e0b', '#ec4899']).toContain(result);
    });

    it('handles all preset colors already used', () => {
      const existing = [...presetColors];
      const result = findMostDistinctColor(presetColors, existing);
      // Should still return a valid preset color (the one with max min distance)
      expect(presetColors).toContain(result);
    });

    it('maximizes minimum distance strategy', () => {
      // When blue and red are used, green/purple should be chosen
      // as they're far from both blue and red
      const existing = [
        '#3b82f6', // Blue
        '#ef4444', // Red
      ];
      const result = findMostDistinctColor(presetColors, existing);

      // Calculate distances to verify it's maximizing minimum distance
      const distanceToBlue = colorDistance(result, '#3b82f6');
      const distanceToRed = colorDistance(result, '#ef4444');
      const minDistance = Math.min(distanceToBlue, distanceToRed);

      // The minimum distance should be reasonably large
      expect(minDistance).toBeGreaterThan(20);
    });
  });

  describe('real-world scenario color selection', () => {
    it('selects distinct colors for template scenarios', () => {
      const presetColors = [
        '#3b82f6', // blue
        '#10b981', // green
        '#f59e0b', // amber
        '#ef4444', // red
        '#a855f7', // purple
        '#ec4899', // pink
      ];

      // Simulate creating scenarios one by one
      const scenarios: string[] = [];

      // First scenario
      const color1 = findMostDistinctColor(presetColors, scenarios);
      expect(color1).toBe('#3b82f6'); // First color when empty
      scenarios.push(color1);

      // Second scenario
      const color2 = findMostDistinctColor(presetColors, scenarios);
      expect(color2).not.toBe(color1);
      scenarios.push(color2);

      // Third scenario
      const color3 = findMostDistinctColor(presetColors, scenarios);
      expect(color3).not.toBe(color1);
      expect(color3).not.toBe(color2);
      scenarios.push(color3);

      // All colors should be valid preset colors
      expect(presetColors).toContain(color1);
      expect(presetColors).toContain(color2);
      expect(presetColors).toContain(color3);
    });
  });
});
