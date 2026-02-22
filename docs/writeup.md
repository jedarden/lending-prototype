# Lending Club Portfolio Analysis: Methodology & Data Quality

## Data Issues and Handling

### Interest Rate Format Inconsistency

The `int_rate` column in the Lending Club dataset contains mixed formats. Some records store rates as strings with percent signs (e.g., `"13.99%"`), while others store numeric values directly (e.g., `13.99`). This inconsistency appears to stem from changes in data export processes over the 2007-2018 period.

**Solution:** The ETL pipeline checks the data type dynamically and normalizes all values:

```python
if df['int_rate'].dtype == 'object':
    df['int_rate'] = df['int_rate'].astype(str).str.replace('%', '').astype(float)
df['int_rate_decimal'] = df['int_rate'] / 100
```

After normalization, all rates are stored as decimal values (e.g., `0.1399`) for consistent use in calculations.

### Missing Payment History for Roll Rates

The public Lending Club dataset provides only the **final loan status** for each loan (e.g., "Fully Paid", "Charged Off", "Current"). It does not include monthly payment history or delinquency status transitions that would enable true roll rate analysis.

**Impact:** Traditional roll rate matrices showing transitions between delinquency buckets (Current → 30-day → 60-day → 90+ day → Default) cannot be constructed from this data.

**Solution:** We acknowledge this limitation and provide a simplified status distribution based on final loan states. For investors requiring true roll rate analysis, access to loan-level payment history data would be necessary.

### Employment Length Normalization

Employment length is stored as categorical strings (e.g., "10+ years", "< 1 year"). We mapped these to numeric values for weighted average calculations:

| Original Value | Normalized Value |
|----------------|------------------|
| < 1 year       | 0.5              |
| 1 year         | 1                |
| 2-9 years      | 2-9              |
| 10+ years      | 10               |

### FICO Score Representation

FICO scores are provided as ranges (`fico_range_low`, `fico_range_high`) rather than point estimates. We calculate the midpoint as a representative score:

```
fico_mid = (fico_range_low + fico_range_high) / 2
```

---

## Metric Definitions

### Credit Metrics (Weighted Averages)

All portfolio-level credit metrics are **UPB-weighted** (weighted by Unpaid Principal Balance):

- **WAC (Weighted Average Coupon):** `Σ(upb_i × rate_i) / Σ(upb_i)` — The average interest rate across the portfolio.
- **WAM (Weighted Average Maturity):** `Σ(upb_i × term_i) / Σ(upb_i)` — The average remaining term in months.
- **WALA (Weighted Average Loan Age):** `Σ(upb_i × age_i) / Σ(upb_i)` — The average age of the underlying credit files.
- **Average FICO:** `Σ(upb_i × fico_i) / Σ(upb_i)` — UPB-weighted average credit score.

**Portfolio summary:**

| Metric | Value |
|--------|-------|
| WAC    | 13.09% |
| WAM    | 42.9 months |
| WALA   | 48 months |
| Avg FICO | 699 |
| Avg DTI | 18.9 |

### Default and Prepayment Rates

**Cumulative Default Rate (CDR)** measures the total proportion of loans that have charged off:

```
CDR_lifetime = (Charged Off Loans) / (Total Loans in Vintage)
```

**Cumulative Prepayment Rate (CPR)** estimates the proportion of loans that paid off early:

```
CPR_lifetime = (Fully Paid Loans) / (Total Non-Defaulted Loans)
```

**Pool-level observations (from analysis):**

| Metric | Lifetime | Annualized |
|--------|----------|------------|
| CDR    | 19.96%   | ~5.0%      |
| CPR    | 40.02%   | ~10.0%     |
| Loss Severity | 89% | —          |

Note: CPR uses a simplified proxy. True CPR calculations require monthly prepayment data to apply the standard PSA/SMM methodology. The annualized rate is approximated by dividing the lifetime rate by the average term (~4 years).

### Lifetime to Annual Rate Conversion

For cash flow modeling, we need annualized rates. The conversion from lifetime to annual rates depends on the average loan term:

```
Annual_Rate ≈ Lifetime_Rate / Average_Term_Years
```

For monthly cash flow projections, we convert annual rates to monthly using the compound formula:

```
Monthly_Rate = 1 - (1 - Annual_Rate)^(1/12)
```

This gives us:
- **SMM (Single Monthly Mortality)** from CPR: `SMM = 1 - (1 - CPR)^(1/12)`
- **MDR (Monthly Default Rate)** from CDR: `MDR = 1 - (1 - CDR)^(1/12)`

### Recovery Lag

When a loan defaults, recovery of principal through collections typically occurs with a delay. The cash flow model uses a **recovery lag** parameter (in months) to model this timing:

1. When a default occurs, the defaulted principal is added to a queue
2. After `recovery_lag` months, a recovery is recognized
3. The recovery amount equals: `Defaulted_Principal × (1 - Loss_Severity)`

**Default assumption:** 3-month recovery lag, based on industry practice for unsecured consumer loans.

### Loss Severity

Loss severity represents the percentage of defaulted principal that is **not recovered**:

```
Loss Severity = 1 - (Total Recoveries / Total Defaults)
Recovery Rate = 1 - Loss Severity
```

**Observed loss severity:** 89% — meaning only 11 cents per dollar is recovered on defaulted loans. This high severity is expected for unsecured consumer debt where borrowers have already demonstrated inability or unwillingness to pay.

The ETL estimates loss severity from the actual recovery data in the dataset, falling back to 40% (industry standard) when insufficient recovery data exists.

---

## Cash Flow Projection Methodology

The cash flow model uses standard amortization with parallel prepayment and default curves:

1. **Scheduled Payment:** Level-pay amortization based on remaining balance and term
2. **Scheduled Interest:** `Balance × Monthly_Rate`
3. **Scheduled Principal:** `Scheduled_Payment - Scheduled_Interest`
4. **Prepayment:** `(Balance - Scheduled_Principal) × SMM`
5. **Default:** `(Balance - Scheduled_Principal - Prepayment) × MDR`
6. **Recovery:** (From defaults N months ago) × (1 - Loss_Severity)

**Net Cash Flow** = Principal + Interest + Prepayment + Recovery

### IRR Calculation

Internal Rate of Return is calculated using bisection method (binary search) to find the discount rate where NPV equals zero. The algorithm:

1. Searches for the monthly rate where `NPV = 0`
2. Converts to annual rate: `Annual_IRR = (1 + Monthly_IRR)^12 - 1`

The inverse problem—finding the price for a target IRR—is solved directly using present value calculation, which is more efficient than iterative search.
