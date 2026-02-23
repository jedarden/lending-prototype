// ============================================================================
// Scenario Template System
// Provides data-driven scenario templates derived from base assumptions
// ============================================================================

import type { Scenario } from '../types';
import { baseAssumptions } from './loader';

/**
 * Scenario multipliers for CDR and CPR
 */
interface ScenarioMultiplier {
  name: string;
  description: string;
  cdrMultiplier: number;
  cprMultiplier: number;
  color: string;
}

/**
 * Template scenario definitions with multipliers
 */
const SCENARIO_TEMPLATES: ScenarioMultiplier[] = [
  {
    name: 'Base',
    description: 'Base case using portfolio historical rates',
    cdrMultiplier: 1.0,
    cprMultiplier: 1.0,
    color: '#3b82f6', // blue-500
  },
  {
    name: 'Moderate Stress',
    description: 'Increased defaults, reduced prepayments',
    cdrMultiplier: 1.5,
    cprMultiplier: 0.75,
    color: '#f59e0b', // amber-500
  },
  {
    name: 'Severe Stress',
    description: 'High defaults, minimal prepayments',
    cdrMultiplier: 2.0,
    cprMultiplier: 0.5,
    color: '#ef4444', // red-500
  },
  {
    name: 'Upside',
    description: 'Low defaults, high prepayments',
    cdrMultiplier: 0.5,
    cprMultiplier: 1.5,
    color: '#10b981', // green-500
  },
];

/**
 * Derives template scenarios from base assumptions
 *
 * Generates 4 standard scenarios:
 * - Base: 1x CDR, 1x CPR
 * - Moderate Stress: 1.5x CDR, 0.75x CPR
 * - Severe Stress: 2x CDR, 0.5x CPR
 * - Upside: 0.5x CDR, 1.5x CPR
 *
 * @returns Array of scenario templates with multipliers applied
 */
export function getScenarioTemplates(): Scenario[] {
  // Base assumptions are in decimal form (e.g., 0.036 = 3.6%)
  // CDR and CPR are stored as percentages for display (e.g., 3.6 not 0.036)
  // lossSeverity is stored as decimal for calculations (e.g., 0.718 not 71.8)
  const baseCDR = baseAssumptions.pool_cdr_annual * 100;
  const baseCPR = baseAssumptions.pool_cpr_annual * 100;
  const baseLossSeverity = baseAssumptions.loss_severity; // Keep as decimal!

  return SCENARIO_TEMPLATES.map((template, index) => ({
    id: `template-${index}`,
    name: template.name,
    description: template.description,
    cdr: baseCDR * template.cdrMultiplier,
    cpr: baseCPR * template.cprMultiplier,
    lossSeverity: baseLossSeverity,
    recoveryLag: 6, // Default 6 months recovery lag
    color: template.color,
    price: 1.0, // Par price as default
    irr: 0, // Will be calculated by cash flow engine
  }));
}

/**
 * Gets the color for a specific scenario template by name
 * @param scenarioName - Name of the scenario (Base, Moderate Stress, etc.)
 * @returns Hex color code
 */
export function getScenarioColor(scenarioName: string): string {
  const template = SCENARIO_TEMPLATES.find(t => t.name === scenarioName);
  return template?.color || '#6b7280'; // gray-500 as fallback
}

/**
 * Gets all scenario colors for charting
 * @returns Array of hex color codes in template order
 */
export function getScenarioColors(): string[] {
  return SCENARIO_TEMPLATES.map(t => t.color);
}
