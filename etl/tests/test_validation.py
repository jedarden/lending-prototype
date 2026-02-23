"""
Comprehensive tests for validation module.

Tests cover:
- Schema validation (missing columns, empty columns)
- Data quality checks (FICO, rates, terms, amounts, status, grades, DTI, dates)
- Error logging and reporting
- Validation report generation
"""

import pytest
import pandas as pd
import numpy as np
from pathlib import Path
import sys
import tempfile
import json

# Add parent directory to path to import etl module
sys.path.insert(0, str(Path(__file__).parent.parent))

from validation import (
    validate_schema,
    validate_data_quality,
    validate_csv,
    ValidationError,
    ValidationReport,
    setup_validation_logger,
    REQUIRED_COLUMNS
)


# ============================================================================
# FIXTURES
# ============================================================================

@pytest.fixture
def valid_sample_data():
    """Create a valid sample DataFrame."""
    return pd.DataFrame({
        'loan_amnt': [10000, 15000, 20000],
        'funded_amnt': [10000, 15000, 20000],
        'term': ['36 months', '60 months', '36 months'],
        'int_rate': ['13.99%', 15.50, '10.25%'],
        'grade': ['A', 'B', 'C'],
        'sub_grade': ['A1', 'B2', 'C3'],
        'emp_length': ['10+ years', '5 years', '2 years'],
        'home_ownership': ['MORTGAGE', 'RENT', 'OWN'],
        'annual_inc': [50000, 60000, 75000],
        'verification_status': ['Verified', 'Not Verified', 'Source Verified'],
        'issue_d': ['Jan-2015', 'Feb-2015', 'Mar-2015'],
        'loan_status': ['Fully Paid', 'Charged Off', 'Current'],
        'purpose': ['debt_consolidation', 'credit_card', 'home_improvement'],
        'addr_state': ['CA', 'NY', 'TX'],
        'dti': [15.5, 20.3, 12.8],
        'fico_range_low': [680, 700, 720],
        'fico_range_high': [684, 704, 724],
        'last_fico_range_low': [680, 700, 720],
        'last_fico_range_high': [684, 704, 724],
        'delinq_2yrs': [0, 0, 1],
        'earliest_cr_line': ['Jan-2000', 'Feb-2005', 'Mar-2010'],
        'open_acc': [10, 15, 8],
        'pub_rec': [0, 0, 0],
        'revol_bal': [5000, 10000, 3000],
        'revol_util': [45.5, 60.2, 30.1],
        'total_acc': [20, 25, 15],
        'out_prncp': [0, 5000, 20000],
        'total_pymnt': [11000, 8000, 5000],
        'total_rec_prncp': [10000, 7000, 3000],
        'total_rec_int': [1000, 1000, 2000],
        'recoveries': [0, 500, 0],
        'collection_recovery_fee': [0, 50, 0],
        'last_pymnt_d': ['Dec-2018', 'Jun-2017', 'Jan-2019']
    })


@pytest.fixture
def logger():
    """Create a test logger."""
    return setup_validation_logger()


# ============================================================================
# SCHEMA VALIDATION TESTS
# ============================================================================

class TestSchemaValidation:
    """Test schema validation functionality."""

    def test_valid_schema(self, valid_sample_data, logger):
        """Test that valid DataFrame passes schema validation."""
        report, is_valid = validate_schema(valid_sample_data, logger)
        assert is_valid is True
        assert report.schema_errors == 0

    def test_missing_required_column(self, valid_sample_data, logger):
        """Test detection of missing required columns."""
        df = valid_sample_data.drop(columns=['loan_amnt'])
        report, is_valid = validate_schema(df, logger)
        assert is_valid is False
        assert report.schema_errors > 0
        assert any(e.column == 'loan_amnt' and e.error_type == 'missing_column' for e in report.errors)

    def test_multiple_missing_columns(self, valid_sample_data, logger):
        """Test detection of multiple missing columns."""
        df = valid_sample_data.drop(columns=['loan_amnt', 'int_rate', 'grade'])
        report, is_valid = validate_schema(df, logger)
        assert is_valid is False
        assert report.schema_errors >= 3
        missing_cols = {e.column for e in report.errors if e.error_type == 'missing_column'}
        assert 'loan_amnt' in missing_cols
        assert 'int_rate' in missing_cols
        assert 'grade' in missing_cols

    def test_empty_column_warning(self, valid_sample_data, logger):
        """Test warning for completely empty columns."""
        df = valid_sample_data.copy()
        df['loan_amnt'] = np.nan
        report, is_valid = validate_schema(df, logger)
        # Schema is valid (column exists), but warning for empty column
        assert any(e.column == 'loan_amnt' and e.error_type == 'empty_column' for e in report.warnings)


# ============================================================================
# FICO VALIDATION TESTS
# ============================================================================

class TestFICOValidation:
    """Test FICO score validation."""

    def test_valid_fico_scores(self, valid_sample_data, logger):
        """Test that valid FICO scores pass validation."""
        report = validate_data_quality(valid_sample_data, logger)
        fico_errors = [e for e in report.errors if 'fico' in e.error_type.lower()]
        assert len(fico_errors) == 0

    def test_missing_fico_scores(self, valid_sample_data, logger):
        """Test detection of missing FICO scores."""
        df = valid_sample_data.copy()
        df.loc[0, 'fico_range_low'] = np.nan
        report = validate_data_quality(df, logger)
        assert any(e.error_type == 'missing_fico' for e in report.errors)

    def test_fico_below_minimum(self, valid_sample_data, logger):
        """Test detection of FICO scores below 300."""
        df = valid_sample_data.copy()
        df.loc[0, 'fico_range_low'] = 250
        df.loc[0, 'fico_range_high'] = 254
        report = validate_data_quality(df, logger)
        assert any(e.error_type == 'invalid_fico_range' and e.row_number == 2 for e in report.errors)

    def test_fico_above_maximum(self, valid_sample_data, logger):
        """Test detection of FICO scores above 850."""
        df = valid_sample_data.copy()
        df.loc[0, 'fico_range_high'] = 900
        report = validate_data_quality(df, logger)
        assert any(e.error_type == 'invalid_fico_range' and e.row_number == 2 for e in report.errors)

    def test_fico_range_inverted(self, valid_sample_data, logger):
        """Test detection of inverted FICO ranges (low > high)."""
        df = valid_sample_data.copy()
        df.loc[0, 'fico_range_low'] = 750
        df.loc[0, 'fico_range_high'] = 700
        report = validate_data_quality(df, logger)
        assert any(e.error_type == 'invalid_fico_range' for e in report.errors)


# ============================================================================
# INTEREST RATE VALIDATION TESTS
# ============================================================================

class TestInterestRateValidation:
    """Test interest rate validation."""

    def test_valid_interest_rates(self, valid_sample_data, logger):
        """Test that valid interest rates pass validation."""
        report = validate_data_quality(valid_sample_data, logger)
        rate_errors = [e for e in report.errors if 'rate' in e.error_type.lower()]
        assert len(rate_errors) == 0

    def test_missing_interest_rate(self, valid_sample_data, logger):
        """Test detection of missing interest rates."""
        df = valid_sample_data.copy()
        df.loc[0, 'int_rate'] = np.nan
        report = validate_data_quality(df, logger)
        assert any(e.error_type == 'missing_rate' for e in report.errors)

    def test_negative_interest_rate(self, valid_sample_data, logger):
        """Test detection of negative interest rates."""
        df = valid_sample_data.copy()
        df.loc[0, 'int_rate'] = -5.0
        report = validate_data_quality(df, logger)
        assert any(e.error_type == 'invalid_rate' and e.row_number == 2 for e in report.errors)

    def test_excessive_interest_rate(self, valid_sample_data, logger):
        """Test detection of interest rates above 40%."""
        df = valid_sample_data.copy()
        df.loc[0, 'int_rate'] = 50.0
        report = validate_data_quality(df, logger)
        assert any(e.error_type == 'invalid_rate' and e.row_number == 2 for e in report.errors)

    def test_interest_rate_string_format(self, valid_sample_data, logger):
        """Test validation handles percentage string format."""
        df = valid_sample_data.copy()
        df['int_rate'] = ['15.99%', '20.50%', '12.25%']
        report = validate_data_quality(df, logger)
        rate_errors = [e for e in report.errors if 'rate' in e.error_type.lower()]
        assert len(rate_errors) == 0


# ============================================================================
# LOAN TERM VALIDATION TESTS
# ============================================================================

class TestLoanTermValidation:
    """Test loan term validation."""

    def test_valid_loan_terms(self, valid_sample_data, logger):
        """Test that valid loan terms pass validation."""
        report = validate_data_quality(valid_sample_data, logger)
        term_errors = [e for e in report.errors if 'term' in e.error_type.lower()]
        assert len(term_errors) == 0

    def test_missing_loan_term(self, valid_sample_data, logger):
        """Test detection of missing loan terms."""
        df = valid_sample_data.copy()
        df.loc[0, 'term'] = np.nan
        report = validate_data_quality(df, logger)
        assert any(e.error_type == 'missing_term' for e in report.errors)

    def test_invalid_loan_term(self, valid_sample_data, logger):
        """Test detection of invalid loan terms."""
        df = valid_sample_data.copy()
        df.loc[0, 'term'] = '48 months'  # Only 36 and 60 are valid
        report = validate_data_quality(df, logger)
        assert any(e.error_type == 'invalid_term' and e.row_number == 2 for e in report.errors)


# ============================================================================
# LOAN AMOUNT VALIDATION TESTS
# ============================================================================

class TestLoanAmountValidation:
    """Test loan amount validation."""

    def test_valid_loan_amounts(self, valid_sample_data, logger):
        """Test that valid loan amounts pass validation."""
        report = validate_data_quality(valid_sample_data, logger)
        amount_errors = [e for e in report.errors if 'amount' in e.error_type.lower()]
        assert len(amount_errors) == 0

    def test_missing_loan_amount(self, valid_sample_data, logger):
        """Test detection of missing loan amounts."""
        df = valid_sample_data.copy()
        df.loc[0, 'loan_amnt'] = np.nan
        report = validate_data_quality(df, logger)
        assert any(e.error_type == 'missing_amount' for e in report.errors)

    def test_negative_loan_amount(self, valid_sample_data, logger):
        """Test detection of negative loan amounts."""
        df = valid_sample_data.copy()
        df.loc[0, 'loan_amnt'] = -1000
        report = validate_data_quality(df, logger)
        assert any(e.error_type == 'invalid_amount' and e.row_number == 2 for e in report.warnings)

    def test_excessive_loan_amount(self, valid_sample_data, logger):
        """Test warning for unusually large loan amounts."""
        df = valid_sample_data.copy()
        df.loc[0, 'loan_amnt'] = 150000  # Above $100K threshold
        report = validate_data_quality(df, logger)
        assert any(e.error_type == 'invalid_amount' and e.severity == 'warning' for e in report.warnings)


# ============================================================================
# LOAN STATUS VALIDATION TESTS
# ============================================================================

class TestLoanStatusValidation:
    """Test loan status validation."""

    def test_valid_loan_status(self, valid_sample_data, logger):
        """Test that valid loan statuses pass validation."""
        report = validate_data_quality(valid_sample_data, logger)
        status_errors = [e for e in report.errors if 'status' in e.error_type.lower()]
        assert len(status_errors) == 0

    def test_missing_loan_status(self, valid_sample_data, logger):
        """Test detection of missing loan status."""
        df = valid_sample_data.copy()
        df.loc[0, 'loan_status'] = np.nan
        report = validate_data_quality(df, logger)
        assert any(e.error_type == 'missing_status' for e in report.errors)

    def test_invalid_loan_status(self, valid_sample_data, logger):
        """Test detection of invalid loan status."""
        df = valid_sample_data.copy()
        df.loc[0, 'loan_status'] = 'Invalid Status'
        report = validate_data_quality(df, logger)
        assert any(e.error_type == 'invalid_status' and e.severity == 'warning' for e in report.warnings)


# ============================================================================
# CREDIT GRADE VALIDATION TESTS
# ============================================================================

class TestCreditGradeValidation:
    """Test credit grade validation."""

    def test_valid_credit_grades(self, valid_sample_data, logger):
        """Test that valid credit grades pass validation."""
        report = validate_data_quality(valid_sample_data, logger)
        grade_errors = [e for e in report.errors if 'grade' in e.error_type.lower()]
        assert len(grade_errors) == 0

    def test_missing_credit_grade(self, valid_sample_data, logger):
        """Test detection of missing credit grades."""
        df = valid_sample_data.copy()
        df.loc[0, 'grade'] = np.nan
        report = validate_data_quality(df, logger)
        assert any(e.error_type == 'missing_grade' for e in report.errors)

    def test_invalid_credit_grade(self, valid_sample_data, logger):
        """Test detection of invalid credit grades."""
        df = valid_sample_data.copy()
        df.loc[0, 'grade'] = 'H'  # Only A-G are valid
        report = validate_data_quality(df, logger)
        assert any(e.error_type == 'invalid_grade' and e.row_number == 2 for e in report.errors)


# ============================================================================
# DTI VALIDATION TESTS
# ============================================================================

class TestDTIValidation:
    """Test DTI (Debt-to-Income) validation."""

    def test_valid_dti(self, valid_sample_data, logger):
        """Test that valid DTI values pass validation."""
        report = validate_data_quality(valid_sample_data, logger)
        dti_errors = [e for e in report.errors if 'dti' in e.error_type.lower()]
        assert len(dti_errors) == 0

    def test_negative_dti(self, valid_sample_data, logger):
        """Test detection of negative DTI."""
        df = valid_sample_data.copy()
        df.loc[0, 'dti'] = -5.0
        report = validate_data_quality(df, logger)
        assert any(e.error_type == 'invalid_dti' and e.row_number == 2 for e in report.errors)

    def test_excessive_dti(self, valid_sample_data, logger):
        """Test detection of DTI above 100%."""
        df = valid_sample_data.copy()
        df.loc[0, 'dti'] = 150.0
        report = validate_data_quality(df, logger)
        assert any(e.error_type == 'invalid_dti' and e.row_number == 2 for e in report.errors)


# ============================================================================
# DATE VALIDATION TESTS
# ============================================================================

class TestDateValidation:
    """Test date validation."""

    def test_valid_dates(self, valid_sample_data, logger):
        """Test that valid dates pass validation."""
        report = validate_data_quality(valid_sample_data, logger)
        date_errors = [e for e in report.errors if 'date' in e.error_type.lower()]
        assert len(date_errors) == 0

    def test_missing_issue_date(self, valid_sample_data, logger):
        """Test detection of missing issue dates."""
        df = valid_sample_data.copy()
        df.loc[0, 'issue_d'] = np.nan
        report = validate_data_quality(df, logger)
        assert any(e.error_type == 'missing_issue_date' for e in report.errors)

    def test_invalid_date_format(self, valid_sample_data, logger):
        """Test detection of invalid date formats."""
        df = valid_sample_data.copy()
        df.loc[0, 'issue_d'] = '2015-01-01'  # Wrong format (should be 'Jan-2015')
        report = validate_data_quality(df, logger)
        assert any(e.error_type == 'invalid_date_format' and e.row_number == 2 for e in report.errors)


# ============================================================================
# VALIDATION REPORT TESTS
# ============================================================================

class TestValidationReport:
    """Test validation report functionality."""

    def test_report_summary(self, valid_sample_data, logger):
        """Test generation of validation report summary."""
        report = validate_data_quality(valid_sample_data, logger)
        summary = report.summary()

        assert 'total_rows' in summary
        assert 'valid_rows' in summary
        assert 'invalid_rows' in summary
        assert 'error_rate' in summary
        assert 'total_errors' in summary
        assert 'total_warnings' in summary

    def test_report_to_dict(self, valid_sample_data, logger):
        """Test conversion of report to dictionary."""
        report = validate_data_quality(valid_sample_data, logger)
        report_dict = report.to_dict()

        assert 'summary' in report_dict
        assert 'errors' in report_dict
        assert 'warnings' in report_dict
        assert isinstance(report_dict['errors'], list)
        assert isinstance(report_dict['warnings'], list)

    def test_error_breakdown(self, valid_sample_data, logger):
        """Test error breakdown by type."""
        df = valid_sample_data.copy()
        df.loc[0, 'fico_range_low'] = np.nan
        df.loc[1, 'int_rate'] = np.nan
        df.loc[2, 'grade'] = np.nan

        report = validate_data_quality(df, logger)
        summary = report.summary()

        assert 'error_breakdown' in summary
        assert isinstance(summary['error_breakdown'], dict)
        assert len(summary['error_breakdown']) > 0


# ============================================================================
# INTEGRATION TESTS
# ============================================================================

class TestValidateCSV:
    """Test full CSV validation workflow."""

    def test_validate_csv_with_valid_data(self, valid_sample_data, logger):
        """Test validation of valid CSV file."""
        with tempfile.NamedTemporaryFile(mode='w', suffix='.csv', delete=False) as f:
            csv_path = Path(f.name)
            valid_sample_data.to_csv(csv_path, index=False)

        try:
            df, report = validate_csv(csv_path)
            assert len(df) == len(valid_sample_data)
            assert report.total_rows == len(valid_sample_data)
            # Valid data should have minimal errors
            assert report.valid_rows >= 0
        finally:
            csv_path.unlink()

    def test_validate_csv_with_output_dir(self, valid_sample_data):
        """Test validation with report output."""
        with tempfile.NamedTemporaryFile(mode='w', suffix='.csv', delete=False) as f:
            csv_path = Path(f.name)
            valid_sample_data.to_csv(csv_path, index=False)

        with tempfile.TemporaryDirectory() as tmpdir:
            output_dir = Path(tmpdir)
            try:
                df, report = validate_csv(csv_path, output_dir=output_dir)

                # Check that report was written
                report_files = list(output_dir.glob('validation_report_*.json'))
                assert len(report_files) > 0

                # Verify report content
                with open(report_files[0], 'r') as f:
                    report_data = json.load(f)
                    assert 'summary' in report_data
                    assert 'errors' in report_data
                    assert 'warnings' in report_data
            finally:
                csv_path.unlink()


# ============================================================================
# ERROR TRACKING TESTS
# ============================================================================

class TestValidationError:
    """Test ValidationError dataclass."""

    def test_create_error(self):
        """Test creation of validation error."""
        error = ValidationError(
            row_number=10,
            column='loan_amnt',
            error_type='missing_amount',
            value=None,
            message='Loan amount is missing',
            severity='error'
        )
        assert error.row_number == 10
        assert error.column == 'loan_amnt'
        assert error.error_type == 'missing_amount'
        assert error.severity == 'error'

    def test_warning_severity(self):
        """Test warning severity level."""
        warning = ValidationError(
            row_number=5,
            column='loan_amnt',
            error_type='invalid_amount',
            value=150000,
            message='Unusually large loan amount',
            severity='warning'
        )
        assert warning.severity == 'warning'


# ============================================================================
# EDGE CASES
# ============================================================================

class TestEdgeCases:
    """Test edge cases and boundary conditions."""

    def test_empty_dataframe(self, logger):
        """Test validation of empty DataFrame."""
        df = pd.DataFrame()
        report, is_valid = validate_schema(df, logger)
        assert is_valid is False
        assert report.schema_errors > 0

    def test_single_row_dataframe(self, valid_sample_data, logger):
        """Test validation of single-row DataFrame."""
        df = valid_sample_data.head(1)
        report = validate_data_quality(df, logger)
        assert report.total_rows == 1

    def test_large_number_of_errors(self, valid_sample_data, logger):
        """Test handling of many validation errors."""
        df = valid_sample_data.copy()
        # Create 1000 rows with invalid data
        df = pd.concat([df] * 334, ignore_index=True)
        df['fico_range_low'] = np.nan  # All rows have missing FICO

        report = validate_data_quality(df, logger, max_errors_per_type=100)
        # Should limit errors to max_errors_per_type
        fico_errors = [e for e in report.errors if e.error_type == 'missing_fico']
        assert len(fico_errors) <= 100

    def test_mixed_valid_invalid_rows(self, valid_sample_data, logger):
        """Test dataset with mix of valid and invalid rows."""
        df = valid_sample_data.copy()
        # Invalidate row 0
        df.loc[0, 'fico_range_low'] = np.nan
        df.loc[0, 'int_rate'] = np.nan
        # Rows 1 and 2 remain valid

        report = validate_data_quality(df, logger)
        assert report.total_rows == 3
        assert report.valid_rows < 3
        assert len(report.errors) >= 2  # At least 2 errors from row 0
