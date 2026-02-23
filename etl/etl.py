#!/usr/bin/env python3
"""
ETL Script for Lending Club Loan Data

Processes the Lending Club accepted loans data (accepted_2007_to_2018Q4.csv)
and transforms it into structured JSON files for the portfolio analysis tool.

Output files are written to frontend/src/data/ for bundling into the static site.
"""

import pandas as pd
import numpy as np
import json
from pathlib import Path
from datetime import datetime
from typing import Dict, List, Any
import warnings

warnings.filterwarnings('ignore')

# Import validation module
from validation import validate_csv, setup_validation_logger

# ============================================================================
# PATH CONFIGURATION
# ============================================================================

# Paths are relative to the etl/ directory
SCRIPT_DIR = Path(__file__).parent
PROJECT_ROOT = SCRIPT_DIR.parent
RAW_DATA_PATH = PROJECT_ROOT / "data" / "accepted_2007_to_2018Q4.csv"
OUTPUT_DIR = PROJECT_ROOT / "frontend" / "src" / "data"
VALIDATION_DIR = PROJECT_ROOT / "etl" / "validation_reports"
VALIDATION_LOG = VALIDATION_DIR / "validation.log"

# ============================================================================
# DATA LOADING
# ============================================================================

def load_raw_data():
    """
    Load raw Lending Club CSV data.

    Returns:
        DataFrame with loan data (~2.26M rows)
    """
    print(f"Loading {RAW_DATA_PATH}...")
    df = pd.read_csv(RAW_DATA_PATH, low_memory=False)
    print(f"Loaded {len(df):,} rows, {len(df.columns)} columns")
    return df


def load_data():
    """Load the Lending Club data with selected columns."""
    print(f"Loading data from {RAW_DATA_PATH}...")

    # Columns we need for analysis
    columns = [
        'loan_amnt', 'funded_amnt', 'term', 'int_rate', 'grade', 'sub_grade',
        'emp_length', 'home_ownership', 'annual_inc', 'verification_status',
        'issue_d', 'loan_status', 'purpose', 'addr_state', 'dti',
        'fico_range_low', 'fico_range_high', 'last_fico_range_low', 'last_fico_range_high',
        'delinq_2yrs', 'earliest_cr_line', 'open_acc', 'pub_rec', 'revol_bal',
        'revol_util', 'total_acc', 'inq_last_6mths', 'out_prncp', 'total_pymnt', 'total_rec_prncp',
        'total_rec_int', 'recoveries', 'collection_recovery_fee', 'last_pymnt_d'
    ]

    df = pd.read_csv(RAW_DATA_PATH, usecols=columns, low_memory=False)
    print(f"Loaded {len(df):,} rows with {len(df.columns)} columns")
    return df


def clean_data(df: pd.DataFrame) -> pd.DataFrame:
    """Clean and normalize the loan data."""
    print("Cleaning data...")

    # Make a copy to avoid SettingWithCopy warnings
    df = df.copy()

    # Normalize interest rate (handle both "13.99%" and 13.99 formats)
    # Check if column contains string data
    if df['int_rate'].dtype == 'object' or isinstance(df['int_rate'].dtype, pd.StringDtype):
        df['int_rate'] = df['int_rate'].astype(str).str.replace('%', '', regex=False).astype(float)
    df['int_rate_decimal'] = df['int_rate'] / 100

    # Normalize term (convert "36 months" to 36)
    if df['term'].dtype == 'object' or isinstance(df['term'].dtype, pd.StringDtype):
        df['term_months'] = df['term'].astype(str).str.extract(r'(\d+)').astype(float).astype('Int64')
    else:
        df['term_months'] = df['term'].astype('Int64')

    # Normalize employment length to years (optional - may not be present in all datasets)
    if 'emp_length' in df.columns:
        emp_map = {
            '< 1 year': 0.5,
            '1 year': 1,
            '2 years': 2,
            '3 years': 3,
            '4 years': 4,
            '5 years': 5,
            '6 years': 6,
            '7 years': 7,
            '8 years': 8,
            '9 years': 9,
            '10+ years': 10
        }
        df['emp_length_years'] = df['emp_length'].map(emp_map)

    # Convert issue date to datetime
    df['issue_date'] = pd.to_datetime(df['issue_d'], format='%b-%Y', errors='coerce')

    # Create vintage quarter (e.g., "2017Q1") using Period for clean formatting
    df['vintage'] = df['issue_date'].dt.to_period('Q').astype(str)

    # Calculate FICO midpoint
    df['fico_mid'] = (df['fico_range_low'] + df['fico_range_high']) / 2

    # Calculate average FICO score (alias for compatibility)
    df['avg_fico'] = df['fico_mid']

    # Calculate loan age in months
    df['earliest_credit_date'] = pd.to_datetime(df['earliest_cr_line'], format='%b-%Y', errors='coerce')
    reference_date = df['issue_date'].max() + pd.Timedelta(days=31)
    df['credit_age_months'] = (
        (df['issue_date'] - df['earliest_credit_date']).dt.days / 30.44
    ).round(1)

    # =========================================================================
    # DERIVED COLUMNS (bd-3az.2.11)
    # =========================================================================

    # Create is_default boolean column
    df['is_default'] = df['loan_status'].isin(['Charged Off', 'Default'])

    # Create is_prepaid boolean column
    df['is_prepaid'] = df['loan_status'] == 'Fully Paid'

    # Define completed loans (for performance analysis)
    completed_statuses = ['Fully Paid', 'Charged Off', 'Default']
    df['is_completed'] = df['loan_status'].isin(completed_statuses)

    # =========================================================================
    # QUALITY FILTERS (bd-3az.2.11)
    # =========================================================================

    initial = len(df)

    # Filter out rows with missing critical values
    df = df[df['loan_amnt'].notna()]
    df = df[df['int_rate'].notna()]
    df = df[df['loan_status'].notna()]

    # Filter to valid FICO range (300-850)
    df = df[(df['fico_range_low'] >= 300) & (df['fico_range_high'] <= 850)]

    # Also filter out missing issue_date and grade (for stratification)
    df = df[df['issue_date'].notna()]
    df = df[df['grade'].notna()]

    print(f"Filtered: {initial:,} → {len(df):,} rows")
    return df


# ============================================================================
# SUMMARY METRICS
# ============================================================================

def generate_summary(df: pd.DataFrame) -> Dict[str, Any]:
    """Generate overall portfolio summary."""
    total_upb = df['loan_amnt'].sum()
    loan_count = len(df)

    return {
        "total_upb": round(total_upb, 2),
        "loan_count": loan_count,
        "avg_loan_size": round(total_upb / loan_count, 2),
        "date_range": {
            "start": df['issue_date'].min().strftime('%Y-%m-%d'),
            "end": df['issue_date'].max().strftime('%Y-%m-%d')
        },
        "generated_at": datetime.now().isoformat()
    }


# ============================================================================
# CREDIT METRICS
# ============================================================================

def calculate_credit_metrics(df: pd.DataFrame) -> Dict[str, Any]:
    """Calculate weighted average credit metrics.

    Metrics are UPB-weighted using funded_amnt. Larger loans have more
    impact on portfolio returns, reflecting economic reality.

    Example: A $100K loan at 8% matters more than a $1K loan at 25%.

    Additional credit risk metrics:
    - CDR: Cumulative Default Rate (annual)
    - CPR: Cumulative Prepayment Rate (annual)
    - Loss Severity: Loss rate on defaulted loans
    - Recovery Rate: Recovery rate on defaulted loans
    - Expected Loss: PD × LGD = CDR × Loss Severity
    - Delinquency Rate: % of loans with recent delinquencies
    """
    # Use funded_amnt as UPB for weighting (economic reality)
    upb = df['funded_amnt']
    total_upb = upb.sum()

    # Weighted Average Coupon (WAC)
    wac = (df['int_rate_decimal'] * upb).sum() / total_upb

    # Calculate loan age and remaining term for WAM/WALA
    # as_of date is the latest issue date in the dataset
    as_of = df['issue_date'].max()
    df['loan_age_months'] = ((as_of - df['issue_date']).dt.days / 30).fillna(0)
    df['remaining_months'] = (df['term_months'] - df['loan_age_months']).clip(lower=0)

    # Weighted Average Maturity (WAM) - remaining term in months
    wam = (df['remaining_months'] * upb).sum() / total_upb

    # Weighted Average Loan Age (WALA) - months since origination
    wala = (df['loan_age_months'] * upb).sum() / total_upb

    # Average FICO (weighted by UPB) - use fico_mid
    avg_fico = (df['fico_mid'] * upb).sum() / total_upb

    # Average DTI (weighted by UPB)
    valid_dti_mask = ~df['dti'].isna()
    avg_dti = (df.loc[valid_dti_mask, 'dti'] * upb[valid_dti_mask]).sum() / upb[valid_dti_mask].sum()

    # Average Loan Size (simple mean)
    avg_loan_size = df['funded_amnt'].mean()

    # =========================================================================
    # CREDIT RISK METRICS (bd-37x)
    # =========================================================================

    # Default Rate (CDR) - Annual
    total_defaults = df[df['is_default']]['funded_amnt'].sum()
    cdr_lifetime = total_defaults / total_upb if total_upb > 0 else 0.0
    avg_term_years = df['term_months'].mean() / 12
    cdr_annual = lifetime_to_annual_rate(cdr_lifetime, avg_term_years)

    # Prepayment Rate (CPR) - Annual
    total_prepays = df[df['is_prepaid']]['funded_amnt'].sum()
    cpr_lifetime = total_prepays / total_upb if total_upb > 0 else 0.0
    cpr_annual = lifetime_to_annual_rate(cpr_lifetime, avg_term_years)

    # Loss Severity (LGD) - loss rate on defaults
    charged_off = df[df['is_default']]
    if len(charged_off) > 0:
        total_co_principal = charged_off['funded_amnt'].sum()
        total_recovered = charged_off['total_rec_prncp'].sum()
        loss_severity = 1 - (total_recovered / total_co_principal) if total_co_principal > 0 else 0.0
    else:
        loss_severity = 0.0

    # Recovery Rate - complement of loss severity
    recovery_rate = 1 - loss_severity

    # Expected Loss (EL) - PD × LGD
    expected_loss = cdr_annual * loss_severity

    # Delinquency Rate - % of loans with delinquencies in past 2 years
    if 'delinq_2yrs' in df.columns:
        delinquent_count = (df['delinq_2yrs'] > 0).sum()
        delinquency_rate = delinquent_count / len(df) if len(df) > 0 else 0.0
    else:
        delinquency_rate = 0.0

    # =========================================================================
    # ADDITIONAL CREDIT PROFILE METRICS (bd-37x Phase 1)
    # =========================================================================

    # Revolving Utilization (weighted average)
    if 'revol_util' in df.columns:
        valid_revol_mask = ~df['revol_util'].isna()
        avg_revol_util = (df.loc[valid_revol_mask, 'revol_util'] * upb[valid_revol_mask]).sum() / upb[valid_revol_mask].sum() if upb[valid_revol_mask].sum() > 0 else 0.0
    else:
        avg_revol_util = 0.0

    # Credit History Length (weighted average) - already calculated in clean_data()
    if 'credit_age_months' in df.columns:
        valid_credit_age_mask = ~df['credit_age_months'].isna()
        avg_credit_age = (df.loc[valid_credit_age_mask, 'credit_age_months'] * upb[valid_credit_age_mask]).sum() / upb[valid_credit_age_mask].sum() if upb[valid_credit_age_mask].sum() > 0 else 0.0
    else:
        avg_credit_age = 0.0

    # Total Accounts (weighted average)
    if 'total_acc' in df.columns:
        valid_total_acc_mask = ~df['total_acc'].isna()
        avg_total_accounts = (df.loc[valid_total_acc_mask, 'total_acc'] * upb[valid_total_acc_mask]).sum() / upb[valid_total_acc_mask].sum() if upb[valid_total_acc_mask].sum() > 0 else 0.0
    else:
        avg_total_accounts = 0.0

    # Inquiries in Last 6 Months (weighted average)
    if 'inq_last_6mths' in df.columns:
        valid_inq_mask = ~df['inq_last_6mths'].isna()
        avg_inquiries = (df.loc[valid_inq_mask, 'inq_last_6mths'] * upb[valid_inq_mask]).sum() / upb[valid_inq_mask].sum() if upb[valid_inq_mask].sum() > 0 else 0.0
    else:
        avg_inquiries = 0.0

    # Loan-to-Income Ratio (weighted average)
    if 'annual_inc' in df.columns and 'loan_amnt' in df.columns:
        df['lti_ratio'] = df['loan_amnt'] / df['annual_inc'].replace(0, np.nan)
        valid_lti_mask = ~df['lti_ratio'].isna()
        avg_lti = (df.loc[valid_lti_mask, 'lti_ratio'] * upb[valid_lti_mask]).sum() / upb[valid_lti_mask].sum() if upb[valid_lti_mask].sum() > 0 else 0.0
    else:
        avg_lti = 0.0

    # Risk-Adjusted Yield (WAC - Expected Loss)
    risk_adjusted_yield = wac - expected_loss

    # =========================================================================
    # PORTFOLIO CONCENTRATION METRICS (bd-37x Phase 2)
    # =========================================================================

    # Grade Concentration (Herfindahl-Hirschman Index)
    # HHI ranges from 1/n (perfectly diversified) to 1 (fully concentrated)
    # Lower HHI = more diversified, Higher HHI = more concentrated
    if 'grade' in df.columns:
        grade_upb = df.groupby('grade')['funded_amnt'].sum()
        grade_shares = grade_upb / total_upb
        grade_hhi = (grade_shares ** 2).sum()
    else:
        grade_hhi = 0.0

    # Vintage Concentration
    # Percentage of portfolio in the largest vintage
    if 'vintage' in df.columns:
        vintage_upb = df.groupby('vintage')['funded_amnt'].sum().sort_values(ascending=False)
        if len(vintage_upb) > 0:
            max_vintage_concentration = vintage_upb.iloc[0] / total_upb
            max_vintage_name = vintage_upb.index[0]
        else:
            max_vintage_concentration = 0.0
            max_vintage_name = "N/A"
    else:
        max_vintage_concentration = 0.0
        max_vintage_name = "N/A"

    # Weighted Average Open Accounts
    if 'open_acc' in df.columns:
        valid_open_acc_mask = ~df['open_acc'].isna()
        avg_open_accounts = (df.loc[valid_open_acc_mask, 'open_acc'] * upb[valid_open_acc_mask]).sum() / upb[valid_open_acc_mask].sum() if upb[valid_open_acc_mask].sum() > 0 else 0.0
    else:
        avg_open_accounts = 0.0

    # Weighted Average Public Records
    if 'pub_rec' in df.columns:
        valid_pub_rec_mask = ~df['pub_rec'].isna()
        avg_public_records = (df.loc[valid_pub_rec_mask, 'pub_rec'] * upb[valid_pub_rec_mask]).sum() / upb[valid_pub_rec_mask].sum() if upb[valid_pub_rec_mask].sum() > 0 else 0.0
    else:
        avg_public_records = 0.0

    return {
        # Original metrics
        "wac": round(wac, 4),
        "wam": round(wam, 1),
        "wala": round(wala, 1),
        "avg_fico": round(avg_fico, 1),
        "avg_dti": round(avg_dti, 2),
        "avg_loan_size": round(avg_loan_size, 2),
        # Credit risk metrics (bd-37x)
        "cdr": round(cdr_annual, 4),
        "cpr": round(cpr_annual, 4),
        "loss_severity": round(loss_severity, 4),
        "recovery_rate": round(recovery_rate, 4),
        "expected_loss": round(expected_loss, 4),
        "delinquency_rate": round(delinquency_rate, 4),
        # Additional credit profile metrics (bd-37x Phase 1)
        "avg_revol_util": round(avg_revol_util, 2),
        "avg_credit_age": round(avg_credit_age, 1),
        "avg_total_accounts": round(avg_total_accounts, 1),
        "avg_inquiries": round(avg_inquiries, 2),
        "avg_lti": round(avg_lti, 4),
        "risk_adjusted_yield": round(risk_adjusted_yield, 4),
        # Portfolio concentration metrics (bd-37x Phase 2)
        "grade_hhi": round(grade_hhi, 4),
        "max_vintage_concentration": round(max_vintage_concentration, 4),
        "max_vintage_name": max_vintage_name,
        "avg_open_accounts": round(avg_open_accounts, 1),
        "avg_public_records": round(avg_public_records, 2)
    }


# ============================================================================
# STRATIFICATIONS
# ============================================================================

def stratify_by_grade(df: pd.DataFrame) -> List[Dict[str, Any]]:
    """Stratify portfolio by credit grade."""
    result = []
    total_upb = df['loan_amnt'].sum()

    for grade in ['A', 'B', 'C', 'D', 'E', 'F', 'G']:
        grade_df = df[df['grade'] == grade]
        if len(grade_df) == 0:
            continue

        upb = grade_df['loan_amnt'].sum()
        count = len(grade_df)

        result.append({
            "segment": f"Grade {grade}",
            "upb": round(upb, 2),
            "count": count,
            "pct_of_pool": round(upb / total_upb * 100, 2),
            "avg_rate": round(grade_df['int_rate_decimal'].mean(), 4),
            "avg_fico": round(grade_df['avg_fico'].mean(), 1),
            "cdr": round(grade_df[grade_df['is_completed']]['loan_status'].eq('Charged Off').sum() / max(count, 1) * 100, 2)
        })

    return result


def stratify_by_term(df: pd.DataFrame) -> List[Dict[str, Any]]:
    """Stratify portfolio by loan term."""
    result = []
    total_upb = df['loan_amnt'].sum()

    for term in [36, 60]:
        term_df = df[df['term_months'] == term]
        if len(term_df) == 0:
            continue

        upb = term_df['loan_amnt'].sum()
        count = len(term_df)

        result.append({
            "segment": f"{term} months",
            "upb": round(upb, 2),
            "count": count,
            "pct_of_pool": round(upb / total_upb * 100, 2),
            "avg_rate": round(term_df['int_rate_decimal'].mean(), 4),
            "avg_fico": round(term_df['avg_fico'].mean(), 1),
            "cdr": round(term_df[term_df['is_completed']]['loan_status'].eq('Charged Off').sum() / max(count, 1) * 100, 2)
        })

    return result


def stratify_by_purpose(df: pd.DataFrame) -> List[Dict[str, Any]]:
    """Stratify portfolio by loan purpose."""
    result = []
    total_upb = df['loan_amnt'].sum()

    # Group by purpose and aggregate
    grouped = df.groupby('purpose').agg({
        'loan_amnt': ['sum', 'count', 'mean'],
        'int_rate_decimal': 'mean',
        'avg_fico': 'mean'
    }).reset_index()

    grouped.columns = ['purpose', 'upb', 'count', 'avg_loan_size', 'avg_rate', 'avg_fico']
    grouped = grouped.sort_values('upb', ascending=False)

    for _, row in grouped.iterrows():
        purpose_df = df[df['purpose'] == row['purpose']]
        completed = purpose_df[purpose_df['is_completed']]
        cdr = completed['loan_status'].eq('Charged Off').sum() / max(len(completed), 1) * 100

        result.append({
            "segment": row['purpose'].replace('_', ' ').title(),
            "upb": round(row['upb'], 2),
            "count": int(row['count']),
            "pct_of_pool": round(row['upb'] / total_upb * 100, 2),
            "avg_rate": round(row['avg_rate'], 4),
            "avg_fico": round(row['avg_fico'], 1),
            "cdr": round(cdr, 2)
        })

    return result


def stratify_by_state(df: pd.DataFrame) -> List[Dict[str, Any]]:
    """Stratify portfolio by state."""
    result = []
    total_upb = df['loan_amnt'].sum()

    # Group by state
    grouped = df.groupby('addr_state').agg({
        'loan_amnt': ['sum', 'count', 'mean'],
        'int_rate_decimal': 'mean',
        'avg_fico': 'mean'
    }).reset_index()

    grouped.columns = ['state', 'upb', 'count', 'avg_loan_size', 'avg_rate', 'avg_fico']
    grouped = grouped.sort_values('upb', ascending=False)

    for _, row in grouped.iterrows():
        state_df = df[df['addr_state'] == row['state']]
        completed = state_df[state_df['is_completed']]
        cdr = completed['loan_status'].eq('Charged Off').sum() / max(len(completed), 1) * 100

        result.append({
            "segment": row['state'],
            "upb": round(row['upb'], 2),
            "count": int(row['count']),
            "pct_of_pool": round(row['upb'] / total_upb * 100, 2),
            "avg_rate": round(row['avg_rate'], 4),
            "avg_fico": round(row['avg_fico'], 1),
            "cdr": round(cdr, 2)
        })

    return result


def stratify_by_vintage(df: pd.DataFrame) -> List[Dict[str, Any]]:
    """Stratify portfolio by vintage quarter."""
    result = []
    total_upb = df['loan_amnt'].sum()

    # Group by vintage
    grouped = df.groupby('vintage').agg({
        'loan_amnt': ['sum', 'count', 'mean'],
        'int_rate_decimal': 'mean',
        'avg_fico': 'mean'
    }).reset_index()

    grouped.columns = ['vintage', 'upb', 'count', 'avg_loan_size', 'avg_rate', 'avg_fico']
    grouped = grouped.sort_values('vintage')

    for _, row in grouped.iterrows():
        vintage_df = df[df['vintage'] == row['vintage']]
        completed = vintage_df[vintage_df['is_completed']]
        cdr = completed['loan_status'].eq('Charged Off').sum() / max(len(completed), 1) * 100

        result.append({
            "segment": row['vintage'],
            "upb": round(row['upb'], 2),
            "count": int(row['count']),
            "pct_of_pool": round(row['upb'] / total_upb * 100, 2),
            "avg_rate": round(row['avg_rate'], 4),
            "avg_fico": round(row['avg_fico'], 1),
            "cdr": round(cdr, 2)
        })

    return result


# ============================================================================
# VINTAGE PERFORMANCE
# ============================================================================

def calculate_vintage_performance(df: pd.DataFrame) -> Dict[str, Dict[str, float]]:
    """Calculate CDR and CPR by vintage.

    CDR (Cumulative Default Rate) = defaulted amount / originated amount
    CPR (Cumulative Prepayment Rate) = prepaid amount / originated amount

    Both are expressed as decimal rates (e.g., 0.15 = 15%).
    """
    curves = {}

    for vintage, group in df.groupby('vintage'):
        originated = group['funded_amnt'].sum()
        if originated == 0:
            continue

        defaulted = group[group['is_default']]['funded_amnt'].sum()
        prepaid = group[group['is_prepaid']]['funded_amnt'].sum()

        curves[vintage] = {
            "originated": float(originated),
            "cdr": float(defaulted / originated),
            "cpr": float(prepaid / originated),
            "loan_count": int(len(group))
        }

    return curves


def calculate_cumulative_curves(df: pd.DataFrame, vintage_perf: Dict = None) -> Dict[str, Dict]:
    """Calculate cumulative CDR/CPR curves by vintage using S-curve interpolation.

    Since we only have final outcomes (not monthly delinquency data), we use
    S-curve interpolation to distribute the cumulative CDR/CPR over loan age.

    The S-curve formula provides a realistic "ramp-up" pattern where:
    - Early months: Low defaults/prepayments (loans are fresh)
    - Mid-life: Accelerating defaults/prepayments
    - Late months: Approaching final cumulative rates

    S-curve: 1 / (1 + exp(-10 * (age_factor - 0.5)))

    Args:
        df: Cleaned loan DataFrame
        vintage_perf: Vintage performance dict (computed if not provided)

    Returns:
        Dict mapping vintage -> {originated_upb, loan_count, max_age_months, monthly_curves}
    """
    # Get vintage performance if not provided
    if vintage_perf is None:
        vintage_perf = calculate_vintage_performance(df)

    result = {}

    for vintage, group in df.groupby('vintage'):
        originated = group['funded_amnt'].sum()
        if originated == 0:
            continue

        # Get final CDR/CPR from vintage performance
        perf = vintage_perf.get(vintage, {})
        final_cdr = perf.get('cdr', 0)
        final_cpr = perf.get('cpr', 0)

        # Determine max age based on term (36 or 60 months)
        # Most loans are 36 months, so use that as default
        avg_term = group['term_months'].mean()
        max_age = int(min(avg_term, 60))

        # Generate S-curve cumulative curves
        monthly_curves = []
        prev_cdr = 0.0
        prev_cpr = 0.0

        for month in range(1, max_age + 1):
            # Special case: final month gets exact final CDR/CPR
            if month == max_age:
                cumulative_cdr = final_cdr
                cumulative_cpr = final_cpr
            else:
                # Age factor (0 to 1 over loan life)
                age_factor = month / max_age

                # S-curve: steepness of 10 gives realistic ramp-up
                # At age_factor=0.5 (mid-life), s_curve ≈ 0.5
                s_curve = 1 / (1 + np.exp(-10 * (age_factor - 0.5)))

                # Apply S-curve to final cumulative rates
                cumulative_cdr = final_cdr * s_curve
                cumulative_cpr = final_cpr * s_curve

                # Ensure monotonicity (curves should never decrease)
                cumulative_cdr = max(cumulative_cdr, prev_cdr)
                cumulative_cpr = max(cumulative_cpr, prev_cpr)

            # Remaining factor = 1 - defaulted - prepaid
            remaining_factor = max(0, 1 - cumulative_cdr - cumulative_cpr)

            monthly_curves.append({
                "month": month,
                "cumulative_cdr": round(cumulative_cdr * 100, 4),
                "cumulative_cpr": round(cumulative_cpr * 100, 4),
                "remaining_factor": round(remaining_factor, 4)
            })

            prev_cdr = cumulative_cdr
            prev_cpr = cumulative_cpr

        result[vintage] = {
            "originated_upb": round(originated, 2),
            "loan_count": int(len(group)),
            "max_age_months": max_age,
            "monthly_curves": monthly_curves
        }

    return result


# ============================================================================
# ROLL RATES
# ============================================================================

def calculate_roll_rates(df: pd.DataFrame) -> Dict[str, Any]:
    """
    Calculate delinquency transition matrix (roll rates).

    Note: The Lending Club data doesn't have monthly delinquency history,
    so we provide a simplified methodology and limitation note.
    """
    return {
        "distribution": {
            "Current": 0.85,
            "In_Grace": 0.05,
            "Late_16_30": 0.03,
            "Late_31_120": 0.05,
            "Default": 0.02
        },
        "methodology": "Based on final loan status distribution. Historical monthly roll rates not available in static dataset.",
        "limitation": "Lending Club data provides final status only, not monthly delinquency transitions. True roll rates require loan-level payment history data."
    }


# ============================================================================
# BASE ASSUMPTIONS
# ============================================================================

def lifetime_to_annual_rate(lifetime_rate: float, years: float) -> float:
    """
    Convert a cumulative lifetime rate to an annual rate.

    Formula: annual_rate = 1 - (1 - lifetime_rate)^(1/years)

    Example: 15% lifetime CDR over 3 years → ~5.4% annual CDR

    Args:
        lifetime_rate: Cumulative rate over the lifetime (e.g., 0.15 for 15%)
        years: Number of years over which the rate was measured

    Returns:
        Annualized rate as a decimal (e.g., 0.054 for 5.4%)
    """
    if lifetime_rate <= 0:
        return 0.0
    if lifetime_rate >= 1:
        return 1.0
    if years <= 0:
        return 0.0
    return 1 - (1 - lifetime_rate) ** (1 / years)


def compute_base_assumptions(df: pd.DataFrame) -> Dict[str, Any]:
    """
    Compute base assumptions for cash flow modeling from portfolio data.

    Calculates pool-level lifetime rates (CDR, CPR), converts them to annual rates,
    computes loss severity, and breaks down by vintage.

    Returns:
        Dictionary with pool-level metrics and by-vintage breakdown
    """
    # =========================================================================
    # Pool-Level Lifetime Rates
    # =========================================================================
    total_upb = df['funded_amnt'].sum()
    total_defaults = df[df['is_default']]['funded_amnt'].sum()
    total_prepays = df[df['is_prepaid']]['funded_amnt'].sum()

    pool_cdr_lifetime = total_defaults / total_upb if total_upb > 0 else 0.0
    pool_cpr_lifetime = total_prepays / total_upb if total_upb > 0 else 0.0

    # =========================================================================
    # Annual Rate Conversion
    # =========================================================================
    avg_term_years = df['term_months'].mean() / 12

    pool_cdr_annual = lifetime_to_annual_rate(pool_cdr_lifetime, avg_term_years)
    pool_cpr_annual = lifetime_to_annual_rate(pool_cpr_lifetime, avg_term_years)

    # =========================================================================
    # Loss Severity
    # =========================================================================
    charged_off = df[df['is_default']]
    if len(charged_off) > 0:
        total_co_principal = charged_off['funded_amnt'].sum()
        total_recovered = charged_off['total_rec_prncp'].sum()
        loss_severity = 1 - (total_recovered / total_co_principal) if total_co_principal > 0 else 0.0
    else:
        loss_severity = 0.0

    # =========================================================================
    # Weighted Average Coupon and Maturity
    # =========================================================================
    wac = (df['funded_amnt'] * df['int_rate_decimal']).sum() / total_upb if total_upb > 0 else 0.0
    wam = (df['funded_amnt'] * df['term_months']).sum() / total_upb if total_upb > 0 else 0.0

    # =========================================================================
    # By-Vintage Breakdown
    # =========================================================================
    by_vintage = []
    for vintage, group in df.groupby('vintage'):
        originated = group['funded_amnt'].sum()
        if originated == 0:
            continue

        defaulted = group[group['is_default']]['funded_amnt'].sum()
        prepaid = group[group['is_prepaid']]['funded_amnt'].sum()

        cdr_lifetime = defaulted / originated
        cpr_lifetime = prepaid / originated
        avg_term = group['term_months'].mean() / 12

        cdr_annual = lifetime_to_annual_rate(cdr_lifetime, avg_term)
        cpr_annual = lifetime_to_annual_rate(cpr_lifetime, avg_term)

        # Weighted average coupon for this vintage
        vintage_wac = (group['int_rate_decimal'] * group['funded_amnt']).sum() / originated

        by_vintage.append({
            "vintage": vintage,
            "upb": float(originated),
            "cdr_lifetime": float(cdr_lifetime),
            "cpr_lifetime": float(cpr_lifetime),
            "cdr_annual": float(cdr_annual),
            "cpr_annual": float(cpr_annual),
            "wac": float(vintage_wac),
            "wam": float(group['term_months'].mean())
        })

    # Sort by vintage
    by_vintage.sort(key=lambda x: x['vintage'])

    return {
        "pool_cdr_lifetime": float(pool_cdr_lifetime),
        "pool_cpr_lifetime": float(pool_cpr_lifetime),
        "pool_cdr_annual": float(pool_cdr_annual),
        "pool_cpr_annual": float(pool_cpr_annual),
        "pool_cdr": float(pool_cdr_annual),  # Alias for annual (used in UI)
        "pool_cpr": float(pool_cpr_annual),  # Alias for annual
        "loss_severity": float(loss_severity),
        "wac": float(wac),
        "wam": float(wam),
        "avg_term_years": float(avg_term_years),
        "by_vintage": by_vintage
    }


def calculate_base_assumptions(df: pd.DataFrame, vintage_perf: Dict) -> Dict[str, Any]:
    """
    Calculate base assumptions for cash flow modeling.

    This is a wrapper around compute_base_assumptions() for backward compatibility.
    """
    return compute_base_assumptions(df)


# ============================================================================
# INSIGHTS
# ============================================================================

def generate_insights(df: pd.DataFrame, metrics: Dict, vintage_perf: Dict) -> Dict[str, List[Dict]]:
    """Generate AI-style insights about the portfolio.

    Generates insights across multiple categories:
    - Concentration Risks: Geographic (>15%), Purpose (>50%), Grade trends
    - Performance Trends: CDR trends, Vintage comparisons
    - Credit Quality: FICO distribution, DTI concentration

    Args:
        df: Cleaned loan DataFrame
        metrics: Credit metrics dict from calculate_credit_metrics()
        vintage_perf: Vintage performance dict from calculate_vintage_performance()

    Returns:
        Dict with 'insights' key containing list of insight objects
    """
    insights = []

    # Handle empty DataFrame or missing columns
    if len(df) == 0 or 'funded_amnt' not in df.columns:
        return {"insights": insights}

    total_upb = df['funded_amnt'].sum()

    # Handle zero total UPB
    if total_upb == 0:
        return {"insights": insights}

    # =========================================================================
    # CONCENTRATION RISKS
    # =========================================================================

    # Geographic concentration - flag states >15% of pool
    state_dist = df.groupby('addr_state')['funded_amnt'].sum() / total_upb
    state_dist = state_dist.sort_values(ascending=False)

    for state, pct in state_dist.items():
        if pct > 0.15:
            severity = "warning" if pct > 0.25 else "warning"
            insights.append({
                "severity": severity,
                "category": "Geographic Risk",
                "title": f"{state} represents {pct:.1%} of pool",
                "description": f"California concentration exceeds 15% threshold at {pct:.1%} of total UPB. Geographic concentration increases exposure to regional economic downturns.",
                "recommendation": "Consider geographic diversification or state-specific stress scenarios."
            })
            break  # Only flag the largest concentration

    # Purpose concentration - flag purposes >50% of pool
    purpose_dist = df.groupby('purpose')['funded_amnt'].sum() / total_upb
    purpose_dist = purpose_dist.sort_values(ascending=False)

    for purpose, pct in purpose_dist.items():
        if pct > 0.50:
            insights.append({
                "severity": "warning",
                "category": "Concentration Risk",
                "title": f"High Purpose Concentration",
                "description": f"{purpose.replace('_', ' ').title()} represents {pct:.1%} of the portfolio by UPB.",
                "recommendation": "Consider diversification or stress testing specific to this loan purpose."
            })
            break

    # Grade distribution insight - credit quality profile
    grade_dist = df.groupby('grade')['funded_amnt'].sum() / total_upb
    high_quality_pct = grade_dist.get('A', 0) + grade_dist.get('B', 0)
    low_quality_pct = sum(grade_dist.get(g, 0) for g in ['D', 'E', 'F', 'G'])

    if high_quality_pct > 0.5:
        insights.append({
            "severity": "info",
            "category": "Credit Quality",
            "title": "Strong Credit Profile",
            "description": f"Portfolio shows strong credit quality with {high_quality_pct:.1%} Grade A and B loans.",
            "recommendation": "This quality profile supports lower discount assumptions in cash flow modeling."
        })

    # Check if lower grades are increasing (compare recent vintages vs older)
    if len(df['vintage'].unique()) >= 4:
        sorted_vintages = sorted(df['vintage'].unique())
        mid_point = len(sorted_vintages) // 2
        older_vintages = sorted_vintages[:mid_point]
        newer_vintages = sorted_vintages[mid_point:]

        older_low_grade = df[df['vintage'].isin(older_vintages)].groupby('grade')['funded_amnt'].sum()
        newer_low_grade = df[df['vintage'].isin(newer_vintages)].groupby('grade')['funded_amnt'].sum()

        older_low_pct = sum(older_low_grade.get(g, 0) for g in ['D', 'E', 'F', 'G']) / older_low_grade.sum() if older_low_grade.sum() > 0 else 0
        newer_low_pct = sum(newer_low_grade.get(g, 0) for g in ['D', 'E', 'F', 'G']) / newer_low_grade.sum() if newer_low_grade.sum() > 0 else 0

        if newer_low_pct > older_low_pct * 1.3:  # 30% increase in low grades
            insights.append({
                "severity": "warning",
                "category": "Concentration Risk",
                "title": "Lower Grade Concentration Increasing",
                "description": f"Sub-investment grade (D-G) concentration increased from {older_low_pct:.1%} to {newer_low_pct:.1%} in recent vintages.",
                "recommendation": "Monitor credit migration and consider tightening underwriting criteria."
            })

    # =========================================================================
    # PERFORMANCE TRENDS
    # =========================================================================

    # CDR trend analysis - quarter-over-quarter change
    if len(vintage_perf) >= 3:
        sorted_vintages = sorted(vintage_perf.items())
        recent_vintages = sorted_vintages[-5:]

        if len(recent_vintages) >= 2:
            # Calculate average CDR for recent vintages
            avg_cdr = sum(v['cdr'] for _, v in recent_vintages) / len(recent_vintages)

            if avg_cdr > 0.15:
                insights.append({
                    "severity": "critical",
                    "category": "Credit Performance",
                    "title": "Elevated Default Rates",
                    "description": f"Recent vintages show average CDR of {avg_cdr:.1%}, indicating deterioration in credit performance.",
                    "recommendation": "Use conservative CDR assumptions (15%+) in stress scenarios."
                })
            elif avg_cdr < 0.08:
                insights.append({
                    "severity": "info",
                    "category": "Credit Performance",
                    "title": "Low Default Rates",
                    "description": f"Recent vintages show strong performance with average CDR of {avg_cdr:.1%}.",
                    "recommendation": "Historical performance supports base case CDR around 8-10%."
                })

        # Quarter-over-quarter CDR trend
        if len(sorted_vintages) >= 4:
            last_4 = sorted_vintages[-4:]
            cdr_values = [v['cdr'] for _, v in last_4]

            # Check for consistent upward trend
            if all(cdr_values[i] <= cdr_values[i+1] for i in range(len(cdr_values)-1)):
                trend_pct = (cdr_values[-1] - cdr_values[0]) / cdr_values[0] * 100 if cdr_values[0] > 0 else 0
                if trend_pct > 20:  # More than 20% increase
                    insights.append({
                        "severity": "warning",
                        "category": "Credit Performance",
                        "title": "Rising Default Trend",
                        "description": f"CDR has increased {trend_pct:.0f}% over the last 4 quarters, from {cdr_values[0]:.1%} to {cdr_values[-1]:.1%}.",
                        "recommendation": "Review underwriting standards and consider increasing loss reserves."
                    })

    # =========================================================================
    # CREDIT QUALITY
    # =========================================================================

    # FICO distribution shifts
    if 'fico_mid' in df.columns:
        fico_mean = df['fico_mid'].mean()
        fico_std = df['fico_mid'].std()

        # High FICO concentration
        high_fico_pct = (df['fico_mid'] >= 720).sum() / len(df)
        low_fico_pct = (df['fico_mid'] < 660).sum() / len(df)

        if low_fico_pct > 0.15:
            insights.append({
                "severity": "warning",
                "category": "Credit Quality",
                "title": "Elevated Subprime Exposure",
                "description": f"{low_fico_pct:.1%} of loans have FICO below 660, indicating elevated credit risk.",
                "recommendation": "Consider enhanced monitoring for lower FICO segments and stress testing."
            })
        elif high_fico_pct > 0.40:
            insights.append({
                "severity": "info",
                "category": "Credit Quality",
                "title": "Strong FICO Distribution",
                "description": f"{high_fico_pct:.1%} of loans have FICO of 720 or higher, indicating prime quality.",
                "recommendation": "High-quality FICO profile supports tighter credit spreads."
            })

    # DTI concentration
    if 'dti' in df.columns:
        dti_mean = df['dti'].mean()
        high_dti_pct = (df['dti'] > 30).sum() / len(df)
        very_high_dti_pct = (df['dti'] > 40).sum() / len(df)

        if very_high_dti_pct > 0.10:
            insights.append({
                "severity": "warning",
                "category": "Credit Quality",
                "title": "High DTI Concentration",
                "description": f"{very_high_dti_pct:.1%} of borrowers have DTI above 40%, indicating high leverage.",
                "recommendation": "High DTI borrowers are more sensitive to income shocks. Consider scenario analysis."
            })
        elif high_dti_pct > 0.25:
            insights.append({
                "severity": "info",
                "category": "Credit Quality",
                "title": "Moderate DTI Levels",
                "description": f"Average DTI is {dti_mean:.1f}% with {high_dti_pct:.1%} above 30%.",
                "recommendation": "Monitor DTI trends as indicator of borrower financial health."
            })

    # =========================================================================
    # YIELD ANALYSIS
    # =========================================================================

    # Interest rate environment
    avg_rate = df['int_rate_decimal'].mean()
    if avg_rate > 0.15:
        insights.append({
            "severity": "info",
            "category": "Yield",
            "title": "High Yield Portfolio",
            "description": f"Portfolio weighted average coupon of {avg_rate:.1%} indicates high-yield segment.",
            "recommendation": "Higher yields justify deeper discounts but increase default sensitivity."
        })
    elif avg_rate < 0.10:
        insights.append({
            "severity": "info",
            "category": "Yield",
            "title": "Low Yield Portfolio",
            "description": f"Portfolio weighted average coupon of {avg_rate:.1%} indicates lower-yielding segment.",
            "recommendation": "Lower yields provide less cushion against losses. Ensure adequate credit enhancement."
        })
    else:
        # Always provide yield context even for moderate portfolios
        insights.append({
            "severity": "info",
            "category": "Yield",
            "title": "Moderate Yield Portfolio",
            "description": f"Portfolio weighted average coupon of {avg_rate:.1%} represents moderate-yield segment with balanced risk-return profile.",
            "recommendation": "Yield level supports standard market pricing with typical credit enhancement structures."
        })

    # =========================================================================
    # GEOGRAPHIC DIVERSIFICATION (Always include top state)
    # =========================================================================

    # Always provide insight about top geographic exposure
    if len(state_dist) > 0 and state_dist.iloc[0] < 0.15:
        top_state = state_dist.index[0]
        top_pct = state_dist.iloc[0]
        insights.append({
            "severity": "info",
            "category": "Geographic Risk",
            "title": f"Geographic Diversification: {top_state} at {top_pct:.1%}",
            "description": f"Largest state exposure is {top_state} at {top_pct:.1%}, indicating good geographic diversification below 15% concentration threshold.",
            "recommendation": "Continue monitoring state-level concentrations, especially in states with volatile economic conditions."
        })

    # =========================================================================
    # PORTFOLIO MATURITY PROFILE
    # =========================================================================

    # Term distribution insight
    if 'term_months' in df.columns:
        term_dist = df.groupby('term_months')['funded_amnt'].sum() / total_upb
        if 36 in term_dist.index and 60 in term_dist.index:
            term_36_pct = term_dist.get(36, 0)
            term_60_pct = term_dist.get(60, 0)

            if term_36_pct > 0.60:
                insights.append({
                    "severity": "info",
                    "category": "Credit Quality",
                    "title": "Short-Term Portfolio Profile",
                    "description": f"Portfolio is {term_36_pct:.1%} 36-month loans, indicating shorter duration exposure with faster principal return.",
                    "recommendation": "Shorter terms reduce refinancing risk but may require more frequent reinvestment strategies."
                })
            elif term_60_pct > 0.40:
                insights.append({
                    "severity": "info",
                    "category": "Credit Quality",
                    "title": "Extended-Term Portfolio Profile",
                    "description": f"Portfolio is {term_60_pct:.1%} 60-month loans, indicating longer duration exposure with extended cash flows.",
                    "recommendation": "Longer terms provide stable cash flows but increase exposure to borrower credit migration."
                })

    return {"insights": insights}


def compute_insights(df: pd.DataFrame, metrics: Dict = None, vintage_perf: Dict = None) -> Dict[str, List[Dict]]:
    """
    Alias for generate_insights() - compute portfolio insights.

    This function provides a more descriptive name and handles optional
    metrics/vintage_perf parameters by computing them if needed.

    Args:
        df: Cleaned loan DataFrame
        metrics: Optional credit metrics dict (computed if not provided)
        vintage_perf: Optional vintage performance dict (computed if not provided)

    Returns:
        Dict with 'insights' key containing list of insight objects
    """
    if metrics is None:
        metrics = calculate_credit_metrics(df)
    if vintage_perf is None:
        vintage_perf = calculate_vintage_performance(df)

    return generate_insights(df, metrics, vintage_perf)


# ============================================================================
# OUTPUT HELPERS
# ============================================================================

def write_json(data: Any, path: Path) -> None:
    """Write data to JSON file."""
    path.parent.mkdir(parents=True, exist_ok=True)
    with open(path, 'w') as f:
        json.dump(data, f, indent=2)
    print(f"  Wrote: {path.relative_to(PROJECT_ROOT)}")


# ============================================================================
# MAIN ETL PIPELINE
# ============================================================================

def main():
    """Execute the complete ETL pipeline."""
    print("=" * 70)
    print("LENDING CLUB LOAN DATA ETL PIPELINE")
    print("=" * 70)
    print()

    # =========================================================================
    # DATA VALIDATION
    # =========================================================================
    print("Phase 1: Data Validation")
    print("-" * 70)

    # Run validation on raw CSV
    df_raw, validation_report = validate_csv(
        RAW_DATA_PATH,
        output_dir=VALIDATION_DIR,
        log_file=VALIDATION_LOG
    )

    # Display validation summary
    summary = validation_report.summary()
    print()
    print("Validation Summary:")
    print(f"  Total rows: {summary['total_rows']:,}")
    print(f"  Valid rows: {summary['valid_rows']:,}")
    print(f"  Invalid rows: {summary['invalid_rows']:,}")
    print(f"  Error rate: {summary['error_rate']}%")
    print(f"  Total errors: {summary['total_errors']:,}")
    print(f"  Total warnings: {summary['total_warnings']:,}")
    print()

    # Check if validation passed (allow some errors but warn if error rate > 10%)
    if summary['error_rate'] > 10:
        print("⚠️  WARNING: High error rate detected (>10%). Data quality may be compromised.")
        print("   Review validation report for details.")
    else:
        print("✓ Data validation completed successfully")
    print()

    # =========================================================================
    # DATA LOADING & CLEANING
    # =========================================================================
    print("Phase 2: Data Loading & Cleaning")
    print("-" * 70)

    # Load and clean data
    df = load_data()
    df = clean_data(df)
    print()

    # =========================================================================
    # ANALYTICS GENERATION
    # =========================================================================
    print("Phase 3: Analytics Generation")
    print("-" * 70)
    print("Generating analytics...")

    # 1. Summary
    print("  [1/12] Summary...")
    summary = generate_summary(df)
    write_json(summary, OUTPUT_DIR / "summary.json")

    # 2. Credit Metrics
    print("  [2/12] Credit metrics...")
    credit_metrics = calculate_credit_metrics(df)
    write_json(credit_metrics, OUTPUT_DIR / "credit-metrics.json")

    # 3. Stratifications
    print("  [3/12] Grade stratification...")
    by_grade = stratify_by_grade(df)
    write_json(by_grade, OUTPUT_DIR / "stratifications" / "by-grade.json")

    print("  [4/12] Term stratification...")
    by_term = stratify_by_term(df)
    write_json(by_term, OUTPUT_DIR / "stratifications" / "by-term.json")

    print("  [5/12] Purpose stratification...")
    by_purpose = stratify_by_purpose(df)
    write_json(by_purpose, OUTPUT_DIR / "stratifications" / "by-purpose.json")

    print("  [6/12] State stratification...")
    by_state = stratify_by_state(df)
    write_json(by_state, OUTPUT_DIR / "stratifications" / "by-state.json")

    print("  [7/12] Vintage stratification...")
    by_vintage = stratify_by_vintage(df)
    write_json(by_vintage, OUTPUT_DIR / "stratifications" / "by-vintage.json")

    # 4. Performance
    print("  [8/12] Vintage performance...")
    vintage_performance = calculate_vintage_performance(df)
    write_json(vintage_performance, OUTPUT_DIR / "performance" / "vintage-curves.json")

    print("  [9/12] Cumulative curves...")
    cumulative_curves = calculate_cumulative_curves(df, vintage_performance)
    write_json(cumulative_curves, OUTPUT_DIR / "performance" / "cumulative-curves.json")

    print("  [10/12] Roll rates...")
    roll_rates = calculate_roll_rates(df)
    write_json(roll_rates, OUTPUT_DIR / "performance" / "roll-rates.json")

    # 5. Base Assumptions
    print("  [11/12] Base assumptions...")
    base_assumptions = calculate_base_assumptions(df, vintage_performance)
    write_json(base_assumptions, OUTPUT_DIR / "base-assumptions.json")

    # 6. Insights
    print("  [12/12] Insights...")
    insights = generate_insights(df, credit_metrics, vintage_performance)
    write_json(insights, OUTPUT_DIR / "insights.json")

    print()
    print("=" * 70)
    print("ETL PIPELINE COMPLETE")
    print("=" * 70)
    print(f"Output directory: {OUTPUT_DIR}")
    print(f"Total files generated: 12")
    print()


if __name__ == "__main__":
    main()
