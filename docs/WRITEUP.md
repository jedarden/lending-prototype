# Lending Portfolio Analysis Tool - Technical Writeup

**Date:** February 2026 | **Portfolio:** 10,000 loans | **UPB:** $140.7M

---

## 1. Data Issues and Resolutions

### Interest Rate Format Inconsistency
The `int_rate` field contained mixed formats: string percentages (`"13.99%"`) and numeric decimals (`0.1399`). The ETL pipeline normalizes all values to decimal representation with unit tests validating both formats.

### Roll Rate Data Limitation
**Critical limitation:** The Lending Club dataset provides only point-in-time final loan status, not monthly payment history. True roll rate transition matrices (e.g., "30% of 30-DPD loans become 60-DPD") require loan-level payment history unavailable in this dataset. The application displays **Loan Status Distribution** instead, with a disclaimer explaining this limitation.

### Date Range Handling
Loan origination dates span 2007-2018 with no explicit cutoff. Used `max(issue_d)` = **2018-12-01** as the portfolio snapshot date for all performance calculations.

---

## 2. Metric Definitions

| Metric | Definition | Formula |
|--------|------------|---------|
| **CDR** | Cumulative Default Rate | Total Defaults / Original UPB |
| **CPR** | Conditional Prepayment Rate (annual) | Annualized prepayment rate |
| **SMM** | Single Monthly Mortality | `1 - (1 - CPR)^(1/12)` |
| **MDR** | Monthly Default Rate | `1 - (1 - CDR)^(1/12)` |
| **IRR** | Internal Rate of Return | Rate where NPV = 0 (bisection method) |
| **Loss Severity** | % of defaulted balance not recovered | Losses / Defaulted Principal |

### Cash Flow Model
Monthly projections use standard amortization with:
- **Scheduled payments:** Level-pay amortization based on WAC and WAM
- **Prepayments:** Applied using SMM to remaining balance after scheduled principal
- **Defaults:** Applied using MDR to remaining balance after prepayments
- **Recoveries:** Lagged by 6 months, reduced by loss severity (default: 40%)

---

## 3. Key Portfolio Insights

### Geographic Concentration Risk
California represents **14.7% of UPB** ($20.7M) - significant concentration risk. Top 5 states account for 40% of the portfolio. Recommendation: Monitor CA economic indicators as leading stress indicators.

### Purpose Concentration
**Debt consolidation loans comprise 59.2% of UPB** ($83.4M). These borrowers are refinancing existing debt, indicating higher DTI profiles and sensitivity to rate changes. Historical data shows debt consolidation loans had 30% higher default rates during the 2008 GFC.

### Vintage Performance
2007-2008 vintages show 12-15% delinquency rates vs. 4-6% for 2015-2018 vintages. Drivers include looser pre-crisis underwriting and GFC timing. Consider selling older vintages to reduce tail risk.

---

## 4. Scenario Analysis & Stress Testing

### Base Case Assumptions
| Parameter | Value | Source |
|-----------|-------|--------|
| CDR | 5% | Historical portfolio average |
| CPR | 10% | Industry benchmark |
| Loss Severity | 40% | Unsecured lending standard |
| WAC | 12.5% | Portfolio weighted average |
| WAM | 36 months | Portfolio weighted average |

### Recommended Stress Scenarios

**Mild Recession (GFC-Lite)**
- CDR: 12% (+7pp) | CPR: 5% (-5pp) | Loss Severity: 50%
- Expected IRR impact: ~4pp reduction

**Severe Recession (2008 GFC)**
- CDR: 20% (+15pp) | CPR: 3% (prepayment lockup) | Loss Severity: 60%
- Expected IRR impact: Near breakeven

**Upside (Low Unemployment)**
- CDR: 3% (-2pp) | CPR: 25% (+15pp) | Loss Severity: 30%
- Note: High prepayments reduce duration and interest income

### Sensitivity Analysis
IRR is most sensitive to **CDR changes** (elasticity: -0.8). A 1% increase in CDR reduces IRR by ~0.8%. Credit quality is the primary value driver.

---

## 5. Technical Implementation

**Stack:** React 18 + TypeScript + Vite | Tailwind CSS | Recharts | Cloudflare Pages

**Test Coverage:** 85%+ with 420+ unit tests covering IRR calculations, cash flow projections, and edge cases.

**Architecture:** Frontend-only static application. All calculations run client-side. Pre-computed analytics data bundled as JSON from Python ETL pipeline.
