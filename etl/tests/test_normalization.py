"""
Tests for data normalization functions.

Tests verify:
- emp_length_years: 0.5-10 or NaN
- issue_date: valid datetime
- fico_mid: between 300-850
"""

import pytest
import pandas as pd
import numpy as np
from pathlib import Path
import sys

# Add parent directory to path to import etl module
sys.path.insert(0, str(Path(__file__).parent.parent))

from etl import clean_data, load_data


class TestNormalization:
    """Test suite for data normalization."""

    @pytest.fixture
    def sample_df(self):
        """Create a sample DataFrame for testing."""
        data = {
            'int_rate': ['13.99%', '11.99%', '10.78%'],
            'term': [' 36 months', ' 36 months', ' 60 months'],
            'emp_length': ['10+ years', '1 year', '< 1 year'],
            'issue_d': ['Dec-2015', 'Dec-2015', 'Dec-2015'],
            'fico_range_low': [675.0, 715.0, 695.0],
            'fico_range_high': [679.0, 719.0, 699.0],
            'earliest_cr_line': ['Aug-2003', 'Dec-1999', 'Aug-2000'],
            'grade': ['C', 'C', 'B'],
            'loan_amnt': [3600.0, 24700.0, 20000.0],
            'loan_status': ['Fully Paid', 'Fully Paid', 'Fully Paid']
        }
        return pd.DataFrame(data)

    @pytest.fixture
    def full_data(self):
        """Load full dataset for integration tests."""
        df = load_data()
        return clean_data(df)

    def test_emp_length_years_range(self, sample_df):
        """Test that emp_length_years is in range 0.5-10 or NaN."""
        df = clean_data(sample_df)

        # Check that emp_length_years exists
        assert 'emp_length_years' in df.columns

        # Check values are in valid range (0.5 to 10) or NaN
        valid_mask = df['emp_length_years'].between(0.5, 10) | df['emp_length_years'].isna()
        assert valid_mask.all(), "emp_length_years contains values outside 0.5-10 range"

    def test_emp_length_mapping(self, sample_df):
        """Test specific emp_length mappings."""
        df = clean_data(sample_df)

        # Check specific mappings
        assert df.loc[0, 'emp_length_years'] == 10, "10+ years should map to 10"
        assert df.loc[1, 'emp_length_years'] == 1, "1 year should map to 1"
        assert df.loc[2, 'emp_length_years'] == 0.5, "< 1 year should map to 0.5"

    def test_emp_length_all_values(self, full_data):
        """Test all emp_length values in full dataset are normalized."""
        df = full_data

        # Check that emp_length_years exists
        assert 'emp_length_years' in df.columns

        # Check all non-null values are in valid range
        non_null_values = df['emp_length_years'].dropna()
        assert (non_null_values >= 0.5).all(), "emp_length_years has values < 0.5"
        assert (non_null_values <= 10).all(), "emp_length_years has values > 10"

    def test_issue_date_is_datetime(self, sample_df):
        """Test that issue_date is a valid datetime."""
        df = clean_data(sample_df)

        # Check that issue_date exists and is datetime
        assert 'issue_date' in df.columns
        assert pd.api.types.is_datetime64_any_dtype(df['issue_date']), \
            "issue_date should be datetime type"

    def test_issue_date_valid_values(self, sample_df):
        """Test that issue_date has valid datetime values."""
        df = clean_data(sample_df)

        # Check that all dates are valid (not NaT)
        assert df['issue_date'].notna().all(), "issue_date contains NaT values"

        # Check specific date parsing
        expected_date = pd.Timestamp('2015-12-01')
        assert (df['issue_date'] == expected_date).all(), \
            f"issue_date should be {expected_date}, got {df['issue_date'].iloc[0]}"

    def test_issue_date_full_data(self, full_data):
        """Test issue_date on full dataset."""
        df = full_data

        # Check that issue_date exists and is datetime
        assert 'issue_date' in df.columns
        assert pd.api.types.is_datetime64_any_dtype(df['issue_date']), \
            "issue_date should be datetime type"

        # Check date range is reasonable (2007-2018 for Lending Club data)
        min_date = df['issue_date'].min()
        max_date = df['issue_date'].max()
        assert min_date.year >= 2007, f"Min date {min_date} is before 2007"
        assert max_date.year <= 2019, f"Max date {max_date} is after 2019"

    def test_fico_mid_in_range(self, sample_df):
        """Test that fico_mid is in valid range (300-850)."""
        df = clean_data(sample_df)

        # Check that fico_mid exists
        assert 'fico_mid' in df.columns

        # Check values are in valid FICO range (300-850)
        assert df['fico_mid'].between(300, 850).all(), \
            "fico_mid contains values outside 300-850 range"

    def test_fico_mid_calculation(self, sample_df):
        """Test fico_mid is calculated as midpoint of low/high."""
        df = clean_data(sample_df)

        # Check specific calculations
        # Row 0: (675 + 679) / 2 = 677
        assert df.loc[0, 'fico_mid'] == 677.0, \
            f"Expected fico_mid=677.0 for row 0, got {df.loc[0, 'fico_mid']}"

        # Row 1: (715 + 719) / 2 = 717
        assert df.loc[1, 'fico_mid'] == 717.0, \
            f"Expected fico_mid=717.0 for row 1, got {df.loc[1, 'fico_mid']}"

        # Row 2: (695 + 699) / 2 = 697
        assert df.loc[2, 'fico_mid'] == 697.0, \
            f"Expected fico_mid=697.0 for row 2, got {df.loc[2, 'fico_mid']}"

    def test_fico_mid_full_data(self, full_data):
        """Test fico_mid on full dataset."""
        df = full_data

        # Check that fico_mid exists
        assert 'fico_mid' in df.columns

        # Check all values are in valid FICO range
        assert df['fico_mid'].between(300, 850).all(), \
            "fico_mid contains values outside 300-850 range in full dataset"

    def test_fico_mid_alias_avg_fico(self, sample_df):
        """Test that avg_fico is an alias for fico_mid."""
        df = clean_data(sample_df)

        # Both columns should exist and be equal
        assert 'fico_mid' in df.columns
        assert 'avg_fico' in df.columns
        pd.testing.assert_series_equal(df['fico_mid'], df['avg_fico'], check_names=False)

    def test_normalization_integration(self, sample_df):
        """Test that all normalizations work together."""
        df = clean_data(sample_df)

        # All expected columns should exist
        expected_columns = ['emp_length_years', 'issue_date', 'fico_mid', 'avg_fico']
        for col in expected_columns:
            assert col in df.columns, f"Expected column '{col}' not found"

        # All normalizations should be valid
        assert df['emp_length_years'].between(0.5, 10).all() | df['emp_length_years'].isna().all()
        assert pd.api.types.is_datetime64_any_dtype(df['issue_date'])
        assert df['fico_mid'].between(300, 850).all()

    # =========================================================================
    # Rate and Term Normalization Tests (bd-3az.2.9)
    # =========================================================================

    def test_int_rate_decimal_exists(self, sample_df):
        """Test that int_rate_decimal column is created."""
        df = clean_data(sample_df)
        assert 'int_rate_decimal' in df.columns, "int_rate_decimal column not found"

    def test_int_rate_decimal_range(self, sample_df):
        """Test that int_rate_decimal is between 0 and 0.35."""
        df = clean_data(sample_df)

        # Check all values are in valid range (0 to 0.35)
        assert (df['int_rate_decimal'] >= 0).all(), "int_rate_decimal has values < 0"
        assert (df['int_rate_decimal'] <= 0.35).all(), "int_rate_decimal has values > 0.35"

    def test_int_rate_decimal_calculation(self, sample_df):
        """Test int_rate_decimal is correctly calculated from percentage."""
        df = clean_data(sample_df)

        # Check specific calculations
        # Row 0: 13.99% -> 0.1399
        assert abs(df.loc[0, 'int_rate_decimal'] - 0.1399) < 0.0001, \
            f"Expected int_rate_decimal=0.1399 for row 0, got {df.loc[0, 'int_rate_decimal']}"

        # Row 1: 11.99% -> 0.1199
        assert abs(df.loc[1, 'int_rate_decimal'] - 0.1199) < 0.0001, \
            f"Expected int_rate_decimal=0.1199 for row 1, got {df.loc[1, 'int_rate_decimal']}"

        # Row 2: 10.78% -> 0.1078
        assert abs(df.loc[2, 'int_rate_decimal'] - 0.1078) < 0.0001, \
            f"Expected int_rate_decimal=0.1078 for row 2, got {df.loc[2, 'int_rate_decimal']}"

    def test_int_rate_decimal_full_data(self, full_data):
        """Test int_rate_decimal on full dataset is within valid range."""
        df = full_data

        # Check column exists
        assert 'int_rate_decimal' in df.columns

        # Check all values are in valid range (0 to 0.35)
        non_null = df['int_rate_decimal'].dropna()
        assert (non_null >= 0).all(), "int_rate_decimal has values < 0 in full dataset"
        assert (non_null <= 0.35).all(), "int_rate_decimal has values > 0.35 in full dataset"

    def test_term_months_exists(self, sample_df):
        """Test that term_months column is created."""
        df = clean_data(sample_df)
        assert 'term_months' in df.columns, "term_months column not found"

    def test_term_months_values(self, sample_df):
        """Test that term_months is 36 or 60."""
        df = clean_data(sample_df)

        # Check all values are either 36 or 60
        valid_terms = df['term_months'].isin([36, 60])
        assert valid_terms.all(), \
            f"term_months contains invalid values: {df['term_months'][~valid_terms].unique()}"

    def test_term_months_extraction(self, sample_df):
        """Test term_months is correctly extracted from string format."""
        df = clean_data(sample_df)

        # Check specific extractions
        # Row 0: " 36 months" -> 36
        assert df.loc[0, 'term_months'] == 36, \
            f"Expected term_months=36 for row 0, got {df.loc[0, 'term_months']}"

        # Row 1: " 36 months" -> 36
        assert df.loc[1, 'term_months'] == 36, \
            f"Expected term_months=36 for row 1, got {df.loc[1, 'term_months']}"

        # Row 2: " 60 months" -> 60
        assert df.loc[2, 'term_months'] == 60, \
            f"Expected term_months=60 for row 2, got {df.loc[2, 'term_months']}"

    def test_term_months_full_data(self, full_data):
        """Test term_months on full dataset contains only 36 or 60."""
        df = full_data

        # Check column exists
        assert 'term_months' in df.columns

        # Check all non-null values are either 36 or 60
        non_null = df['term_months'].dropna()
        valid_terms = non_null.isin([36, 60])
        assert valid_terms.all(), \
            f"term_months contains invalid values in full dataset: {non_null[~valid_terms].unique()}"

    def test_rate_term_integration(self, sample_df):
        """Test that rate and term normalizations work together with other normalizations."""
        df = clean_data(sample_df)

        # All normalized columns should exist
        expected_columns = ['int_rate_decimal', 'term_months', 'emp_length_years', 'issue_date', 'fico_mid']
        for col in expected_columns:
            assert col in df.columns, f"Expected column '{col}' not found"

        # All rate values should be valid
        assert (df['int_rate_decimal'] >= 0).all() and (df['int_rate_decimal'] <= 0.35).all()

        # All term values should be valid
        assert df['term_months'].isin([36, 60]).all()

    # =========================================================================
    # Derived Columns Tests (bd-3az.2.11)
    # =========================================================================

    def test_is_default_is_boolean(self, sample_df):
        """Test that is_default is a boolean column."""
        df = clean_data(sample_df)

        # Check column exists
        assert 'is_default' in df.columns, "is_default column not found"

        # Check it's boolean type
        assert pd.api.types.is_bool_dtype(df['is_default']), \
            f"is_default should be boolean type, got {df['is_default'].dtype}"

    def test_is_default_values(self, sample_df):
        """Test that is_default correctly identifies default/charged off loans."""
        df = clean_data(sample_df)

        # All sample data is 'Fully Paid', so is_default should be False
        assert df['is_default'].sum() == 0, "is_default should be False for 'Fully Paid' loans"

    def test_is_default_with_charged_off(self):
        """Test that is_default correctly identifies charged off loans."""
        data = {
            'loan_status': ['Fully Paid', 'Charged Off', 'Default', 'Current'],
            'loan_amnt': [1000, 2000, 3000, 4000],
            'int_rate': ['10%', '12%', '15%', '8%'],
            'term': [' 36 months', ' 36 months', ' 60 months', ' 36 months'],
            'emp_length': ['10+ years', '2 years', '5 years', '1 year'],
            'fico_range_low': [700, 650, 600, 750],
            'fico_range_high': [704, 654, 604, 754],
            'issue_d': ['Jan-2018', 'Feb-2018', 'Mar-2018', 'Apr-2018'],
            'earliest_cr_line': ['Jan-2010', 'Feb-2012', 'Mar-2014', 'Apr-2016'],
            'grade': ['A', 'B', 'C', 'A']
        }
        df = pd.DataFrame(data)
        df = clean_data(df)

        # Check specific values
        assert df.loc[0, 'is_default'] == False, "Fully Paid should have is_default=False"
        assert df.loc[1, 'is_default'] == True, "Charged Off should have is_default=True"
        assert df.loc[2, 'is_default'] == True, "Default should have is_default=True"
        assert df.loc[3, 'is_default'] == False, "Current should have is_default=False"

    def test_is_prepaid_is_boolean(self, sample_df):
        """Test that is_prepaid is a boolean column."""
        df = clean_data(sample_df)

        # Check column exists
        assert 'is_prepaid' in df.columns, "is_prepaid column not found"

        # Check it's boolean type
        assert pd.api.types.is_bool_dtype(df['is_prepaid']), \
            f"is_prepaid should be boolean type, got {df['is_prepaid'].dtype}"

    def test_is_prepaid_values(self, sample_df):
        """Test that is_prepaid correctly identifies fully paid loans."""
        df = clean_data(sample_df)

        # All sample data is 'Fully Paid', so is_prepaid should be True for all
        assert df['is_prepaid'].all(), "is_prepaid should be True for 'Fully Paid' loans"

    def test_is_prepaid_with_various_statuses(self):
        """Test that is_prepaid correctly identifies only fully paid loans."""
        data = {
            'loan_status': ['Fully Paid', 'Charged Off', 'Current', 'Late'],
            'loan_amnt': [1000, 2000, 3000, 4000],
            'int_rate': ['10%', '12%', '15%', '8%'],
            'term': [' 36 months', ' 36 months', ' 60 months', ' 36 months'],
            'emp_length': ['10+ years', '2 years', '5 years', '1 year'],
            'fico_range_low': [700, 650, 600, 750],
            'fico_range_high': [704, 654, 604, 754],
            'issue_d': ['Jan-2018', 'Feb-2018', 'Mar-2018', 'Apr-2018'],
            'earliest_cr_line': ['Jan-2010', 'Feb-2012', 'Mar-2014', 'Apr-2016'],
            'grade': ['A', 'B', 'C', 'A']
        }
        df = pd.DataFrame(data)
        df = clean_data(df)

        # Check specific values
        assert df.loc[0, 'is_prepaid'] == True, "Fully Paid should have is_prepaid=True"
        assert df.loc[1, 'is_prepaid'] == False, "Charged Off should have is_prepaid=False"
        assert df.loc[2, 'is_prepaid'] == False, "Current should have is_prepaid=False"
        assert df.loc[3, 'is_prepaid'] == False, "Late should have is_prepaid=False"

    def test_vintage_format(self, sample_df):
        """Test that vintage is in 'YYYYQN' format (e.g., '2015Q4')."""
        df = clean_data(sample_df)

        # Check column exists
        assert 'vintage' in df.columns, "vintage column not found"

        # Check format is 'YYYYQN' (7 characters like '2015Q4')
        # Note: pandas Period string format for quarters is 'YYYYQn' (e.g., '2015Q4')
        for vintage_val in df['vintage'].unique():
            assert len(vintage_val) >= 6, f"vintage '{vintage_val}' doesn't match expected format"
            assert 'Q' in vintage_val, f"vintage '{vintage_val}' should contain 'Q'"
            # Verify it ends with Q1-Q4
            quarter_part = vintage_val.split('Q')[1]
            assert quarter_part in ['1', '2', '3', '4'], f"Invalid quarter in vintage '{vintage_val}'"

    def test_vintage_specific_values(self, sample_df):
        """Test specific vintage values match expected quarters."""
        df = clean_data(sample_df)

        # All sample data is Dec-2015, which is Q4 2015
        # Vintage should be '2015Q4'
        assert (df['vintage'] == '2015Q4').all(), \
            f"Expected vintage '2015Q4', got {df['vintage'].unique()}"

    def test_vintage_full_data(self, full_data):
        """Test vintage column on full dataset."""
        df = full_data

        # Check column exists
        assert 'vintage' in df.columns

        # All vintages should be non-null
        assert df['vintage'].notna().all(), "vintage should not contain null values"

        # Check all unique vintages are in valid format
        for vintage_val in df['vintage'].unique():
            assert 'Q' in str(vintage_val), f"vintage '{vintage_val}' should contain 'Q'"

    # =========================================================================
    # Quality Filter Tests (bd-3az.2.11)
    # =========================================================================

    def test_quality_filter_removes_null_loan_amnt(self):
        """Test that rows with null loan_amnt are filtered out."""
        data = {
            'loan_status': ['Fully Paid', 'Fully Paid', 'Charged Off'],
            'loan_amnt': [1000, np.nan, 3000],  # One null
            'int_rate': ['10%', '12%', '15%'],
            'term': [' 36 months', ' 36 months', ' 60 months'],
            'emp_length': ['10+ years', '2 years', '5 years'],
            'fico_range_low': [700, 650, 600],
            'fico_range_high': [704, 654, 604],
            'issue_d': ['Jan-2018', 'Feb-2018', 'Mar-2018'],
            'earliest_cr_line': ['Jan-2010', 'Feb-2012', 'Mar-2014'],
            'grade': ['A', 'B', 'C']
        }
        df = pd.DataFrame(data)
        df = clean_data(df)

        # Should have only 2 rows (null loan_amnt filtered)
        assert len(df) == 2, f"Expected 2 rows after filtering, got {len(df)}"

    def test_quality_filter_removes_null_int_rate(self):
        """Test that rows with null int_rate are filtered out."""
        data = {
            'loan_status': ['Fully Paid', 'Fully Paid', 'Charged Off'],
            'loan_amnt': [1000, 2000, 3000],
            'int_rate': ['10%', np.nan, '15%'],  # One null
            'term': [' 36 months', ' 36 months', ' 60 months'],
            'emp_length': ['10+ years', '2 years', '5 years'],
            'fico_range_low': [700, 650, 600],
            'fico_range_high': [704, 654, 604],
            'issue_d': ['Jan-2018', 'Feb-2018', 'Mar-2018'],
            'earliest_cr_line': ['Jan-2010', 'Feb-2012', 'Mar-2014'],
            'grade': ['A', 'B', 'C']
        }
        df = pd.DataFrame(data)
        df = clean_data(df)

        # Should have only 2 rows (null int_rate filtered)
        assert len(df) == 2, f"Expected 2 rows after filtering, got {len(df)}"

    def test_quality_filter_removes_null_loan_status(self):
        """Test that rows with null loan_status are filtered out."""
        data = {
            'loan_status': ['Fully Paid', np.nan, 'Charged Off'],  # One null
            'loan_amnt': [1000, 2000, 3000],
            'int_rate': ['10%', '12%', '15%'],
            'term': [' 36 months', ' 36 months', ' 60 months'],
            'emp_length': ['10+ years', '2 years', '5 years'],
            'fico_range_low': [700, 650, 600],
            'fico_range_high': [704, 654, 604],
            'issue_d': ['Jan-2018', 'Feb-2018', 'Mar-2018'],
            'earliest_cr_line': ['Jan-2010', 'Feb-2012', 'Mar-2014'],
            'grade': ['A', 'B', 'C']
        }
        df = pd.DataFrame(data)
        df = clean_data(df)

        # Should have only 2 rows (null loan_status filtered)
        assert len(df) == 2, f"Expected 2 rows after filtering, got {len(df)}"

    def test_quality_filter_fico_range(self):
        """Test that rows outside valid FICO range (300-850) are filtered out."""
        data = {
            'loan_status': ['Fully Paid', 'Fully Paid', 'Charged Off', 'Default'],
            'loan_amnt': [1000, 2000, 3000, 4000],
            'int_rate': ['10%', '12%', '15%', '18%'],
            'term': [' 36 months', ' 36 months', ' 60 months', ' 60 months'],
            'emp_length': ['10+ years', '2 years', '5 years', '1 year'],
            'fico_range_low': [700, 200, 600, 850],   # 200 is below min, 850 is at max
            'fico_range_high': [704, 204, 604, 860],  # 204 is below min, 860 is above max
            'issue_d': ['Jan-2018', 'Feb-2018', 'Mar-2018', 'Apr-2018'],
            'earliest_cr_line': ['Jan-2010', 'Feb-2012', 'Mar-2014', 'Apr-2016'],
            'grade': ['A', 'B', 'C', 'D']
        }
        df = pd.DataFrame(data)
        df = clean_data(df)

        # Rows with fico_range_low < 300 should be filtered
        # Rows with fico_range_high > 850 should be filtered
        # Only rows 0 and 2 should remain
        assert len(df) == 2, f"Expected 2 rows after FICO filtering, got {len(df)}"

        # Verify remaining rows have valid FICO
        assert (df['fico_range_low'] >= 300).all(), "fico_range_low should be >= 300"
        assert (df['fico_range_high'] <= 850).all(), "fico_range_high should be <= 850"

    def test_quality_filter_full_data(self, full_data):
        """Test that quality filters work on full dataset."""
        df = full_data

        # All critical columns should be non-null after filtering
        assert df['loan_amnt'].notna().all(), "loan_amnt should have no nulls after filtering"
        assert df['int_rate'].notna().all(), "int_rate should have no nulls after filtering"
        assert df['loan_status'].notna().all(), "loan_status should have no nulls after filtering"

        # FICO should be within valid range
        assert (df['fico_range_low'] >= 300).all(), "fico_range_low should be >= 300"
        assert (df['fico_range_high'] <= 850).all(), "fico_range_high should be <= 850"

    def test_derived_columns_integration(self, sample_df):
        """Test that all derived columns work together."""
        df = clean_data(sample_df)

        # All derived columns should exist
        expected_columns = ['is_default', 'is_prepaid', 'vintage']
        for col in expected_columns:
            assert col in df.columns, f"Expected column '{col}' not found"

        # is_default and is_prepaid should be boolean
        assert pd.api.types.is_bool_dtype(df['is_default'])
        assert pd.api.types.is_bool_dtype(df['is_prepaid'])

        # vintage should be string format
        assert df['vintage'].dtype == 'object' or pd.api.types.is_string_dtype(df['vintage'])
