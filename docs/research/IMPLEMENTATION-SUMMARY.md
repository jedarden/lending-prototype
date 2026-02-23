# Credit Metrics Implementation Summary
**Bead:** bd-37x
**Date:** 2026-02-23

## Quick Reference

### Recommended Metrics to Add (Priority Order)

#### Phase 1: High-Value Quick Wins
1. ✅ **Weighted Avg Revolving Utilization** - `revol_util` column
   - Display: `42.5%` (Revolving credit usage)
   - Strong default predictor

2. ✅ **Weighted Avg Credit Age** - `credit_age_months` (already calculated!)
   - Display: `156.8 mo` (Credit history length)
   - Already exists in data, just needs display

3. ✅ **Risk-Adjusted Yield** - Calculated: `WAC - Expected Loss`
   - Display: `10.80%` (Yield after expected losses)
   - Trivial calculation, high business value

4. ✅ **Weighted Avg Total Accounts** - `total_acc` column
   - Display: `18.5` (Average credit lines)
   - Credit profile depth

5. ✅ **Weighted Avg Inquiries** - `inq_last_6mths` column
   - Display: `1.2` (Recent inquiries per borrower)
   - Credit-seeking behavior

6. ✅ **Loan-to-Income Ratio** - Calculated: `loan_amnt / annual_inc`
   - Display: `0.32` (Loan-to-income ratio)
   - Debt burden measure

#### Phase 2: Portfolio Risk
7. **Grade Concentration (HHI)** - Herfindahl index on `grade`
   - Display: `0.18` (Diversification index)
   - Tail risk exposure

8. **Vintage Concentration** - Max concentration in `vintage` column
   - Display: `8.5%` (Largest: 2016Q4)
   - Vintage diversification

## Implementation Checklist

### Backend (ETL)
- [ ] Add calculations to `etl/etl.py::calculate_credit_metrics()`
- [ ] Update tests in `etl/tests/test_credit_metrics.py`
- [ ] Run ETL to regenerate JSON: `cd etl && python etl.py`
- [ ] Verify output in `frontend/src/data/credit-metrics.json`

### Frontend (TypeScript)
- [ ] Update `CreditMetrics` interface in `frontend/src/lib/types/index.ts`
- [ ] Update `CreditMetricsCard.tsx` component
- [ ] Add new section for "Credit Profile" metrics
- [ ] Update tests in `frontend/src/lib/calculations/metrics.test.ts`
- [ ] Run tests: `cd frontend && npm test`

### UI Layout Recommendation
```
Credit Metrics Card
├── Portfolio Characteristics (existing + LTI)
│   WAC, WAM, WALA, Avg FICO, Avg DTI, Avg Loan Size
│   + Loan-to-Income Ratio
│
├── Credit Profile (NEW SECTION)
│   Revolving Utilization, Credit Age, Total Accounts, Inquiries
│
├── Credit Risk Indicators (existing + Risk-Adj Yield)
│   CDR, CPR, LGD, Recovery Rate, Expected Loss, Delinquency
│   + Risk-Adjusted Yield
│
└── Portfolio Concentration (NEW SECTION - Phase 2)
    Grade HHI, Vintage Concentration
```

## Sample Calculation Code

### 1. Revolving Utilization
```python
valid_revol = ~df['revol_util'].isna()
avg_revol_util = (df.loc[valid_revol, 'revol_util'] * upb[valid_revol]).sum() / upb[valid_revol].sum()
```

### 2. Credit Age (already exists!)
```python
# Already calculated in clean_data() as df['credit_age_months']
avg_credit_age = (df['credit_age_months'] * upb).sum() / total_upb
```

### 3. Risk-Adjusted Yield
```python
risk_adjusted_yield = wac - expected_loss
```

### 4. Total Accounts
```python
avg_total_accounts = (df['total_acc'] * upb).sum() / total_upb
```

### 5. Inquiries (6 months)
```python
valid_inq = ~df['inq_last_6mths'].isna()
avg_inquiries = (df.loc[valid_inq, 'inq_last_6mths'] * upb[valid_inq]).sum() / upb[valid_inq].sum()
```

### 6. Loan-to-Income
```python
df['lti_ratio'] = df['loan_amnt'] / df['annual_inc'].replace(0, np.nan)
valid_lti = ~df['lti_ratio'].isna()
avg_lti = (df.loc[valid_lti, 'lti_ratio'] * upb[valid_lti]).sum() / upb[valid_lti].sum()
```

## TypeScript Interface Update
```typescript
export interface CreditMetrics {
  // Existing
  wac: number;
  wam: number;
  wala: number;
  avg_fico: number;
  avg_dti: number;
  avg_loan_size: number;
  cdr: number;
  cpr: number;
  loss_severity: number;
  recovery_rate: number;
  expected_loss: number;
  delinquency_rate: number;

  // NEW - Phase 1
  avg_revol_util: number;
  avg_credit_age: number;
  risk_adjusted_yield: number;
  avg_total_accounts: number;
  avg_inquiries_6m: number;
  avg_lti_ratio: number;

  // NEW - Phase 2 (optional)
  grade_hhi?: number;
  max_vintage_concentration?: number;
  max_vintage_name?: string;
}
```

## Testing Strategy

### Unit Tests (ETL)
```python
def test_avg_revol_util_exists(full_data):
    metrics = calculate_credit_metrics(full_data)
    assert 'avg_revol_util' in metrics
    assert 0 <= metrics['avg_revol_util'] <= 100

def test_risk_adjusted_yield(full_data):
    metrics = calculate_credit_metrics(full_data)
    assert 'risk_adjusted_yield' in metrics
    # Should be WAC - Expected Loss
    expected = metrics['wac'] - metrics['expected_loss']
    assert abs(metrics['risk_adjusted_yield'] - expected) < 0.001
```

### E2E Tests (Frontend)
```typescript
test('displays new credit profile metrics', async ({ page }) => {
  await page.goto('/');
  await page.getByText('Credit Profile').click();
  await expect(page.getByText('Revolving Utilization')).toBeVisible();
  await expect(page.getByText('Credit Age')).toBeVisible();
});
```

## Estimated Effort
- **Backend Implementation:** 1-2 hours
- **Frontend Implementation:** 1-2 hours
- **Testing:** 1 hour
- **Total:** 3-5 hours

## Next Steps
1. Review this implementation plan
2. Implement Phase 1 metrics in ETL
3. Add corresponding unit tests
4. Update TypeScript types and UI component
5. Run tests and verify
6. Commit and push changes
7. (Optional) Implement Phase 2 concentration metrics

## References
- Full research document: `docs/research/additional-credit-metrics.md`
- Current ETL code: `etl/etl.py`
- UI component: `frontend/src/components/analytics/CreditMetricsCard.tsx`
