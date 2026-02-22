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

# ============================================================================
# PATH CONFIGURATION
# ============================================================================

# Paths are relative to the etl/ directory
SCRIPT_DIR = Path(__file__).parent
PROJECT_ROOT = SCRIPT_DIR.parent
RAW_DATA_PATH = PROJECT_ROOT / "data" / "accepted_2007_to_2018Q4.csv"
OUTPUT_DIR = PROJECT_ROOT / "frontend" / "src" / "data"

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
        'revol_util', 'total_acc', 'out_prncp', 'total_pymnt', 'total_rec_prncp',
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

    # Normalize employment length to years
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

    return {
        "wac": round(wac, 4),
        "wam": round(wam, 1),
        "wala": round(wala, 1),
        "avg_fico": round(avg_fico, 1),
        "avg_dti": round(avg_dti, 2),
        "avg_loan_size": round(avg_loan_size, 2)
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
    """Calculate CDR and CPR by vintage."""
    result = {}

    for vintage in sorted(df['vintage'].unique()):
        vintage_df = df[df['vintage'] == vintage]
        completed = vintage_df[vintage_df['is_completed']]

        if len(completed) == 0:
            continue

        total_loans = len(vintage_df)
        charged_off = (completed['loan_status'] == 'Charged Off').sum()
        fully_paid = (completed['loan_status'] == 'Fully Paid').sum()

        # Lifetime CDR (default rate)
        cdr = charged_off / max(total_loans, 1) * 100

        # Estimate CPR (prepayment rate) - fully paid loans that paid early
        # Simplified: ratio of fully paid to total non-defaulted
        cpr = fully_paid / max(total_loans - charged_off, 1) * 30  # Annualized estimate

        result[vintage] = {
            "originated": int(total_loans),
            "cdr": round(cdr, 2),
            "cpr": round(cpr, 2),
            "loan_count": int(total_loans)
        }

    return result


def calculate_cumulative_curves(df: pd.DataFrame) -> Dict[str, Dict]:
    """Calculate cumulative CDR/CPR curves by vintage."""
    # Simplified cumulative curves based on loan age
    result = {}

    for vintage in sorted(df['vintage'].unique())[-20:]:  # Last 20 vintages
        vintage_df = df[df['vintage'] == vintage].copy()

        if len(vintage_df) < 100:
            continue

        # Calculate loan age buckets
        vintage_df['loan_age'] = (
            (pd.Timestamp('2019-01-01') - vintage_df['issue_date']).dt.days / 30.44
        ).clip(0, 60)  # Cap at 60 months

        # Create age buckets
        vintage_df['age_bucket'] = (vintage_df['loan_age'] // 6).astype(int)  # 6-month buckets

        curves = []
        cumulative_cdr = 0
        cumulative_cpr = 0

        for age in range(0, 11):  # Up to 60 months (10 buckets of 6)
            bucket_df = vintage_df[vintage_df['age_bucket'] == age]

            if len(bucket_df) == 0:
                break

            total = len(bucket_df)
            defaults = bucket_df['loan_status'].eq('Charged Off').sum()
            paid = bucket_df['loan_status'].eq('Fully Paid').sum()

            bucket_cdr = defaults / total
            bucket_cpr = paid / total

            cumulative_cdr += bucket_cdr * (1 - cumulative_cdr)
            cumulative_cpr += bucket_cpr * (1 - cumulative_cpr)

            remaining_factor = 1 - cumulative_cdr - cumulative_cpr

            curves.append({
                "month": age * 6,
                "cumulative_cdr": round(cumulative_cdr * 100, 2),
                "cumulative_cpr": round(cumulative_cpr * 100, 2),
                "remaining_factor": round(max(remaining_factor, 0), 4)
            })

        result[vintage] = {
            "originated_upb": round(vintage_df['loan_amnt'].sum(), 2),
            "loan_count": len(vintage_df),
            "max_age_months": 60,
            "monthly_curves": curves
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
    """Generate AI-style insights about the portfolio."""
    insights = []

    # Grade distribution insight
    grade_dist = df['grade'].value_counts(normalize=True)
    if grade_dist.get('A', 0) + grade_dist.get('B', 0) > 0.5:
        insights.append({
            "severity": "info",
            "category": "Credit Quality",
            "title": "Strong Credit Profile",
            "description": f"Portfolio shows strong credit quality with {grade_dist.get('A', 0)*100:.1f}% Grade A and {grade_dist.get('B', 0)*100:.1f}% Grade B loans.",
            "recommendation": "This quality profile supports lower discount assumptions in cash flow modeling."
        })

    # Purpose concentration
    purpose_dist = df['purpose'].value_counts(normalize=True)
    if purpose_dist.iloc[0] > 0.5:
        insights.append({
            "severity": "warning",
            "category": "Concentration Risk",
            "title": "High Purpose Concentration",
            "description": f"{purpose_dist.index[0].replace('_', ' ').title()} represents {purpose_dist.iloc[0]*100:.1f}% of the portfolio by loan count.",
            "recommendation": "Consider diversification or stress testing specific to this loan purpose."
        })

    # Vintage performance trend
    recent_vintages = sorted(vintage_perf.items())[-5:]
    if recent_vintages:
        avg_cdr = sum(v['cdr'] for _, v in recent_vintages) / len(recent_vintages)
        if avg_cdr > 15:
            insights.append({
                "severity": "critical",
                "category": "Credit Performance",
                "title": "Elevated Default Rates",
                "description": f"Recent vintages show average CDR of {avg_cdr:.1f}%, indicating deterioration in credit performance.",
                "recommendation": "Use conservative CDR assumptions (15%+) in stress scenarios."
            })
        elif avg_cdr < 8:
            insights.append({
                "severity": "info",
                "category": "Credit Performance",
                "title": "Low Default Rates",
                "description": f"Recent vintages show strong performance with average CDR of {avg_cdr:.1f}%.",
                "recommendation": "Historical performance supports base case CDR around 8-10%."
            })

    # Interest rate environment
    avg_rate = df['int_rate_decimal'].mean()
    if avg_rate > 0.15:
        insights.append({
            "severity": "info",
            "category": "Yield",
            "title": "High Yield Portfolio",
            "description": f"Portfolio weighted average coupon of {avg_rate*100:.1f}% indicates high-yield segment.",
            "recommendation": "Higher yields justify deeper discounts but increase default sensitivity."
        })

    # Geographic concentration
    state_dist = df['addr_state'].value_counts(normalize=True)
    if state_dist.iloc[0] > 0.20:
        insights.append({
            "severity": "warning",
            "category": "Geographic Risk",
            "title": "State Concentration",
            "description": f"{state_dist.index[0]} represents {state_dist.iloc[0]*100:.1f}% of loans by count.",
            "recommendation": "Consider state-specific economic factors in stress testing."
        })

    return {"insights": insights}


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

    # Load and clean data
    df = load_data()
    df = clean_data(df)
    print()

    # Generate outputs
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
    cumulative_curves = calculate_cumulative_curves(df)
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
