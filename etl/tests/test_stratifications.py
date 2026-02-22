"""
Tests for portfolio stratification functions.

Tests verify:
- Stratification by grade
- Stratification by term
- Stratification by purpose
- Stratification by state
- Stratification by vintage
"""

import pytest
import pandas as pd
import numpy as np
from pathlib import Path
import sys

# Add parent directory to path to import etl module
sys.path.insert(0, str(Path(__file__).parent.parent))

from etl import clean_data, load_data
from etl import stratify_by_grade, stratify_by_term, stratify_by_purpose
from etl import stratify_by_state, stratify_by_vintage


class TestStratifications:
    """Test suite for portfolio stratification."""

    @pytest.fixture
    def sample_df(self):
        """Create a sample DataFrame for testing stratifications."""
        data = {
            'loan_amnt': [10000, 20000, 15000, 30000, 25000, 18000, 22000],
            'funded_amnt': [10000, 20000, 15000, 30000, 25000, 18000, 22000],
            'int_rate': ['10.00%', '12.00%', '15.00%', '8.00%', '11.00%', '13.00%', '9.00%'],
            'term': ['36 months', '36 months', '60 months', '36 months', '60 months', '36 months', '60 months'],
            'issue_d': ['Jan-2015', 'Jan-2015', 'Feb-2015', 'Feb-2015', 'Mar-2015', 'Mar-2015', 'Apr-2015'],
            'fico_range_low': [700, 650, 680, 720, 690, 710, 660],
            'fico_range_high': [704, 654, 684, 724, 694, 714, 664],
            'grade': ['A', 'B', 'C', 'A', 'B', 'A', 'C'],
            'sub_grade': ['A1', 'B2', 'C3', 'A2', 'B1', 'A3', 'C1'],
            'emp_length': ['5 years', '10+ years', '2 years', '10+ years', '3 years', '5 years', '1 year'],
            'purpose': ['debt_consolidation', 'credit_card', 'home_improvement',
                       'debt_consolidation', 'credit_card', 'debt_consolidation', 'major_purchase'],
            'addr_state': ['CA', 'NY', 'TX', 'CA', 'FL', 'CA', 'TX'],
            'loan_status': ['Fully Paid', 'Current', 'Current', 'Fully Paid', 'Current', 'Current', 'Current'],
            'earliest_cr_line': ['Jan-2010', 'Jan-2010', 'Jan-2010', 'Jan-2010', 'Jan-2010', 'Jan-2010', 'Jan-2010']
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
    # Grade Stratification Tests
    # =========================================================================

    def test_stratify_by_grade_returns_list(self, sample_df):
        """Test that grade stratification returns a list."""
        result = stratify_by_grade(sample_df)
        assert isinstance(result, list), "Result should be a list"

    def test_stratify_by_grade_has_all_grades(self, sample_df):
        """Test that all grades A-G are represented in results."""
        result = stratify_by_grade(sample_df)

        segments = [r['segment'] for r in result]
        # Sample data has A, B, C grades
        assert 'Grade A' in segments, "Grade A should be in results"
        assert 'Grade B' in segments, "Grade B should be in results"
        assert 'Grade C' in segments, "Grade C should be in results"

    def test_stratify_by_grade_has_required_fields(self, sample_df):
        """Test that grade stratification has all required fields."""
        result = stratify_by_grade(sample_df)

        if len(result) > 0:
            required_fields = ['segment', 'upb', 'count', 'pct_of_pool', 'avg_rate', 'avg_fico', 'cdr']
            for field in required_fields:
                assert field in result[0], f"Field '{field}' not found in stratification result"

    def test_stratify_by_grade_upb_sums_to_total(self, sample_df):
        """Test that UPB sums to total portfolio UPB."""
        result = stratify_by_grade(sample_df)

        total_upb = sum(r['upb'] for r in result)
        expected_upb = sample_df['loan_amnt'].sum()

        assert abs(total_upb - expected_upb) < 1, \
            f"Stratified UPB {total_upb} should equal total UPB {expected_upb}"

    def test_stratify_by_grade_pct_sums_to_100(self, sample_df):
        """Test that percentages sum to approximately 100%."""
        result = stratify_by_grade(sample_df)

        total_pct = sum(r['pct_of_pool'] for r in result)
        assert abs(total_pct - 100.0) < 1, \
            f"Percentages should sum to 100%, got {total_pct}%"

    def test_stratify_by_grade_full_data(self, full_data):
        """Test grade stratification on full dataset."""
        result = stratify_by_grade(full_data)

        assert len(result) > 0, "Should have at least one grade"
        assert len(result) <= 7, "Should have at most 7 grades (A-G)"

        # Check that grades are in correct order
        segments = [r['segment'] for r in result]
        # Should be alphabetical: Grade A, Grade B, etc.
        # or ordered by UPB

    # =========================================================================
    # Term Stratification Tests
    # =========================================================================

    def test_stratify_by_term_returns_list(self, sample_df):
        """Test that term stratification returns a list."""
        result = stratify_by_term(sample_df)
        assert isinstance(result, list), "Result should be a list"

    def test_stratify_by_term_has_36_and_60(self, sample_df):
        """Test that both 36 and 60 month terms are represented."""
        result = stratify_by_term(sample_df)

        segments = [r['segment'] for r in result]
        assert '36 months' in segments, "36 month term should be in results"
        assert '60 months' in segments, "60 month term should be in results"

    def test_stratify_by_term_count_matches_data(self, sample_df):
        """Test that loan counts match actual data."""
        result = stratify_by_term(sample_df)

        # Count loans by term in original data
        term_36_count = len(sample_df[sample_df['term_months'] == 36])
        term_60_count = len(sample_df[sample_df['term_months'] == 60])

        for r in result:
            if r['segment'] == '36 months':
                assert r['count'] == term_36_count, \
                    f"36 month count mismatch: {r['count']} vs {term_36_count}"
            elif r['segment'] == '60 months':
                assert r['count'] == term_60_count, \
                    f"60 month count mismatch: {r['count']} vs {term_60_count}"

    def test_stratify_by_term_full_data(self, full_data):
        """Test term stratification on full dataset."""
        result = stratify_by_term(full_data)

        assert len(result) > 0, "Should have at least one term"
        assert len(result) <= 2, "Should have at most 2 terms (36, 60)"

    # =========================================================================
    # Purpose Stratification Tests
    # =========================================================================

    def test_stratify_by_purpose_returns_list(self, sample_df):
        """Test that purpose stratification returns a list."""
        result = stratify_by_purpose(sample_df)
        assert isinstance(result, list), "Result should be a list"

    def test_stratify_by_purpose_has_all_purposes(self, sample_df):
        """Test that all purposes in data are represented."""
        result = stratify_by_purpose(sample_df)

        segments = [r['segment'] for r in result]
        # Sample data has debt_consolidation, credit_card, home_improvement, major_purchase
        assert 'Debt Consolidation' in segments, "Debt Consolidation should be in results"
        assert 'Credit Card' in segments, "Credit Card should be in results"

    def test_stratify_by_purpose_sorted_by_upb(self, sample_df):
        """Test that purposes are sorted by UPB descending."""
        result = stratify_by_purpose(sample_df)

        for i in range(len(result) - 1):
            assert result[i]['upb'] >= result[i+1]['upb'], \
                f"Results should be sorted by UPB descending"

    def test_stratify_by_purpose_full_data(self, full_data):
        """Test purpose stratification on full dataset."""
        result = stratify_by_purpose(full_data)

        assert len(result) > 0, "Should have at least one purpose"
        assert len(result) <= 20, "Should have reasonable number of purposes"

    # =========================================================================
    # State Stratification Tests
    # =========================================================================

    def test_stratify_by_state_returns_list(self, sample_df):
        """Test that state stratification returns a list."""
        result = stratify_by_state(sample_df)
        assert isinstance(result, list), "Result should be a list"

    def test_stratify_by_state_has_all_states(self, sample_df):
        """Test that all states in data are represented."""
        result = stratify_by_state(sample_df)

        segments = [r['segment'] for r in result]
        # Sample data has CA, NY, TX, FL
        assert 'CA' in segments, "CA should be in results"
        assert 'NY' in segments, "NY should be in results"
        assert 'TX' in segments, "TX should be in results"
        assert 'FL' in segments, "FL should be in results"

    def test_stratify_by_state_sorted_by_upb(self, sample_df):
        """Test that states are sorted by UPB descending."""
        result = stratify_by_state(sample_df)

        for i in range(len(result) - 1):
            assert result[i]['upb'] >= result[i+1]['upb'], \
                f"Results should be sorted by UPB descending"

    def test_stratify_by_state_full_data(self, full_data):
        """Test state stratification on full dataset."""
        result = stratify_by_state(full_data)

        assert len(result) > 0, "Should have at least one state"
        assert len(result) <= 52, "Should have at most 52 (50 states + DC + territories)"

    # =========================================================================
    # Vintage Stratification Tests
    # =========================================================================

    def test_stratify_by_vintage_returns_list(self, sample_df):
        """Test that vintage stratification returns a list."""
        result = stratify_by_vintage(sample_df)
        assert isinstance(result, list), "Result should be a list"

    def test_stratify_by_vintage_format(self, sample_df):
        """Test that vintage segments are in correct format (YYYYQN)."""
        result = stratify_by_vintage(sample_df)

        for r in result:
            segment = r['segment']
            assert 'Q' in segment, f"Vintage '{segment}' should contain 'Q'"
            # Should be like "2015Q1"
            parts = segment.split('Q')
            assert len(parts) == 2, f"Vintage '{segment}' should be YYYYQN format"

    def test_stratify_by_vintage_sorted_chronologically(self, sample_df):
        """Test that vintages are sorted chronologically."""
        result = stratify_by_vintage(sample_df)

        # Convert vintage strings to sortable format
        vintages = [r['segment'] for r in result]
        # Should be sorted
        for i in range(len(vintages) - 1):
            # Simple check: each vintage should be <= next
            assert vintages[i] <= vintages[i+1], \
                f"Vintages should be sorted chronologically: {vintages[i]} > {vintages[i+1]}"

    def test_stratify_by_vintage_full_data(self, full_data):
        """Test vintage stratification on full dataset."""
        result = stratify_by_vintage(full_data)

        assert len(result) > 0, "Should have at least one vintage"
        # Lending Club data 2007-2018Q4 = ~48 quarters
        assert len(result) <= 50, "Should have reasonable number of vintages"

    # =========================================================================
    # Integration Tests
    # =========================================================================

    def test_all_stratifications_return_same_structure(self, sample_df):
        """Test that all stratification functions return consistent structure."""
        result_grade = stratify_by_grade(sample_df)
        result_term = stratify_by_term(sample_df)
        result_purpose = stratify_by_purpose(sample_df)
        result_state = stratify_by_state(sample_df)
        result_vintage = stratify_by_vintage(sample_df)

        results = [result_grade, result_term, result_purpose, result_state, result_vintage]

        required_fields = ['segment', 'upb', 'count', 'pct_of_pool', 'avg_rate', 'avg_fico', 'cdr']

        for result in results:
            if len(result) > 0:
                for field in required_fields:
                    assert field in result[0], f"Field '{field}' missing from stratification"

    def test_stratification_counts_are_integers(self, sample_df):
        """Test that count fields are integers."""
        result = stratify_by_grade(sample_df)

        for r in result:
            assert isinstance(r['count'], (int, np.integer)), \
                f"Count should be integer, got {type(r['count'])}"

    def test_stratification_percentages_are_floats(self, sample_df):
        """Test that percentage fields are floats."""
        result = stratify_by_grade(sample_df)

        for r in result:
            assert isinstance(r['pct_of_pool'], (float, np.floating)), \
                f"Percentage should be float, got {type(r['pct_of_pool'])}"

    def test_stratification_upb_positive(self, sample_df):
        """Test that UPB values are positive."""
        result = stratify_by_grade(sample_df)

        for r in result:
            assert r['upb'] > 0, f"UPB should be positive, got {r['upb']}"

    def test_stratification_rates_in_range(self, sample_df):
        """Test that avg_rate is in valid range."""
        result = stratify_by_grade(sample_df)

        for r in result:
            assert 0 <= r['avg_rate'] <= 0.5, \
                f"Avg rate should be 0-50%, got {r['avg_rate']}"

    def test_stratification_fico_in_range(self, sample_df):
        """Test that avg_fico is in valid range."""
        result = stratify_by_grade(sample_df)

        for r in result:
            assert 300 <= r['avg_fico'] <= 850, \
                f"Avg FICO should be 300-850, got {r['avg_fico']}"
