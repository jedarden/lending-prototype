# BD-575: Slider Range Analysis

## Objective
Ensure no vintage parameter value exceeds 70% of the slider's maximum range.

## Current Slider Ranges (from CashFlowProjection.tsx)

| Parameter | Min | Max | Unit |
|-----------|-----|-----|------|
| UPB | 100,000 | 10,000,000 | $ |
| WAC | 5 | 25 | % |
| WAM | 12 | 60 | months |
| CDR (Annual) | 0 | 30 | % |
| CPR (Annual) | 0 | 30 | % |
| Loss Severity | 0 | 100 | % |

## Maximum Vintage Values

Based on analysis of `base-assumptions.json` and `vintage-curves.json`:

| Parameter | Max Value | Source |
|-----------|-----------|--------|
| cdr_annual | 6.04% | 2012Q2: 0.06038982913229585 |
| cpr_annual | 41.6% | 2013Q1: 0.41596579871332007 |
| wac | 15.2% | 2012Q2: 0.1425142091706169 |
| wam | 45.1 months | 2011Q2: 45.12112896903175 |
| loss_severity | 71.8% | base-assumptions: 0.7179424493799298 |

## 70% Threshold Analysis

| Parameter | Max Vintage | Current Max | % of Max | Status | Required Max | New Max |
|-----------|-------------|-------------|----------|--------|--------------|---------|
| CDR (Annual) | 6.04% | 30% | 20% | ✅ OK | - | 30% |
| CPR (Annual) | 41.6% | 30% | 139% | ❌ FAIL | 59.4% | **60%** |
| WAC | 15.2% | 25% | 61% | ✅ OK | - | 25% |
| WAM | 45.1 | 60 | 75% | ❌ FAIL | 64.4 | **65** |
| Loss Severity | 71.8% | 100% | 72% | ❌ FAIL | 102.6% | **105%** |

## Required Changes

1. **CPR (Annual)**: Increase max from 30% to 60%
   - Vintage max: 41.6%
   - New slider max: 60%
   - New percentage: 41.6% / 60% = 69% ✅

2. **WAM**: Increase max from 60 to 65 months
   - Vintage max: 45.1 months
   - New slider max: 65 months
   - New percentage: 45.1 / 65 = 69% ✅

3. **Loss Severity**: Increase max from 100% to 105%
   - Vintage max: 71.8%
   - New slider max: 105%
   - New percentage: 71.8% / 105% = 68% ✅

## Files to Update

- `frontend/src/pages/CashFlowProjection.tsx` (lines 176-194)
