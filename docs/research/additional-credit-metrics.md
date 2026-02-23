# Additional Credit Metrics Research
**Bead:** bd-37x
**Date:** 2026-02-23
**Status:** Research Phase

## Executive Summary

This document researches additional industry-standard credit metrics that can be added to the Credit Metrics card in the lending portfolio analysis tool. The analysis focuses on metrics that:
1. Are industry-standard for consumer loan portfolios
2. Can be calculated from available Lending Club dataset
3. Add value beyond existing metrics
4. Are relevant for portfolio risk assessment

## Current Metrics (Baseline)

### Portfolio Characteristics
- **WAC** (Weighted Average Coupon): 13.38%
- **WAM** (Weighted Average Maturity): 19.3 months
- **WALA** (Weighted Average Loan Age): 30.6 months
- **Avg FICO**: 702.8
- **Avg DTI**: 19.2%
- **Avg Loan Size**: $15,041.66

### Credit Risk Indicators
- **Default Rate (CDR)**: 3.6% annual
- **Prepay Rate (CPR)**: 15.28% annual
- **Loss Severity (LGD)**: 71.79%
- **Recovery Rate**: 28.21%
- **Expected Loss (EL)**: 2.58% (PD × LGD)
- **Delinquency Rate**: 18.65%

## Recommended Additional Metrics

### Category 1: Credit Quality Indicators

#### 1. Weighted Average Revolving Utilization Rate
**Definition:** Average percentage of available credit being used on revolving accounts (credit cards, lines of credit), weighted by loan amount.

**Business Value:**
- High utilization (>80%) indicates financial stress and higher default risk
- Industry benchmark: 30-40% is healthy, >60% is concerning
- Strong predictor of near-term default risk

**Data Available:** ✅ Yes
- Column: `revol_util` (revolving line utilization rate)
- Calculation: Weighted average by `funded_amnt`

**Implementation Complexity:** LOW
```python
# Pseudo-code
valid_mask = ~df['revol_util'].isna()
avg_revol_util = (df.loc[valid_mask, 'revol_util'] * upb[valid_mask]).sum() / upb[valid_mask].sum()
```

**Display Format:** `42.5%` (Revolving credit usage)

---

#### 2. Weighted Average Total Accounts
**Definition:** Average number of credit accounts (open + closed), weighted by loan amount.

**Business Value:**
- Thin credit files (<5 accounts) indicate higher risk
- Too many accounts (>30) can indicate credit seeking behavior
- Industry benchmark: 10-25 accounts is typical

**Data Available:** ✅ Yes
- Column: `total_acc` (total number of credit lines)
- Calculation: Weighted average by `funded_amnt`

**Implementation Complexity:** LOW
```python
avg_total_accounts = (df['total_acc'] * upb).sum() / total_upb
```

**Display Format:** `18.5` (Average credit lines)

---

#### 3. Weighted Average Open Accounts
**Definition:** Average number of currently open credit accounts, weighted by loan amount.

**Business Value:**
- Measures active credit management
- Fewer open accounts may indicate recent credit problems
- More context for debt capacity

**Data Available:** ✅ Yes
- Column: `open_acc` (number of open credit lines)
- Calculation: Weighted average by `funded_amnt`

**Implementation Complexity:** LOW

**Display Format:** `12.3` (Active credit lines)

---

#### 4. Weighted Average Public Records
**Definition:** Average number of derogatory public records (bankruptcies, tax liens, judgments), weighted by loan amount.

**Business Value:**
- Direct indicator of severe credit stress
- Even one public record significantly increases default risk
- Industry benchmark: 0 is ideal, >0 requires monitoring

**Data Available:** ✅ Yes
- Column: `pub_rec` (number of derogatory public records)
- Calculation: Weighted average by `funded_amnt`

**Implementation Complexity:** LOW

**Display Format:** `0.08` (Public records per borrower)

---

#### 5. Weighted Average Inquiries (Last 6 Months)
**Definition:** Average number of hard credit inquiries in the past 6 months, weighted by loan amount.

**Business Value:**
- Multiple inquiries indicate credit seeking behavior
- Strong indicator of financial stress or major purchase
- Industry benchmark: 0-1 is normal, >3 is concerning

**Data Available:** ✅ Yes
- Column: `inq_last_6mths` (inquiries in last 6 months)
- Calculation: Weighted average by `funded_amnt`

**Implementation Complexity:** LOW

**Display Format:** `1.2` (Recent inquiries per borrower)

---

### Category 2: Portfolio Composition Metrics

#### 6. Weighted Average Credit History Length
**Definition:** Average age of borrower's oldest credit line in months, weighted by loan amount.

**Business Value:**
- Longer credit history indicates stability
- Thin files (<2 years) are higher risk
- Industry benchmark: 10+ years is strong

**Data Available:** ✅ Yes (ALREADY CALCULATED)
- Column: `earliest_cr_line` converted to `credit_age_months`
- This is already being calculated in `clean_data()` but not displayed

**Implementation Complexity:** VERY LOW (already exists)
```python
avg_credit_age = (df['credit_age_months'] * upb).sum() / total_upb
```

**Display Format:** `156.8 mo` (Credit history length)

---

#### 7. Home Ownership Distribution
**Definition:** Percentage breakdown of home ownership status (OWN, MORTGAGE, RENT, OTHER).

**Business Value:**
- Homeowners generally have lower default rates
- Mortgage holders show financial responsibility
- Useful for risk segmentation

**Data Available:** ✅ Yes
- Column: `home_ownership` (HOME, MORTGAGE, RENT, OWN, OTHER, NONE, ANY)
- Calculation: UPB-weighted distribution

**Implementation Complexity:** MEDIUM
```python
home_own_dist = df.groupby('home_ownership').agg({
    'funded_amnt': 'sum'
}).sort_values('funded_amnt', ascending=False)
home_own_pct = (home_own_dist / total_upb * 100).to_dict()
```

**Display Format:**
- Could be shown as a bar chart or text: `Mortgage: 45%, Rent: 35%, Own: 15%, Other: 5%`
- **Note:** This might be better suited for a separate "Portfolio Composition" section rather than Credit Metrics

---

### Category 3: Performance & Severity Metrics

#### 8. Severity-Adjusted Default Rate
**Definition:** Expected loss rate considering both default probability and loss severity.

**Business Value:**
- More accurate risk measure than raw default rate
- Two loans with 5% default rate but different severities have different risk profiles
- This is **already calculated as "Expected Loss"**

**Status:** ✅ Already implemented as `expected_loss` (PD × LGD)

---

#### 9. Vintage Concentration Risk
**Definition:** Percentage of portfolio in largest vintage quarter.

**Business Value:**
- High concentration in one vintage increases portfolio volatility
- Diversified vintages provide stability
- Industry benchmark: No single vintage should exceed 20%

**Data Available:** ✅ Yes
- Column: `vintage` (YYYYQN format, e.g., "2017Q1")
- Calculation: Max vintage UPB / total UPB

**Implementation Complexity:** MEDIUM
```python
vintage_dist = df.groupby('vintage')['funded_amnt'].sum().sort_values(ascending=False)
max_vintage_concentration = vintage_dist.iloc[0] / total_upb
```

**Display Format:** `8.5%` (Largest vintage: 2016Q4)

---

#### 10. Grade Concentration Risk
**Definition:** Percentage of portfolio in riskiest grade (Grade G).

**Business Value:**
- Measures tail risk exposure
- High concentration in low grades = high risk portfolio
- Industry benchmark: <10% in below-investment-grade

**Data Available:** ✅ Yes
- Column: `grade` (A, B, C, D, E, F, G)
- Calculation: Grade G UPB / total UPB, or Herfindahl index

**Implementation Complexity:** MEDIUM
```python
grade_dist = df.groupby('grade')['funded_amnt'].sum()
high_risk_concentration = grade_dist.get('G', 0) / total_upb

# Or Herfindahl-Hirschman Index (HHI)
grade_shares = grade_dist / total_upb
hhi = (grade_shares ** 2).sum()  # 1/n (diversified) to 1 (concentrated)
```

**Display Format:** `3.2%` (High-risk grade concentration) or `HHI: 0.18` (Diversification index)

---

### Category 4: Risk-Adjusted Return Metrics

#### 11. Risk-Adjusted Yield
**Definition:** WAC minus Expected Loss (net expected return).

**Business Value:**
- Shows portfolio profitability after expected credit losses
- More informative than raw coupon rate
- Industry benchmark: 3-8% for consumer loans

**Data Available:** ✅ Yes (derived from existing metrics)
- Calculation: WAC - Expected Loss

**Implementation Complexity:** VERY LOW
```python
risk_adjusted_yield = wac - expected_loss
```

**Display Format:** `10.80%` (Yield after expected losses)

---

#### 12. RAROC (Risk-Adjusted Return on Capital) - *Optional/Advanced*
**Definition:** Expected return divided by economic capital required.

**Business Value:**
- Industry-standard profitability metric
- Compares returns to risk capital
- Used in portfolio optimization

**Data Available:** ⚠️ Partial
- Would need to estimate economic capital (typically 8-12% of UPB for consumer loans)
- Can use regulatory capital as proxy

**Implementation Complexity:** MEDIUM-HIGH
```python
# Simplified RAROC
net_interest_income = wac - cost_of_funds  # Cost of funds unknown
expected_losses = expected_loss
operating_expenses = 0.02  # Estimate 2%
net_income = net_interest_income - expected_losses - operating_expenses
economic_capital = 0.10  # 10% of UPB
raroc = net_income / economic_capital
```

**Display Format:** `45.2%` (Risk-adjusted return on capital)

**Note:** Requires assumptions about cost of funds and operating expenses. May be too complex for initial implementation.

---

### Category 5: Operational Metrics

#### 13. Weighted Average Loan-to-Income (LTI) Ratio
**Definition:** Average ratio of loan amount to annual income, weighted by loan amount.

**Business Value:**
- Measures borrowing relative to income capacity
- High LTI indicates potential repayment stress
- Industry benchmark: <0.5 is conservative, >1.0 is aggressive

**Data Available:** ✅ Yes
- Columns: `loan_amnt`, `annual_inc`
- Calculation: Weighted average of (loan_amnt / annual_inc)

**Implementation Complexity:** LOW
```python
df['lti_ratio'] = df['loan_amnt'] / df['annual_inc'].replace(0, np.nan)
valid_lti = ~df['lti_ratio'].isna()
avg_lti = (df.loc[valid_lti, 'lti_ratio'] * upb[valid_lti]).sum() / upb[valid_lti].sum()
```

**Display Format:** `0.32` (Loan-to-income ratio)

---

#### 14. Debt Service Coverage Ratio (DSCR) - *Consumer Loan Adaptation*
**Definition:** Ratio of available income after debt payments to loan payment amount.

**Business Value:**
- Traditional DSCR is for commercial real estate (Net Operating Income / Debt Service)
- For consumer loans, this is effectively the inverse of DTI
- Not typically used for unsecured consumer loans

**Data Available:** ⚠️ Can approximate
- Columns: `annual_inc`, `installment`, `dti`
- Calculation: (Annual income - existing debt payments) / (loan installment × 12)

**Implementation Complexity:** MEDIUM
```python
# Monthly income available after existing debt
monthly_income = df['annual_inc'] / 12
existing_debt_payment = monthly_income * (df['dti'] / 100)
available_income = monthly_income - existing_debt_payment

# DSCR = available income / new loan payment
dscr = available_income / df['installment']
avg_dscr = (dscr * upb).sum() / total_upb
```

**Display Format:** `1.85` (Debt service coverage)

**Note:** This is less common for unsecured consumer loans. DTI is the industry standard for this portfolio type.

---

## Priority Matrix

### High Priority (Recommend Implementing)
1. **Weighted Average Revolving Utilization** - Strong default predictor, easy to implement
2. **Weighted Average Credit History Length** - Already calculated, just needs display
3. **Risk-Adjusted Yield** - Valuable profitability metric, trivial calculation
4. **Weighted Average Total Accounts** - Credit profile depth indicator
5. **Weighted Average Inquiries** - Credit-seeking behavior indicator
6. **Loan-to-Income Ratio** - Debt burden relative to income

### Medium Priority (Implement if space allows)
7. **Weighted Average Open Accounts** - Active credit management
8. **Weighted Average Public Records** - Severe derogatory indicator
9. **Grade Concentration Risk** - Tail risk exposure
10. **Vintage Concentration Risk** - Portfolio diversification

### Lower Priority (Consider for future enhancement)
11. **Home Ownership Distribution** - Better suited for separate section
12. **DSCR** - Less relevant for unsecured consumer loans (DTI is standard)
13. **RAROC** - Requires assumptions, more complex

---

## Recommended Implementation Plan

### Phase 1: Quick Wins (1-2 hours)
Add these metrics to the existing Credit Metrics card:

**New Section: "Credit Profile"**
- Weighted Avg Revolving Utilization: `42.5%`
- Weighted Avg Credit Age: `156.8 mo`
- Weighted Avg Total Accounts: `18.5`
- Weighted Avg Inquiries (6mo): `1.2`

**Add to "Portfolio Characteristics":**
- Loan-to-Income Ratio: `0.32`

**Add to "Credit Risk Indicators":**
- Risk-Adjusted Yield: `10.80%` (WAC - EL)

### Phase 2: Concentration Metrics (2-3 hours)
Add new "Portfolio Concentration" section:
- Grade Concentration (HHI): `0.18`
- Vintage Concentration: `8.5%` (Largest: 2016Q4)

### Phase 3: Advanced Metrics (Future)
- RAROC calculation (requires cost of funds assumptions)
- Delinquency bucket analysis (30/60/90+ days)
- Cure rate analysis

---

## Data Validation Notes

### Columns Available in Dataset
- ✅ `revol_util` - Revolving utilization
- ✅ `total_acc` - Total credit accounts
- ✅ `open_acc` - Open accounts
- ✅ `pub_rec` - Public records
- ✅ `inq_last_6mths` - Recent inquiries
- ✅ `earliest_cr_line` - Credit history start (already processed as `credit_age_months`)
- ✅ `annual_inc` - Annual income
- ✅ `installment` - Monthly payment
- ✅ `home_ownership` - Home ownership status
- ✅ `grade` - Lending Club grade
- ✅ `vintage` - Origination quarter (already calculated in `clean_data()`)

### Missing Data (Not Available)
- ❌ Property values (for true LTV calculation - not applicable to unsecured loans)
- ❌ Cost of funds (for net interest margin)
- ❌ Operating expenses (for RAROC)
- ❌ Current balance over time (for vintage curve analysis)

---

## Industry Standards & Benchmarks

### Revolving Utilization
- **Excellent:** <30%
- **Good:** 30-50%
- **Fair:** 50-75%
- **Poor:** >75%

### Credit History Length
- **Thin:** <24 months (high risk)
- **Emerging:** 24-60 months
- **Established:** 60-120 months
- **Strong:** >120 months

### Inquiries (Last 6 Months)
- **Normal:** 0-1
- **Moderate:** 2-3
- **High:** 4-6
- **Very High:** >6

### Loan-to-Income Ratio
- **Conservative:** <0.30
- **Moderate:** 0.30-0.50
- **Aggressive:** 0.50-1.00
- **Very Aggressive:** >1.00

### Portfolio Concentration (HHI)
- **Highly Diversified:** <0.15
- **Moderately Diversified:** 0.15-0.25
- **Concentrated:** >0.25

---

## UI/UX Recommendations

### Layout Suggestion
```
┌─────────────────────────────────────────────────┐
│ Credit Metrics                                   │
├─────────────────────────────────────────────────┤
│ Portfolio Characteristics                        │
│ [WAC] [WAM] [WALA] [Avg FICO] [Avg DTI] [Avg $] │
│ [NEW: LTI Ratio]                                │
│                                                  │
│ Credit Profile                                   │
│ [Revol Util] [Credit Age] [Total Accts]         │
│ [Inquiries 6mo]                                 │
│                                                  │
│ Credit Risk Indicators                          │
│ [CDR] [CPR] [LGD] [Recovery] [EL]              │
│ [NEW: Risk-Adj Yield] [Delinquency]            │
│                                                  │
│ Portfolio Concentration                         │
│ [Grade HHI] [Largest Vintage]                  │
└─────────────────────────────────────────────────┘
```

### Accessibility Considerations
- Include tooltips explaining each metric
- Use color coding for risk levels (green/yellow/red)
- Maintain consistent decimal precision (2 decimals for %, 1 for counts)

---

## References & Further Reading

### Industry Standards
1. **Basel III Capital Requirements** - Risk-weighted asset calculations
2. **Moody's Analytics** - Consumer loan loss severity models
3. **S&P Global** - ABS rating criteria for consumer loan portfolios
4. **CFPB Ability-to-Repay Rule** - DTI and income verification standards

### Academic Research
1. **Federal Reserve Bank** - Consumer Credit Panel research
2. **Journal of Banking & Finance** - Default prediction models
3. **Journal of Credit Risk** - Loss given default modeling

### Data Sources
- **Lending Club Historical Data** - 2.26M loans (2007-2018Q4)
- Available columns documented in dataset schema

---

## Conclusion

The most valuable additions to the Credit Metrics card are:

1. **Revolving Utilization** - Strongest incremental default predictor
2. **Credit History Length** - Already calculated, easy win
3. **Risk-Adjusted Yield** - Shows profitability after losses
4. **Total Accounts & Inquiries** - Credit behavior indicators
5. **Loan-to-Income Ratio** - Debt burden measure
6. **Concentration Metrics** - Portfolio diversification

These metrics complement the existing suite and provide a comprehensive view of portfolio credit quality, risk, and diversification. Implementation can be phased, starting with the highest-value, lowest-complexity metrics.

**Next Steps:**
1. Implement Phase 1 metrics (quick wins)
2. Add tests for new calculations
3. Update TypeScript types
4. Run ETL pipeline to generate updated JSON
5. Verify display in UI
6. Commit changes

---

**Document Status:** ✅ Complete
**Ready for Implementation:** Yes
**Estimated Effort:** Phase 1: 1-2 hours, Phase 2: 2-3 hours
