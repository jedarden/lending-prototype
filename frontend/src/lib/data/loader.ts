// ============================================================================
// Data Loader Module
// Imports pre-computed JSON data files for the application
// ============================================================================

// Summary Data
import summary from '@/data/summary.json';
import creditMetrics from '@/data/credit-metrics.json';
import baseAssumptions from '@/data/base-assumptions.json';
import insightsRaw from '@/data/insights.json';

// Type imports for type safety
import type { PortfolioData, Insights } from '../types';

// Cast insights to proper type (JSON imports don't preserve union types)
const insights: Insights = insightsRaw as Insights;

// Stratification Data
import gradeStrat from '@/data/stratifications/by-grade.json';
import termStrat from '@/data/stratifications/by-term.json';
import purposeStrat from '@/data/stratifications/by-purpose.json';
import stateStrat from '@/data/stratifications/by-state.json';
import vintageStrat from '@/data/stratifications/by-vintage.json';

// Performance Data
import vintageCurves from '@/data/performance/vintage-curves.json';
import cumulativeCurves from '@/data/performance/cumulative-curves.json';
import rollRates from '@/data/performance/roll-rates.json';

/**
 * Complete dataset for the lending portfolio analysis tool.
 * All data is pre-computed and loaded as static JSON.
 */
export const data: PortfolioData = {
  summary,
  creditMetrics,
  insights,
  baseAssumptions,
  stratifications: {
    grade: gradeStrat,
    term: termStrat,
    purpose: purposeStrat,
    state: stateStrat,
    vintage: vintageStrat,
  },
  performance: {
    vintageCurves,
    cumulativeCurves,
    rollRates,
  },
};

// Re-export individual data modules for convenience
export { summary, creditMetrics, insights, baseAssumptions };
export { gradeStrat, termStrat, purposeStrat, stateStrat, vintageStrat };
export { vintageCurves, cumulativeCurves, rollRates };

// Re-export scenario template functions
export { getScenarioTemplates, getScenarioColor, getScenarioColors } from './scenarios';

// ============================================================================
// Formatting Utilities
// ============================================================================

/**
 * Format a number as USD currency with B/M/K notation
 * @example formatCurrency(24870000000) // "$24.87B"
 * @example formatCurrency(14553) // "$14,553"
 */
export function formatCurrency(value: number): string {
  if (value >= 1e9) return `$${(value / 1e9).toFixed(2)}B`;
  if (value >= 1e6) return `$${(value / 1e6).toFixed(1)}M`;
  return `$${value.toLocaleString()}`;
}

/**
 * Format a number with K/M/B notation
 * @example formatNumber(2260668) // "2.26M"
 * @example formatNumber(14553) // "14,553"
 */
export function formatNumber(value: number): string {
  if (value >= 1e6) return `${(value / 1e6).toFixed(2)}M`;
  if (value >= 1e3) return `${(value / 1e3).toFixed(1)}K`;
  return value.toLocaleString();
}
