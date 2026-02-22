"""
Tests for load_raw_data() function.

Tests verify:
- File loads without error
- Row count ~2.26M
- Key columns exist (loan_amnt, int_rate, loan_status)
"""

import pytest
import pandas as pd
from pathlib import Path
import sys

# Add parent directory to path to import etl module
sys.path.insert(0, str(Path(__file__).parent.parent))

from etl import load_raw_data


class TestLoadRawData:
    """Test suite for load_raw_data function."""

    def test_file_loads_without_error(self):
        """Test that the CSV file loads without error."""
        df = load_raw_data()
        assert df is not None
        assert isinstance(df, pd.DataFrame)

    def test_row_count_approx_2_26m(self):
        """Test that row count is approximately 2.26 million."""
        df = load_raw_data()
        row_count = len(df)

        # Expected: ~2,260,000 rows (with some tolerance)
        # Allow 5% variance for data subset variations
        expected_min = 2_000_000
        expected_max = 2_500_000

        assert expected_min <= row_count <= expected_max, \
            f"Row count {row_count:,} is outside expected range [{expected_min:,}, {expected_max:,}]"

    def test_key_columns_exist(self):
        """Test that key columns exist in the DataFrame."""
        df = load_raw_data()
        key_columns = ["loan_amnt", "int_rate", "loan_status"]

        for col in key_columns:
            assert col in df.columns, f"Key column '{col}' not found in DataFrame"

    def test_loan_amnt_column_not_empty(self):
        """Test that loan_amnt column contains data."""
        df = load_raw_data()
        assert df["loan_amnt"].notna().sum() > 0, "loan_amnt column is empty"
        assert df["loan_amnt"].gt(0).sum() > 0, "loan_amnt column has no positive values"

    def test_int_rate_column_not_empty(self):
        """Test that int_rate column contains data."""
        df = load_raw_data()
        assert df["int_rate"].notna().sum() > 0, "int_rate column is empty"

    def test_loan_status_column_not_empty(self):
        """Test that loan_status column contains data."""
        df = load_raw_data()
        assert df["loan_status"].notna().sum() > 0, "loan_status column is empty"
