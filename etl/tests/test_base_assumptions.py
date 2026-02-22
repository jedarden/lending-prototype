"""
Tests for base assumptions computation functions.

Tests verify:
- Lifetime to annual rate conversion
- Pool-level CDR/CPR calculation
- Loss severity calculation
- WAC/WAM calculation for base assumptions
- By-vintage breakdown
"""

import pytest
import pandas as pd
import numpy as np
from pathlib import Path
import sys

# Add parent directory to path to import etl module
sys.path.insert(0, str(Path(__file__).parent.parent))

from etl import (
    clean_data, load_data, compute_base_assumptions,
    lifetime_to_annual_rate, calculate_base_assumptions
)


class TestBaseAssumptions:
    """Test suite for base assumptions computation."""

    @pytest.fixture
    def sample_df(self):
        """Create a sample DataFrame for testing base assumptions."""
        data = {
            'loan_amnt': [10000, 20000, 15000, 30000, 25000],
            'funded_amnt': [10000, 20000, 15000, 30000, 25000],
            'int_rate': [0.10, 0.12, 0.15, 0.08, 0.11],
            'int_rate_decimal': [0.10, 0.12, 0.15, 0.08, 0.11],
            'term': ['36 months', '36 months', '60 months', '36 months', '60 months'],
            'issue_d': ['Jan-2015', 'Jan-2015', 'Feb-2015', 'Feb-2015', 'Mar-2015'],
            'fico_range_low': [700, 650, 680, 720, 690],
            'fico_range_high': [704, 654, 684, 724, 694],
            'grade': ['A', 'B', 'C', 'A', 'B'],
            'loan_status': ['Fully Paid', 'Charged Off', 'Current', 'Fully Paid', 'Current'],
            'is_default': [False, True, False, False, False],
            'is_prepaid': [True, False, False, True, False],
            'total_rec_prncp': [10000, 5000, 0, 30000, 0],
            'earliest_cr_line': ['Jan-2010', 'Jan-2010', 'Jan-2010', 'Jan-2010', 'Jan-2010'],
            'avg_fico': [702, 652, 682, 722, 692]
        }
        df = pd.DataFrame(data)
        return clean_data(df)

    @pytest.fixture
    def full_data(self):
        """Load full dataset for integration tests."""
        df = load_data()
        return clean_data(df)

    # =========================================================================
    # Lifetime to Annual Rate Conversion Tests
    # =========================================================================

    def test_lifetime_to_annual_rate_zero_lifetime(self):
        """Test annual rate conversion with zero lifetime rate."""
        result = lifetime_to_annual_rate(0.0, 3.0)
        assert result == 0.0, "Zero lifetime rate should give zero annual rate"

    def test_lifetime_to_annual_rate_full_lifetime(self):
        """Test annual rate conversion with 100% lifetime rate."""
        result = lifetime_to_annual_rate(1.0, 3.0)
        assert result == 1.0, "100% lifetime rate should give 100% annual rate"

    def test_lifetime_to_annual_rate_negative_lifetime(self):
        """Test annual rate conversion with negative lifetime rate."""
        result = lifetime_to_annual_rate(-0.1, 3.0)
        assert result == 0.0, "Negative lifetime rate should give zero annual rate"

    def test_lifetime_to_annual_rate_zero_years(self):
        """Test annual rate conversion with zero years."""
        result = lifetime_to_annual_rate(0.15, 0.0)
        assert result == 0.0, "Zero years should give zero annual rate"

    def test_lifetime_to_annual_rate_typical_case(self):
        """Test annual rate conversion with typical values."""
        # 15% lifetime CDR over 3 years → ~5.4% annual
        result = lifetime_to_annual_rate(0.15, 3.0)
        expected = 1 - (1 - 0.15) ** (1/3)
        assert abs(result - expected) < 0.001, \
            f"Expected ~{expected:.4f}, got {result:.4f}"

    def test_lifetime_to_annual_rate_10_percent_5_years(self):
        """Test: 10% lifetime over 5 years."""
        result = lifetime_to_annual_rate(0.10, 5.0)
        expected = 1 - (1 - 0.10) ** (1/5)
        assert abs(result - expected) < 0.001, \
            f"Expected ~{expected:.4f}, got {result:.4f}"

    def test_lifetime_to_annual_rate_20_percent_4_years(self):
        """Test: 20% lifetime over 4 years."""
        result = lifetime_to_annual_rate(0.20, 4.0)
        expected = 1 - (1 - 0.20) ** (1/4)
        assert abs(result - expected) < 0.001, \
            f"Expected ~{expected:.4f}, got {result:.4f}"

    # =========================================================================
    # Base Assumptions Structure Tests
    # =========================================================================

    def test_base_assumptions_returns_dict(self, sample_df):
        """Test that base assumptions returns a dictionary."""
        result = compute_base_assumptions(sample_df)
        assert isinstance(result, dict), "Result should be a dictionary"

    def test_base_assumptions_has_required_fields(self, sample_df):
        """Test that base assumptions has all required fields."""
        result = compute_base_assumptions(sample_df)

        required_fields = [
            'pool_cdr_lifetime', 'pool_cpr_lifetime',
            'pool_cdr_annual', 'pool_cpr_annual',
            'loss_severity', 'wac', 'wam', 'avg_term_years',
            'by_vintage'
        ]

        for field in required_fields:
            assert field in result, f"Required field '{field}' not found"

    def test_base_assumptions_by_vintage_is_list(self, sample_df):
        """Test that by_vintage is a list."""
        result = compute_base_assumptions(sample_df)
        assert isinstance(result['by_vintage'], list), "by_vintage should be a list"

    # =========================================================================
    # Pool-Level Metrics Tests
    # =========================================================================

    def test_pool_cdr_lifetime_calculation(self, sample_df):
        """Test pool-level lifetime CDR calculation."""
        result = compute_base_assumptions(sample_df)

        # Total funded: 100000
        # Defaulted: 20000
        # CDR = 20000 / 100000 = 0.20
        expected_cdr = 0.20
        assert abs(result['pool_cdr_lifetime'] - expected_cdr) < 0.01, \
            f"Expected CDR ~{expected_cdr}, got {result['pool_cdr_lifetime']}"

    def test_pool_cpr_lifetime_calculation(self, sample_df):
        """Test pool-level lifetime CPR calculation."""
        result = compute_base_assumptions(sample_df)

        # Total funded: 100000
        # Prepaid: 40000 (10000 + 30000)
        # CPR = 40000 / 100000 = 0.40
        expected_cpr = 0.40
        assert abs(result['pool_cpr_lifetime'] - expected_cpr) < 0.01, \
            f"Expected CPR ~{expected_cpr}, got {result['pool_cpr_lifetime']}"

    def test_pool_cdr_annual_calculation(self, sample_df):
        """Test pool-level annual CDR calculation."""
        result = compute_base_assumptions(sample_df)

        # CDR annual should be derived from lifetime
        assert 'pool_cdr_annual' in result, "pool_cdr_annual not found"
        assert result['pool_cdr_annual'] >= 0, "pool_cdr_annual should be non-negative"
        assert result['pool_cdr_annual'] <= result['pool_cdr_lifetime'] or result['pool_cdr_lifetime'] == 0, \
            "Annual CDR should generally be less than lifetime CDR"

    def test_pool_cpr_annual_calculation(self, sample_df):
        """Test pool-level annual CPR calculation."""
        result = compute_base_assumptions(sample_df)

        assert 'pool_cpr_annual' in result, "pool_cpr_annual not found"
        assert result['pool_cpr_annual'] >= 0, "pool_cpr_annual should be non-negative"

    def test_loss_severity_calculation(self):
        """Test loss severity calculation."""
        # Create data with charged off loans
        data = {
            'loan_amnt': [10000, 20000],
            'funded_amnt': [10000, 20000],
            'int_rate': [0.10, 0.12],
            'int_rate_decimal': [0.10, 0.12],
            'term': ['36 months', '36 months'],
            'issue_d': ['Jan-2015', 'Jan-2015'],
            'fico_range_low': [700, 650],
            'fico_range_high': [704, 654],
            'grade': ['A', 'B'],
            'loan_status': ['Charged Off', 'Charged Off'],
            'is_default': [True, True],
            'is_prepaid': [False, False],
            'total_rec_prncp': [3000, 8000],  # Recovered 30% and 40%
            'earliest_cr_line': ['Jan-2010', 'Jan-2010'],
            'avg_fico': [702, 652]
        }
        df = clean_data(pd.DataFrame(data))
        result = compute_base_assumptions(df)

        # Severity should be 1 - recovery rate
        # Average recovery: (3000+8000) / 30000 = 36.7%
        # Severity = 1 - 0.367 = 0.633
        assert 0 <= result['loss_severity'] <= 1, "Loss severity should be 0-100%"
        assert result['loss_severity'] > 0, "Loss severity should be positive for charged off loans"

    def test_wac_calculation(self, sample_df):
        """Test WAC calculation in base assumptions."""
        result = compute_base_assumptions(sample_df)

        assert 'wac' in result, "WAC not found"
        assert 0 <= result['wac'] <= 0.5, "WAC should be 0-50%"

    def test_wam_calculation(self, sample_df):
        """Test WAM calculation in base assumptions."""
        result = compute_base_assumptions(sample_df)

        assert 'wam' in result, "WAM not found"
        assert result['wam'] > 0, "WAM should be positive"
        assert result['wam'] <= 60, "WAM should not exceed max term (60 months)"

    def test_avg_term_years_calculation(self, sample_df):
        """Test average term years calculation."""
        result = compute_base_assumptions(sample_df)

        assert 'avg_term_years' in result, "avg_term_years not found"
        assert result['avg_term_years'] > 0, "avg_term_years should be positive"
        assert result['avg_term_years'] <= 5, "avg_term_years should not exceed 5 years"

    # =========================================================================
    # By-Vintage Breakdown Tests
    # =========================================================================

    def test_by_vintage_has_all_vintages(self, sample_df):
        """Test that by_vintage includes all vintages from data."""
        result = compute_base_assumptions(sample_df)

        # Should have at least one vintage
        assert len(result['by_vintage']) > 0, "by_vintage should not be empty"

    def test_by_vintage_fields(self, sample_df):
        """Test that by_vintage entries have all required fields."""
        result = compute_base_assumptions(sample_df)

        if len(result['by_vintage']) > 0:
            required_fields = ['vintage', 'upb', 'cdr_lifetime', 'cpr_lifetime',
                             'cdr_annual', 'cpr_annual', 'wac', 'wam']
            for vintage_data in result['by_vintage']:
                for field in required_fields:
                    assert field in vintage_data, f"Field '{field}' not found in vintage data"

    def test_by_vintage_sorted(self, sample_df):
        """Test that by_vintage is sorted by vintage."""
        result = compute_base_assumptions(sample_df)

        vintages = [v['vintage'] for v in result['by_vintage']]
        for i in range(len(vintages) - 1):
            assert vintages[i] <= vintages[i+1], "Vintages should be sorted"

    def test_by_vintage_cdr_cpr_in_range(self, sample_df):
        """Test that by_vintage CDR/CPR are in valid range."""
        result = compute_base_assumptions(sample_df)

        for vintage_data in result['by_vintage']:
            assert 0 <= vintage_data['cdr_lifetime'] <= 1, \
                f"CDR lifetime should be 0-100% for {vintage_data['vintage']}"
            assert 0 <= vintage_data['cpr_lifetime'] <= 1, \
                f"CPR lifetime should be 0-100% for {vintage_data['vintage']}"
            assert 0 <= vintage_data['cdr_annual'] <= 1, \
                f"CDR annual should be 0-100% for {vintage_data['vintage']}"
            assert 0 <= vintage_data['cpr_annual'] <= 1, \
                f"CPR annual should be 0-100% for {vintage_data['vintage']}"

    # =========================================================================
    # Alias Tests
    # =========================================================================

    def test_pool_cdr_alias(self, sample_df):
        """Test that pool_cdr is an alias for pool_cdr_annual."""
        result = compute_base_assumptions(sample_df)

        assert 'pool_cdr' in result, "pool_cdr alias not found"
        assert result['pool_cdr'] == result['pool_cdr_annual'], \
            "pool_cdr should equal pool_cdr_annual"

    def test_pool_cpr_alias(self, sample_df):
        """Test that pool_cpr is an alias for pool_cpr_annual."""
        result = compute_base_assumptions(sample_df)

        assert 'pool_cpr' in result, "pool_cpr alias not found"
        assert result['pool_cpr'] == result['pool_cpr_annual'], \
            "pool_cpr should equal pool_cpr_annual"

    # =========================================================================
    # Backward Compatibility Tests
    # =========================================================================

    def test_calculate_base_assumptions_wrapper(self, sample_df):
        """Test that calculate_base_assumptions is a valid wrapper."""
        result1 = compute_base_assumptions(sample_df)
        result2 = calculate_base_assumptions(sample_df, {})

        # Both should return the same structure
        assert set(result1.keys()) == set(result2.keys()), \
            "Wrapper should return same keys as compute_base_assumptions"

    # =========================================================================
    # Full Dataset Tests
    # =========================================================================

    def test_base_assumptions_full_data(self, full_data):
        """Test base assumptions on full dataset."""
        result = compute_base_assumptions(full_data)

        assert 'pool_cdr_lifetime' in result
        assert 'pool_cpr_lifetime' in result
        assert 'pool_cdr_annual' in result
        assert 'pool_cpr_annual' in result
        assert 'loss_severity' in result
        assert 'wac' in result
        assert 'wam' in result
        assert 'avg_term_years' in result
        assert 'by_vintage' in result

    def test_base_assumptions_full_data_reasonable_values(self, full_data):
        """Test that full dataset base assumptions are reasonable."""
        result = compute_base_assumptions(full_data)

        assert 0 <= result['pool_cdr_lifetime'] <= 0.5, \
            "Pool CDR lifetime should be 0-50%"
        assert 0 <= result['pool_cpr_lifetime'] <= 1, \
            "Pool CPR lifetime should be 0-100%"
        assert 0 <= result['pool_cdr_annual'] <= 0.3, \
            "Pool CDR annual should be 0-30%"
        assert 0 <= result['pool_cpr_annual'] <= 0.5, \
            "Pool CPR annual should be 0-50%"
        assert 0 <= result['loss_severity'] <= 1, \
            "Loss severity should be 0-100%"
        assert 0.05 <= result['wac'] <= 0.35, \
            "WAC should be 5-35%"
        assert 12 <= result['wam'] <= 60, \
            "WAM should be 12-60 months"
        assert 1 <= result['avg_term_years'] <= 5, \
            "Avg term years should be 1-5 years"
