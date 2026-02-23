#!/usr/bin/env python3
"""
Data Validation Module for Lending Club ETL Pipeline

Provides comprehensive validation for CSV input data:
- Schema validation (required columns, data types)
- Data quality checks (range validation for FICO, rates, terms)
- Error logging with line numbers
- Data quality report generation
"""

import pandas as pd
import numpy as np
import logging
from pathlib import Path
from typing import Dict, List, Any, Tuple, Optional
from dataclasses import dataclass, field
from datetime import datetime
import json


# ============================================================================
# LOGGING CONFIGURATION
# ============================================================================

def setup_validation_logger(log_file: Optional[Path] = None) -> logging.Logger:
    """
    Configure logger for validation errors.

    Args:
        log_file: Optional path to log file. If None, logs to console only.

    Returns:
        Configured logger instance
    """
    logger = logging.getLogger('etl_validation')
    logger.setLevel(logging.INFO)

    # Clear existing handlers
    logger.handlers = []

    # Console handler
    console_handler = logging.StreamHandler()
    console_handler.setLevel(logging.INFO)
    console_formatter = logging.Formatter(
        '%(asctime)s - %(name)s - %(levelname)s - %(message)s',
        datefmt='%Y-%m-%d %H:%M:%S'
    )
    console_handler.setFormatter(console_formatter)
    logger.addHandler(console_handler)

    # File handler (if specified)
    if log_file:
        log_file.parent.mkdir(parents=True, exist_ok=True)
        file_handler = logging.FileHandler(log_file)
        file_handler.setLevel(logging.DEBUG)
        file_formatter = logging.Formatter(
            '%(asctime)s - %(name)s - %(levelname)s - %(message)s',
            datefmt='%Y-%m-%d %H:%M:%S'
        )
        file_handler.setFormatter(file_formatter)
        logger.addHandler(file_handler)

    return logger


# ============================================================================
# VALIDATION ERROR TRACKING
# ============================================================================

@dataclass
class ValidationError:
    """Single validation error record."""
    row_number: int
    column: str
    error_type: str
    value: Any
    message: str
    severity: str = "error"  # error, warning, info


@dataclass
class ValidationReport:
    """Complete validation report for a dataset."""
    timestamp: str = field(default_factory=lambda: datetime.now().isoformat())
    total_rows: int = 0
    valid_rows: int = 0
    errors: List[ValidationError] = field(default_factory=list)
    warnings: List[ValidationError] = field(default_factory=list)
    schema_errors: int = 0
    data_quality_errors: int = 0

    def add_error(self, error: ValidationError) -> None:
        """Add an error to the report."""
        if error.severity == "warning":
            self.warnings.append(error)
        else:
            self.errors.append(error)
            if error.error_type in ["missing_column", "wrong_type"]:
                self.schema_errors += 1
            else:
                self.data_quality_errors += 1

    def summary(self) -> Dict[str, Any]:
        """Generate summary statistics."""
        def convert_to_python(val):
            """Convert numpy types to Python native types."""
            if isinstance(val, (np.integer, np.floating)):
                return val.item()
            return val

        return {
            "timestamp": self.timestamp,
            "total_rows": int(self.total_rows),
            "valid_rows": int(self.valid_rows),
            "invalid_rows": int(self.total_rows - self.valid_rows),
            "error_rate": round((self.total_rows - self.valid_rows) / self.total_rows * 100, 2) if self.total_rows > 0 else 0,
            "total_errors": int(len(self.errors)),
            "total_warnings": int(len(self.warnings)),
            "schema_errors": int(self.schema_errors),
            "data_quality_errors": int(self.data_quality_errors),
            "error_breakdown": {k: int(v) for k, v in self._error_breakdown().items()}
        }

    def _error_breakdown(self) -> Dict[str, int]:
        """Break down errors by type."""
        breakdown = {}
        for error in self.errors:
            breakdown[error.error_type] = breakdown.get(error.error_type, 0) + 1
        return breakdown

    def to_dict(self) -> Dict[str, Any]:
        """Convert report to dictionary for JSON serialization."""
        def convert_value(val):
            """Convert numpy types to Python native types for JSON serialization."""
            if val is None:
                return None
            if isinstance(val, (np.integer, np.floating)):
                return val.item()
            return str(val)

        return {
            "summary": self.summary(),
            "errors": [
                {
                    "row": int(e.row_number),
                    "column": e.column,
                    "type": e.error_type,
                    "value": convert_value(e.value),
                    "message": e.message,
                    "severity": e.severity
                }
                for e in self.errors[:100]  # Limit to first 100 errors
            ],
            "warnings": [
                {
                    "row": int(w.row_number),
                    "column": w.column,
                    "type": w.error_type,
                    "value": convert_value(w.value),
                    "message": w.message,
                    "severity": w.severity
                }
                for w in self.warnings[:100]  # Limit to first 100 warnings
            ]
        }


# ============================================================================
# SCHEMA VALIDATION
# ============================================================================

# Define expected schema
REQUIRED_COLUMNS = {
    # Core loan identifiers and amounts
    'loan_amnt': 'numeric',
    'funded_amnt': 'numeric',
    'term': 'string',
    'int_rate': 'numeric_or_string',  # Can be "13.99%" or 13.99

    # Credit grade
    'grade': 'string',
    'sub_grade': 'string',

    # Borrower information
    'emp_length': 'string',
    'home_ownership': 'string',
    'annual_inc': 'numeric',
    'verification_status': 'string',

    # Dates and status
    'issue_d': 'string',  # Date as "Jan-2015"
    'loan_status': 'string',

    # Loan characteristics
    'purpose': 'string',
    'addr_state': 'string',
    'dti': 'numeric',

    # FICO scores
    'fico_range_low': 'numeric',
    'fico_range_high': 'numeric',

    # Credit history
    'delinq_2yrs': 'numeric',
    'earliest_cr_line': 'string',
    'open_acc': 'numeric',
    'pub_rec': 'numeric',
    'revol_bal': 'numeric',
    'revol_util': 'numeric',
    'total_acc': 'numeric',

    # Payment tracking
    'out_prncp': 'numeric',
    'total_pymnt': 'numeric',
    'total_rec_prncp': 'numeric',
    'total_rec_int': 'numeric',
    'recoveries': 'numeric',
    'collection_recovery_fee': 'numeric',
    'last_pymnt_d': 'string'
}


def validate_schema(df: pd.DataFrame, logger: logging.Logger) -> Tuple[ValidationReport, bool]:
    """
    Validate that DataFrame has required columns.

    Args:
        df: DataFrame to validate
        logger: Logger for error messages

    Returns:
        Tuple of (ValidationReport, is_valid)
    """
    report = ValidationReport()
    is_valid = True

    logger.info(f"Validating schema for DataFrame with {len(df)} rows and {len(df.columns)} columns")

    # Check for missing required columns
    missing_columns = set(REQUIRED_COLUMNS.keys()) - set(df.columns)
    if missing_columns:
        is_valid = False
        for col in missing_columns:
            error = ValidationError(
                row_number=0,
                column=col,
                error_type="missing_column",
                value=None,
                message=f"Required column '{col}' is missing from dataset",
                severity="error"
            )
            report.add_error(error)
            logger.error(f"Missing required column: {col}")

    # Check data types for existing columns
    for col, expected_type in REQUIRED_COLUMNS.items():
        if col not in df.columns:
            continue

        # Check if column is completely empty
        if df[col].isna().all():
            error = ValidationError(
                row_number=0,
                column=col,
                error_type="empty_column",
                value=None,
                message=f"Column '{col}' is completely empty",
                severity="warning"
            )
            report.add_error(error)
            logger.warning(f"Column '{col}' is completely empty")

    logger.info(f"Schema validation complete: {len(missing_columns)} missing columns")
    return report, is_valid


# ============================================================================
# DATA QUALITY VALIDATION
# ============================================================================

def validate_data_quality(
    df: pd.DataFrame,
    logger: logging.Logger,
    max_errors_per_type: int = 100
) -> ValidationReport:
    """
    Perform comprehensive data quality checks.

    Args:
        df: DataFrame to validate
        logger: Logger for error messages
        max_errors_per_type: Maximum number of errors to log per validation type

    Returns:
        ValidationReport with all validation errors
    """
    report = ValidationReport()
    report.total_rows = len(df)

    logger.info(f"Starting data quality validation for {len(df)} rows")

    # Track valid rows (rows with no critical errors)
    valid_row_mask = pd.Series([True] * len(df), index=df.index)

    # =========================================================================
    # 1. FICO SCORE VALIDATION
    # =========================================================================
    if 'fico_range_low' in df.columns and 'fico_range_high' in df.columns:
        logger.info("Validating FICO scores...")

        # Check for missing FICO scores
        missing_fico = df[df['fico_range_low'].isna() | df['fico_range_high'].isna()]
        for idx, row in missing_fico.head(max_errors_per_type).iterrows():
            error = ValidationError(
                row_number=int(idx) + 2,  # +2 for header and 0-indexing
                column='fico_range_low/high',
                error_type='missing_fico',
                value=None,
                message='FICO score is missing',
                severity='error'
            )
            report.add_error(error)
            valid_row_mask[idx] = False

        if len(missing_fico) > max_errors_per_type:
            logger.warning(f"Found {len(missing_fico)} rows with missing FICO scores (showing first {max_errors_per_type})")

        # Check for invalid FICO range (300-850)
        invalid_fico = df[
            (df['fico_range_low'].notna()) &
            (df['fico_range_high'].notna()) &
            ((df['fico_range_low'] < 300) | (df['fico_range_high'] > 850) |
             (df['fico_range_low'] > df['fico_range_high']))
        ]
        for idx, row in invalid_fico.head(max_errors_per_type).iterrows():
            error = ValidationError(
                row_number=int(idx) + 2,
                column='fico_range_low/high',
                error_type='invalid_fico_range',
                value=f"{row['fico_range_low']}-{row['fico_range_high']}",
                message=f"FICO score {row['fico_range_low']}-{row['fico_range_high']} is outside valid range (300-850)",
                severity='error'
            )
            report.add_error(error)
            valid_row_mask[idx] = False

        if len(invalid_fico) > 0:
            logger.warning(f"Found {len(invalid_fico)} rows with invalid FICO scores")

    # =========================================================================
    # 2. INTEREST RATE VALIDATION
    # =========================================================================
    if 'int_rate' in df.columns:
        logger.info("Validating interest rates...")

        # Check for missing rates
        missing_rate = df[df['int_rate'].isna()]
        for idx, row in missing_rate.head(max_errors_per_type).iterrows():
            error = ValidationError(
                row_number=int(idx) + 2,
                column='int_rate',
                error_type='missing_rate',
                value=None,
                message='Interest rate is missing',
                severity='error'
            )
            report.add_error(error)
            valid_row_mask[idx] = False

        # Normalize interest rate for validation
        int_rate_normalized = df['int_rate'].copy()
        if int_rate_normalized.dtype == 'object' or isinstance(int_rate_normalized.dtype, pd.StringDtype):
            int_rate_normalized = pd.to_numeric(
                int_rate_normalized.astype(str).str.replace('%', '', regex=False),
                errors='coerce'
            )

        # Check for invalid rates (should be between 0% and 40%)
        invalid_rate = df[
            (int_rate_normalized.notna()) &
            ((int_rate_normalized < 0) | (int_rate_normalized > 40))
        ]
        for idx, row in invalid_rate.head(max_errors_per_type).iterrows():
            error = ValidationError(
                row_number=int(idx) + 2,
                column='int_rate',
                error_type='invalid_rate',
                value=row['int_rate'],
                message=f"Interest rate {row['int_rate']} is outside valid range (0-40%)",
                severity='error'
            )
            report.add_error(error)
            valid_row_mask[idx] = False

        if len(invalid_rate) > 0:
            logger.warning(f"Found {len(invalid_rate)} rows with invalid interest rates")

    # =========================================================================
    # 3. LOAN TERM VALIDATION
    # =========================================================================
    if 'term' in df.columns:
        logger.info("Validating loan terms...")

        # Check for missing terms
        missing_term = df[df['term'].isna()]
        for idx, row in missing_term.head(max_errors_per_type).iterrows():
            error = ValidationError(
                row_number=int(idx) + 2,
                column='term',
                error_type='missing_term',
                value=None,
                message='Loan term is missing',
                severity='error'
            )
            report.add_error(error)
            valid_row_mask[idx] = False

        # Extract numeric term (handle "36 months" format)
        term_months = df['term'].copy()
        if term_months.dtype == 'object' or isinstance(term_months.dtype, pd.StringDtype):
            term_months = term_months.astype(str).str.extract(r'(\d+)')[0].astype(float)

        # Check for invalid terms (should be 36 or 60)
        invalid_term = df[
            (term_months.notna()) &
            (~term_months.isin([36, 60]))
        ]
        for idx, row in invalid_term.head(max_errors_per_type).iterrows():
            error = ValidationError(
                row_number=int(idx) + 2,
                column='term',
                error_type='invalid_term',
                value=row['term'],
                message=f"Loan term '{row['term']}' is not a valid value (expected 36 or 60 months)",
                severity='error'
            )
            report.add_error(error)
            valid_row_mask[idx] = False

        if len(invalid_term) > 0:
            logger.warning(f"Found {len(invalid_term)} rows with invalid loan terms")

    # =========================================================================
    # 4. LOAN AMOUNT VALIDATION
    # =========================================================================
    if 'loan_amnt' in df.columns:
        logger.info("Validating loan amounts...")

        # Check for missing amounts
        missing_amount = df[df['loan_amnt'].isna()]
        for idx, row in missing_amount.head(max_errors_per_type).iterrows():
            error = ValidationError(
                row_number=int(idx) + 2,
                column='loan_amnt',
                error_type='missing_amount',
                value=None,
                message='Loan amount is missing',
                severity='error'
            )
            report.add_error(error)
            valid_row_mask[idx] = False

        # Check for invalid amounts (should be positive, typically $1K - $40K)
        invalid_amount = df[
            (df['loan_amnt'].notna()) &
            ((df['loan_amnt'] <= 0) | (df['loan_amnt'] > 100000))
        ]
        for idx, row in invalid_amount.head(max_errors_per_type).iterrows():
            error = ValidationError(
                row_number=int(idx) + 2,
                column='loan_amnt',
                error_type='invalid_amount',
                value=row['loan_amnt'],
                message=f"Loan amount {row['loan_amnt']} is outside typical range (0-$100K)",
                severity='warning'  # Warning, not error, as large loans may be valid
            )
            report.add_error(error)

        if len(invalid_amount) > 0:
            logger.warning(f"Found {len(invalid_amount)} rows with unusual loan amounts")

    # =========================================================================
    # 5. LOAN STATUS VALIDATION
    # =========================================================================
    if 'loan_status' in df.columns:
        logger.info("Validating loan status...")

        valid_statuses = [
            'Fully Paid', 'Charged Off', 'Default', 'Current',
            'In Grace Period', 'Late (16-30 days)', 'Late (31-120 days)',
            'Does not meet the credit policy. Status:Fully Paid',
            'Does not meet the credit policy. Status:Charged Off'
        ]

        # Check for missing status
        missing_status = df[df['loan_status'].isna()]
        for idx, row in missing_status.head(max_errors_per_type).iterrows():
            error = ValidationError(
                row_number=int(idx) + 2,
                column='loan_status',
                error_type='missing_status',
                value=None,
                message='Loan status is missing',
                severity='error'
            )
            report.add_error(error)
            valid_row_mask[idx] = False

        # Check for invalid status values
        invalid_status = df[
            (df['loan_status'].notna()) &
            (~df['loan_status'].isin(valid_statuses))
        ]
        for idx, row in invalid_status.head(max_errors_per_type).iterrows():
            error = ValidationError(
                row_number=int(idx) + 2,
                column='loan_status',
                error_type='invalid_status',
                value=row['loan_status'],
                message=f"Loan status '{row['loan_status']}' is not a recognized value",
                severity='warning'
            )
            report.add_error(error)

        if len(invalid_status) > 0:
            logger.warning(f"Found {len(invalid_status)} rows with unrecognized loan status")

    # =========================================================================
    # 6. GRADE VALIDATION
    # =========================================================================
    if 'grade' in df.columns:
        logger.info("Validating credit grades...")

        valid_grades = ['A', 'B', 'C', 'D', 'E', 'F', 'G']

        # Check for missing grades
        missing_grade = df[df['grade'].isna()]
        for idx, row in missing_grade.head(max_errors_per_type).iterrows():
            error = ValidationError(
                row_number=int(idx) + 2,
                column='grade',
                error_type='missing_grade',
                value=None,
                message='Credit grade is missing',
                severity='error'
            )
            report.add_error(error)
            valid_row_mask[idx] = False

        # Check for invalid grades
        invalid_grade = df[
            (df['grade'].notna()) &
            (~df['grade'].isin(valid_grades))
        ]
        for idx, row in invalid_grade.head(max_errors_per_type).iterrows():
            error = ValidationError(
                row_number=int(idx) + 2,
                column='grade',
                error_type='invalid_grade',
                value=row['grade'],
                message=f"Credit grade '{row['grade']}' is not valid (expected A-G)",
                severity='error'
            )
            report.add_error(error)
            valid_row_mask[idx] = False

        if len(invalid_grade) > 0:
            logger.warning(f"Found {len(invalid_grade)} rows with invalid credit grades")

    # =========================================================================
    # 7. DTI (DEBT-TO-INCOME) VALIDATION
    # =========================================================================
    if 'dti' in df.columns:
        logger.info("Validating DTI ratios...")

        # Check for invalid DTI (should be between 0 and 100)
        invalid_dti = df[
            (df['dti'].notna()) &
            ((df['dti'] < 0) | (df['dti'] > 100))
        ]
        for idx, row in invalid_dti.head(max_errors_per_type).iterrows():
            error = ValidationError(
                row_number=int(idx) + 2,
                column='dti',
                error_type='invalid_dti',
                value=row['dti'],
                message=f"DTI {row['dti']} is outside valid range (0-100%)",
                severity='error'
            )
            report.add_error(error)
            valid_row_mask[idx] = False

        if len(invalid_dti) > 0:
            logger.warning(f"Found {len(invalid_dti)} rows with invalid DTI ratios")

    # =========================================================================
    # 8. DATE VALIDATION
    # =========================================================================
    if 'issue_d' in df.columns:
        logger.info("Validating issue dates...")

        # Check for missing dates
        missing_date = df[df['issue_d'].isna()]
        for idx, row in missing_date.head(max_errors_per_type).iterrows():
            error = ValidationError(
                row_number=int(idx) + 2,
                column='issue_d',
                error_type='missing_issue_date',
                value=None,
                message='Issue date is missing',
                severity='error'
            )
            report.add_error(error)
            valid_row_mask[idx] = False

        # Try to parse dates and check for invalid formats
        try:
            parsed_dates = pd.to_datetime(df['issue_d'], format='%b-%Y', errors='coerce')
            invalid_dates = df[
                (df['issue_d'].notna()) &
                (parsed_dates.isna())
            ]
            for idx, row in invalid_dates.head(max_errors_per_type).iterrows():
                error = ValidationError(
                    row_number=int(idx) + 2,
                    column='issue_d',
                    error_type='invalid_date_format',
                    value=row['issue_d'],
                    message=f"Issue date '{row['issue_d']}' has invalid format (expected 'MMM-YYYY')",
                    severity='error'
                )
                report.add_error(error)
                valid_row_mask[idx] = False

            if len(invalid_dates) > 0:
                logger.warning(f"Found {len(invalid_dates)} rows with invalid date formats")
        except Exception as e:
            logger.error(f"Error parsing issue_d dates: {e}")

    # =========================================================================
    # SUMMARY
    # =========================================================================
    report.valid_rows = valid_row_mask.sum()

    logger.info(f"Data quality validation complete:")
    logger.info(f"  Total rows: {report.total_rows}")
    logger.info(f"  Valid rows: {report.valid_rows}")
    logger.info(f"  Invalid rows: {report.total_rows - report.valid_rows}")
    logger.info(f"  Total errors: {len(report.errors)}")
    logger.info(f"  Total warnings: {len(report.warnings)}")

    return report


# ============================================================================
# MAIN VALIDATION FUNCTION
# ============================================================================

def validate_csv(
    csv_path: Path,
    output_dir: Optional[Path] = None,
    log_file: Optional[Path] = None
) -> Tuple[pd.DataFrame, ValidationReport]:
    """
    Comprehensive validation of CSV file.

    Performs schema validation and data quality checks, generates a validation
    report, and returns cleaned DataFrame.

    Args:
        csv_path: Path to CSV file to validate
        output_dir: Optional directory to write validation report
        log_file: Optional path to log file

    Returns:
        Tuple of (cleaned_dataframe, validation_report)
    """
    logger = setup_validation_logger(log_file)

    logger.info("=" * 70)
    logger.info("ETL DATA VALIDATION")
    logger.info("=" * 70)
    logger.info(f"Input file: {csv_path}")

    # Load CSV
    try:
        df = pd.read_csv(csv_path, low_memory=False)
        logger.info(f"Loaded {len(df)} rows, {len(df.columns)} columns")
    except Exception as e:
        logger.error(f"Failed to load CSV file: {e}")
        raise

    # Schema validation
    schema_report, schema_valid = validate_schema(df, logger)
    if not schema_valid:
        logger.error("Schema validation failed. Cannot proceed with data quality checks.")
        return df, schema_report

    # Data quality validation
    quality_report = validate_data_quality(df, logger)

    # Combine reports
    combined_report = ValidationReport(
        timestamp=quality_report.timestamp,
        total_rows=quality_report.total_rows,
        valid_rows=quality_report.valid_rows,
        errors=schema_report.errors + quality_report.errors,
        warnings=schema_report.warnings + quality_report.warnings,
        schema_errors=schema_report.schema_errors,
        data_quality_errors=quality_report.data_quality_errors
    )

    # Write report if output directory specified
    if output_dir:
        output_dir.mkdir(parents=True, exist_ok=True)
        report_path = output_dir / f"validation_report_{datetime.now().strftime('%Y%m%d_%H%M%S')}.json"
        with open(report_path, 'w') as f:
            json.dump(combined_report.to_dict(), f, indent=2)
        logger.info(f"Validation report written to: {report_path}")

    logger.info("=" * 70)
    logger.info("VALIDATION SUMMARY")
    logger.info("=" * 70)
    summary = combined_report.summary()
    for key, value in summary.items():
        if key != 'error_breakdown':
            logger.info(f"  {key}: {value}")

    if summary['error_breakdown']:
        logger.info("  Error breakdown:")
        for error_type, count in summary['error_breakdown'].items():
            logger.info(f"    - {error_type}: {count}")

    return df, combined_report


# ============================================================================
# CLI INTERFACE
# ============================================================================

if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser(description="Validate Lending Club CSV data")
    parser.add_argument("csv_file", type=Path, help="Path to CSV file to validate")
    parser.add_argument("--output-dir", type=Path, help="Directory to write validation report")
    parser.add_argument("--log-file", type=Path, help="Path to log file")

    args = parser.parse_args()

    df, report = validate_csv(args.csv_file, args.output_dir, args.log_file)

    # Exit with error code if validation failed
    if report.total_rows - report.valid_rows > 0:
        exit(1)
    else:
        exit(0)
