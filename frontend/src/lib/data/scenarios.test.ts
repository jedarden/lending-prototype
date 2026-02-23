// ============================================================================
// Scenario Template System Tests
// ============================================================================

import { describe, it, expect } from 'vitest';
import { getScenarioTemplates, getScenarioColor, getScenarioColors } from './scenarios';
import { baseAssumptions } from './loader';

describe('getScenarioTemplates', () => {
  it('should return 4 template scenarios', () => {
    const scenarios = getScenarioTemplates();
    expect(scenarios).toHaveLength(4);
  });

  it('should have correct scenario names', () => {
    const scenarios = getScenarioTemplates();
    const names = scenarios.map(s => s.name);
    expect(names).toEqual(['Base', 'Moderate Stress', 'Severe Stress', 'Upside']);
  });

  it('should derive Base scenario with 1x multipliers', () => {
    const scenarios = getScenarioTemplates();
    const base = scenarios.find(s => s.name === 'Base');

    expect(base).toBeDefined();
    // Scenarios store values as percentages (e.g., 3.6 not 0.036)
    expect(base!.cdr).toBeCloseTo(baseAssumptions.pool_cdr_annual * 100, 6);
    expect(base!.cpr).toBeCloseTo(baseAssumptions.pool_cpr_annual * 100, 6);
  });

  it('should derive Moderate Stress with 1.5x CDR and 0.75x CPR', () => {
    const scenarios = getScenarioTemplates();
    const moderate = scenarios.find(s => s.name === 'Moderate Stress');

    expect(moderate).toBeDefined();
    // Scenarios store values as percentages (e.g., 5.4 not 0.054)
    expect(moderate!.cdr).toBeCloseTo(baseAssumptions.pool_cdr_annual * 100 * 1.5, 6);
    expect(moderate!.cpr).toBeCloseTo(baseAssumptions.pool_cpr_annual * 100 * 0.75, 6);
  });

  it('should derive Severe Stress with 2x CDR and 0.5x CPR', () => {
    const scenarios = getScenarioTemplates();
    const severe = scenarios.find(s => s.name === 'Severe Stress');

    expect(severe).toBeDefined();
    // Scenarios store values as percentages (e.g., 7.2 not 0.072)
    expect(severe!.cdr).toBeCloseTo(baseAssumptions.pool_cdr_annual * 100 * 2.0, 6);
    expect(severe!.cpr).toBeCloseTo(baseAssumptions.pool_cpr_annual * 100 * 0.5, 6);
  });

  it('should derive Upside with 0.5x CDR and 1.5x CPR', () => {
    const scenarios = getScenarioTemplates();
    const upside = scenarios.find(s => s.name === 'Upside');

    expect(upside).toBeDefined();
    // Scenarios store values as percentages (e.g., 1.8 not 0.018)
    expect(upside!.cdr).toBeCloseTo(baseAssumptions.pool_cdr_annual * 100 * 0.5, 6);
    expect(upside!.cpr).toBeCloseTo(baseAssumptions.pool_cpr_annual * 100 * 1.5, 6);
  });

  it('should use base assumptions loss severity for all scenarios', () => {
    const scenarios = getScenarioTemplates();

    scenarios.forEach(scenario => {
      // Scenarios store loss severity as decimal (e.g., 0.718 not 71.8)
      // This is required for cash flow calculations: recovery = defaulted * (1 - lossSeverity)
      expect(scenario.lossSeverity).toBeCloseTo(baseAssumptions.loss_severity, 6);
    });
  });

  it('should assign distinct colors to each scenario', () => {
    const scenarios = getScenarioTemplates();
    const colors = scenarios.map(s => getScenarioColor(s.name));

    // Check that all colors are unique
    const uniqueColors = new Set(colors);
    expect(uniqueColors.size).toBe(4);

    // Check that colors are valid hex codes
    colors.forEach(color => {
      expect(color).toMatch(/^#[0-9a-f]{6}$/i);
    });
  });

  it('should have descriptive descriptions', () => {
    const scenarios = getScenarioTemplates();

    scenarios.forEach(scenario => {
      expect(scenario.description).toBeTruthy();
      expect(scenario.description.length).toBeGreaterThan(10);
    });
  });

  it('should have unique IDs', () => {
    const scenarios = getScenarioTemplates();
    const ids = scenarios.map(s => s.id);
    const uniqueIds = new Set(ids);

    expect(uniqueIds.size).toBe(4);
  });

  it('should default to par pricing', () => {
    const scenarios = getScenarioTemplates();

    scenarios.forEach(scenario => {
      expect(scenario.price).toBe(1.0);
    });
  });

  it('should initialize IRR to 0', () => {
    const scenarios = getScenarioTemplates();

    scenarios.forEach(scenario => {
      expect(scenario.irr).toBe(0);
    });
  });
});

describe('getScenarioColor', () => {
  it('should return correct color for Base scenario', () => {
    expect(getScenarioColor('Base')).toBe('#3b82f6');
  });

  it('should return correct color for Moderate Stress scenario', () => {
    expect(getScenarioColor('Moderate Stress')).toBe('#f59e0b');
  });

  it('should return correct color for Severe Stress scenario', () => {
    expect(getScenarioColor('Severe Stress')).toBe('#ef4444');
  });

  it('should return correct color for Upside scenario', () => {
    expect(getScenarioColor('Upside')).toBe('#10b981');
  });

  it('should return fallback gray color for unknown scenario', () => {
    expect(getScenarioColor('Unknown Scenario')).toBe('#6b7280');
  });
});

describe('getScenarioColors', () => {
  it('should return 4 colors', () => {
    const colors = getScenarioColors();
    expect(colors).toHaveLength(4);
  });

  it('should return colors in template order', () => {
    const colors = getScenarioColors();
    expect(colors).toEqual(['#3b82f6', '#f59e0b', '#ef4444', '#10b981']);
  });
});
