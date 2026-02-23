// ============================================================================
// Data Types for Lending Portfolio Analysis Tool
// ============================================================================

// Portfolio Summary
export interface Summary {
  total_upb: number;
  loan_count: number;
  avg_loan_size: number;
  date_range: {
    start: string;
    end: string;
  };
  generated_at: string;
}

// Stratification Data
export interface Stratification {
  segment: string;
  upb: number;
  count: number;
  pct_of_pool: number;
  avg_rate: number;
  avg_fico: number;
  cdr: number;
}

// Credit Metrics
export interface CreditMetrics {
  wac: number;        // Weighted Average Coupon
  wam: number;        // Weighted Average Maturity (months)
  wala: number;       // Weighted Average Loan Age (months)
  avg_fico: number;
  avg_dti: number;
  avg_loan_size: number;
  // Credit risk metrics (bd-37x)
  cdr: number;                // Cumulative Default Rate (annual)
  cpr: number;                // Cumulative Prepayment Rate (annual)
  loss_severity: number;      // Loss Given Default (LGD)
  recovery_rate: number;      // Recovery rate on defaults
  expected_loss: number;      // Expected Loss (PD × LGD)
  delinquency_rate: number;   // % of loans with recent delinquencies
  // Additional credit profile metrics (bd-37x Phase 1)
  avg_revol_util: number;     // Weighted avg revolving utilization
  avg_credit_age: number;     // Weighted avg credit history length (months)
  avg_total_accounts: number; // Weighted avg total credit accounts
  avg_inquiries: number;      // Weighted avg inquiries in last 6 months
  avg_lti: number;            // Weighted avg loan-to-income ratio
  risk_adjusted_yield: number; // WAC - Expected Loss
  // Portfolio concentration metrics (bd-37x Phase 2)
  grade_hhi: number;          // Grade concentration (Herfindahl-Hirschman Index)
  max_vintage_concentration: number; // % of portfolio in largest vintage
  max_vintage_name: string;   // Name of largest vintage (e.g., "2016Q4")
  avg_open_accounts: number;  // Weighted avg open credit accounts
  avg_public_records: number; // Weighted avg public records (bankruptcies, liens)
}

// Vintage Performance
export interface VintagePerformance {
  originated: number;
  cdr: number;
  cpr: number;
  loan_count: number;
}

// Cumulative Curve Point
export interface CumulativePoint {
  month: number;
  cumulative_cdr: number;
  cumulative_cpr: number;
  remaining_factor: number;
}

// Cumulative Curves by Vintage
export interface CumulativeCurves {
  [vintage: string]: {
    originated_upb: number;
    loan_count: number;
    max_age_months: number;
    monthly_curves: CumulativePoint[];
  };
}

// Roll Rate Distribution
export interface RollRates {
  distribution: Record<string, number>;
  data_type?: string;
  methodology: string;
  limitation: string | {
    summary: string;
    reason: string;
    what_would_be_needed: string[];
    what_this_shows_instead: string;
  };
}

// Vintage Assumptions
export interface VintageAssumption {
  vintage: string;
  upb: number;
  cdr_lifetime: number;
  cpr_lifetime: number;
  cdr_annual: number;
  cpr_annual: number;
  wac: number;
  wam: number;
}

// Base Assumptions
export interface BaseAssumptions {
  pool_cdr_lifetime: number;
  pool_cpr_lifetime: number;
  pool_cdr_annual: number;
  pool_cpr_annual: number;
  pool_cdr: number;
  pool_cpr: number;
  loss_severity: number;
  wac: number;
  wam: number;
  avg_term_years: number;
  by_vintage: VintageAssumption[];
}

// Portfolio Insights
export interface Insight {
  severity: 'info' | 'warning' | 'critical';
  category: string;
  title: string;
  description: string;
  recommendation: string;
}

export interface Insights {
  insights: Insight[];
}

// ============================================================================
// Cash Flow Projection Types
// ============================================================================

export interface CashFlowInput {
  upb: number;           // Unpaid principal balance
  wac: number;           // Weighted avg coupon (annual decimal)
  wam: number;           // Weighted avg maturity (months)
  cdr: number;           // Annual CDR assumption
  cpr: number;           // Annual CPR assumption
  lossSeverity: number;  // Loss severity (0-1)
  recoveryLag: number;   // Months until recovery
}

export interface MonthlyCashFlow {
  month: number;
  beginningBalance: number;
  scheduledPrincipal: number;
  scheduledInterest: number;
  prepayment: number;
  defaultPrincipal: number;
  recovery: number;
  endingBalance: number;
  netCashFlow: number;
}

// ============================================================================
// Scenario Analysis Types
// ============================================================================

export interface Scenario {
  id: string;
  name: string;
  description: string;
  cdr: number;
  cpr: number;
  lossSeverity: number;
  recoveryLag: number;
  color: string;
  price: number;
  irr: number;
}

export interface SensitivityPoint {
  cdr: number;
  cpr: number;
  irr: number;
}

// ============================================================================
// Complete Data Set
// ============================================================================

export interface PortfolioData {
  summary: Summary;
  creditMetrics: CreditMetrics;
  insights: Insights;
  baseAssumptions: BaseAssumptions;
  stratifications: {
    grade: Stratification[];
    term: Stratification[];
    purpose: Stratification[];
    state: Stratification[];
    vintage: Stratification[];
  };
  performance: {
    vintageCurves: Record<string, VintagePerformance>;
    cumulativeCurves: CumulativeCurves;
    rollRates: RollRates;
  };
}
