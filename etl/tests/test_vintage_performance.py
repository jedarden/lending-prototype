"""
Tests for vintage performance calculation functions.

Tests verify:
- Vintage CDR (Cumulative Default Rate) calculation
- Vintage CPR (Cumulative Prepayment Rate) calculation
- Vintage performance by quarter
- Cumulative CDR/CPR curves
"""

import pytest
import pandas as pd
import numpy as np
from pathlib import Path
import sys

# Add parent directory to path to import etl module
sys.path.insert(0, str(Path(__file__).parent.parent))

from etl import clean_data, load_data, calculate_vintage_performance, calculate_cumulative_curves


class TestVintagePerformance:
    """Test suite for vintage performance calculation."""

    @pytest.fixture
    def sample_df(self):
        """Create a sample DataFrame for testing vintage performance."""
        data = {
            'loan_amnt': [10000, 20000, 15000, 30000, 25000, 18000],
            'funded_amnt': [10000, 20000, 15000, 30000, 25000, 18000],
            'int_rate': [0.10, 0.12, 0.15, 0.08, 0.11, 0.13],
            'term': ['36 months', '36 months', '60 months', '36 months', '60 months', '36 months'],
            'issue_d': ['Jan-2015', 'Jan-2015', 'Feb-2015', 'Feb-2015', 'Mar-2015', 'Mar-2015'],
            'fico_range_low': [700, 650, 680, 720, 690, 710],
            'fico_range_high': [704, 654, 684, 724, 694, 714],
            'grade': ['A', 'B', 'C', 'A', 'B', 'A'],
            'loan_status': ['Fully Paid', 'Charged Off', 'Current', 'Fully Paid', 'Default', 'Current'],
            'earliest_cr_line': ['Jan-2010', 'Jan-2010', 'Jan-2010', 'Jan-2010', 'Jan-2010', 'Jan-2010']
        }
        df = pd.DataFrame(data)
        df = clean_data(df)
        return df

    @pytest.fixture
    def full_data(self):
        """Load full dataset for integration tests."""
        df = load_data()
        return clean_data(df)

    # =========================================================================
    # Vintage Performance Tests
    # =========================================================================

    def test_vintage_performance_returns_dict(self, sample_df):
        """Test that vintage performance returns a dictionary."""
        result = calculate_vintage_performance(sample_df)
        assert isinstance(result, dict), "Result should be a dictionary"

    def test_vintage_performance_has_cdr_cpr(self, sample_df):
        """Test that vintage performance includes CDR and CPR."""
        result = calculate_vintage_performance(sample_df)

        for vintage, data in result.items():
            assert 'cdr' in data, f"CDR not found for vintage {vintage}"
            assert 'cpr' in data, f"CPR not found for vintage {vintage}"

    def test_vintage_performance_cdr_calculation(self, sample_df):
        """Test CDR calculation for a vintage."""
        result = calculate_vintage_performance(sample_df)

        # Q1 2015: 6 loans (Jan, Feb, Mar)
        # Originated: 10000 + 20000 + 15000 + 30000 + 25000 + 18000 = 118000
        # Defaulted (Charged Off + Default): 20000 + 25000 = 45000
        # CDR = 45000 / 118000 = 0.381...
        if '2015Q1' in result:
            assert abs(result['2015Q1']['cdr'] - 0.381) < 0.01, \
                f"CDR for 2015Q1 should be ~0.381, got {result['2015Q1']['cdr']}"

    def test_vintage_performance_cpr_calculation(self, sample_df):
        """Test CPR calculation for a vintage."""
        result = calculate_vintage_performance(sample_df)

        # Q1 2015: 6 loans (Jan, Feb, Mar)
        # Originated: 10000 + 20000 + 15000 + 30000 + 25000 + 18000 = 118000
        # Prepaid (Fully Paid): 10000 + 30000 = 40000
        # CPR = 40000 / 118000 = 0.339...
        if '2015Q1' in result:
            assert abs(result['2015Q1']['cpr'] - 0.339) < 0.01, \
                f"CPR for 2015Q1 should be ~0.339, got {result['2015Q1']['cpr']}"

    def test_vintage_performance_originated_amount(self, sample_df):
        """Test that originated amount is correct."""
        result = calculate_vintage_performance(sample_df)

        for vintage, data in result.items():
            assert 'originated' in data, f"Originated not found for vintage {vintage}"
            assert data['originated'] > 0, f"Originated should be positive for {vintage}"

    def test_vintage_performance_loan_count(self, sample_df):
        """Test that loan count is correct."""
        result = calculate_vintage_performance(sample_df)

        for vintage, data in result.items():
            assert 'loan_count' in data, f"loan_count not found for vintage {vintage}"
            assert data['loan_count'] > 0, f"loan_count should be positive for {vintage}"

    def test_vintage_performance_cdr_in_range(self, full_data):
        """Test that CDR is in valid range for full dataset."""
        result = calculate_vintage_performance(full_data)

        for vintage, data in result.items():
            assert 0 <= data['cdr'] <= 1, \
                f"CDR should be 0-100% for {vintage}, got {data['cdr']}"

    def test_vintage_performance_cpr_in_range(self, full_data):
        """Test that CPR is in valid range for full dataset."""
        result = calculate_vintage_performance(full_data)

        for vintage, data in result.items():
            assert 0 <= data['cpr'] <= 1, \
                f"CPR should be 0-100% for {vintage}, got {data['cpr']}"

    def test_vintage_performance_full_data(self, full_data):
        """Test vintage performance on full dataset."""
        result = calculate_vintage_performance(full_data)

        assert len(result) > 0, "Should have at least one vintage"
        # Lending Club data 2007-2018Q4 = ~48 quarters
        assert len(result) <= 50, "Should have reasonable number of vintages"

    # =========================================================================
    # Cumulative Curves Tests
    # =========================================================================

    def test_cumulative_curves_returns_dict(self, sample_df):
        """Test that cumulative curves returns a dictionary."""
        result = calculate_cumulative_curves(sample_df)
        assert isinstance(result, dict), "Result should be a dictionary"

    def test_cumulative_curves_has_monthly_curves(self, full_data):
        """Test that cumulative curves includes monthly_curves."""
        result = calculate_cumulative_curves(full_data)

        # Find a vintage with data
        for vintage, data in list(result.items())[:1]:
            assert 'monthly_curves' in data, f"monthly_curves not found for {vintage}"
            assert isinstance(data['monthly_curves'], list), "monthly_curves should be a list"

    def test_cumulative_curves_month_points(self, full_data):
        """Test that monthly curves have correct month points (1, 2, 3, ...)."""
        result = calculate_cumulative_curves(full_data)

        for vintage, data in result.items():
            curves = data.get('monthly_curves', [])
            if len(curves) > 0:
                # Check that months are sequential starting from 1
                for i, curve in enumerate(curves):
                    month = curve.get('month')
                    assert month == i + 1, f"Month should be {i+1}, got {month} for {vintage}"

    def test_cumulative_curves_has_cumulative_cdr(self, full_data):
        """Test that cumulative curves include cumulative_cdr."""
        result = calculate_cumulative_curves(full_data)

        for vintage, data in result.items():
            if len(data.get('monthly_curves', [])) > 0:
                for curve in data['monthly_curves']:
                    assert 'cumulative_cdr' in curve, "cumulative_cdr not found in curve"
                    assert 'cumulative_cpr' in curve, "cumulative_cpr not found in curve"

    def test_cumulative_curves_cdr_is_monotonic(self, full_data):
        """Test that cumulative CDR is monotonically increasing."""
        result = calculate_cumulative_curves(full_data)

        for vintage, data in result.items():
            if len(data.get('monthly_curves', [])) > 1:
                curves = data['monthly_curves']
                for i in range(len(curves) - 1):
                    prev_cdr = curves[i]['cumulative_cdr']
                    curr_cdr = curves[i+1]['cumulative_cdr']
                    assert curr_cdr >= prev_cdr, \
                        f"Cumulative CDR should be monotonic for {vintage}: {prev_cdr} -> {curr_cdr}"

    def test_cumulative_curves_cpr_is_monotonic(self, full_data):
        """Test that cumulative CPR is monotonically increasing."""
        result = calculate_cumulative_curves(full_data)

        for vintage, data in result.items():
            if len(data.get('monthly_curves', [])) > 1:
                curves = data['monthly_curves']
                for i in range(len(curves) - 1):
                    prev_cpr = curves[i]['cumulative_cpr']
                    curr_cpr = curves[i+1]['cumulative_cpr']
                    assert curr_cpr >= prev_cpr, \
                        f"Cumulative CPR should be monotonic for {vintage}: {prev_cpr} -> {curr_cpr}"

    def test_cumulative_curves_remaining_factor(self, full_data):
        """Test that remaining factor is calculated correctly."""
        result = calculate_cumulative_curves(full_data)

        for vintage, data in result.items():
            if len(data.get('monthly_curves', [])) > 0:
                for curve in data['monthly_curves']:
                    assert 'remaining_factor' in curve, "remaining_factor not found"
                    cdr = curve['cumulative_cdr'] / 100  # Convert to decimal
                    cpr = curve['cumulative_cpr'] / 100  # Convert to decimal
                    expected_remaining = max(1 - cdr - cpr, 0)
                    assert abs(curve['remaining_factor'] - expected_remaining) < 0.1, \
                        f"remaining_factor calculation may be incorrect"

    def test_cumulative_curves_originated_upb(self, full_data):
        """Test that originated UPB is included."""
        result = calculate_cumulative_curves(full_data)

        for vintage, data in result.items():
            assert 'originated_upb' in data, f"originated_upb not found for {vintage}"
            assert data['originated_upb'] > 0, f"originated_upb should be positive for {vintage}"

    def test_cumulative_curves_max_age_months(self, full_data):
        """Test that max_age_months is set correctly."""
        result = calculate_cumulative_curves(full_data)

        for vintage, data in result.items():
            assert 'max_age_months' in data, f"max_age_months not found for {vintage}"
            # Max age should be between 36 and 60 months (typical loan terms)
            assert 36 <= data['max_age_months'] <= 60, \
                f"max_age_months should be 36-60, got {data['max_age_months']} for {vintage}"

    def test_cumulative_curves_vintage_format(self, full_data):
        """Test that vintage keys are in correct format."""
        result = calculate_cumulative_curves(full_data)

        for vintage in result.keys():
            assert 'Q' in vintage, f"Vintage '{vintage}' should contain 'Q'"

    # =========================================================================
    # Integration Tests
    # =========================================================================

    def test_vintage_performance_matches_cumulative_curves(self, full_data):
        """Test that vintage performance and cumulative curves use same vintages."""
        vintage_perf = calculate_vintage_performance(full_data)
        cumulative = calculate_cumulative_curves(full_data)

        # Not all vintages in performance will be in cumulative (only recent 20)
        # But cumulative vintages should be a subset of performance vintages
        for vintage in cumulative.keys():
            assert vintage in vintage_perf, \
                f"Vintage {vintage} in cumulative curves but not in vintage performance"

    def test_cdr_cpr_not_both_1(self, full_data):
        """Test that CDR and CPR don't both equal 1 (all loans defaulted AND prepaid)."""
        result = calculate_vintage_performance(full_data)

        for vintage, data in result.items():
            assert not (data['cdr'] >= 0.99 and data['cpr'] >= 0.99), \
                f"CDR and CPR cannot both be ~100% for {vintage}"

    def test_cumulative_curves_final_matches_vintage_performance(self, full_data):
        """Test that final cumulative CDR/CPR values match vintage performance."""
        vintage_perf = calculate_vintage_performance(full_data)
        cumulative = calculate_cumulative_curves(full_data, vintage_perf)

        for vintage, data in cumulative.items():
            curves = data.get('monthly_curves', [])
            if len(curves) > 0:
                # Get final curve values
                final_curve = curves[-1]
                final_cdr_pct = final_curve['cumulative_cdr']
                final_cpr_pct = final_curve['cumulative_cpr']

                # Get vintage performance values
                vintage_data = vintage_perf.get(vintage, {})
                expected_cdr_pct = vintage_data.get('cdr', 0) * 100
                expected_cpr_pct = vintage_data.get('cpr', 0) * 100

                # Allow 0.5% tolerance for S-curve interpolation approximation
                assert abs(final_cdr_pct - expected_cdr_pct) < 0.5, \
                    f"Final CDR {final_cdr_pct}% doesn't match vintage {expected_cdr_pct}% for {vintage}"
                assert abs(final_cpr_pct - expected_cpr_pct) < 0.5, \
                    f"Final CPR {final_cpr_pct}% doesn't match vintage {expected_cpr_pct}% for {vintage}"

    def test_cumulative_curves_not_empty(self, full_data):
        """Test that cumulative curves are not empty (S-curve interpolation works)."""
        result = calculate_cumulative_curves(full_data)

        non_empty_count = 0
        for vintage, data in result.items():
            curves = data.get('monthly_curves', [])
            if len(curves) > 0:
                non_empty_count += 1
                # Should have at least 36 months of data
                assert len(curves) >= 36, \
                    f"Expected at least 36 months, got {len(curves)} for {vintage}"

        # All vintages should have curves now with S-curve interpolation
        assert non_empty_count == len(result), \
            f"Only {non_empty_count}/{len(result)} vintages have curves"
