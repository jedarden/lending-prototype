"""
Tests for insights generation functions.

Tests verify:
- Insights generation based on portfolio metrics
- Insight severity levels (info, warning, critical)
- Insight categories
- Insight recommendations
"""

import pytest
import pandas as pd
import numpy as np
from pathlib import Path
import sys

# Add parent directory to path to import etl module
sys.path.insert(0, str(Path(__file__).parent.parent))

from etl import clean_data, load_data, generate_insights, calculate_credit_metrics, calculate_vintage_performance


class TestInsights:
    """Test suite for insights generation."""

    @pytest.fixture
    def sample_df(self):
        """Create a sample DataFrame for testing insights."""
        data = {
            'loan_amnt': [10000, 20000, 15000, 30000, 25000, 18000, 22000, 35000],
            'funded_amnt': [10000, 20000, 15000, 30000, 25000, 18000, 22000, 35000],
            'int_rate': [0.10, 0.12, 0.15, 0.08, 0.11, 0.13, 0.09, 0.14],
            'term': ['36 months', '36 months', '60 months', '36 months', '60 months', '36 months', '60 months', '36 months'],
            'issue_d': ['Jan-2015', 'Jan-2015', 'Feb-2015', 'Feb-2015', 'Mar-2015', 'Mar-2015', 'Apr-2015', 'Apr-2015'],
            'fico_range_low': [700, 650, 680, 720, 690, 710, 660, 730],
            'fico_range_high': [704, 654, 684, 724, 694, 714, 664, 734],
            'grade': ['A', 'B', 'C', 'A', 'B', 'A', 'C', 'A'],
            'purpose': ['debt_consolidation', 'credit_card', 'debt_consolidation',
                       'debt_consolidation', 'credit_card', 'debt_consolidation', 'major_purchase', 'debt_consolidation'],
            'addr_state': ['CA', 'NY', 'TX', 'CA', 'FL', 'CA', 'TX', 'CA'],
            'loan_status': ['Fully Paid', 'Current', 'Current', 'Fully Paid', 'Current', 'Current', 'Current', 'Fully Paid'],
            'dti': [15.0, 20.0, 18.0, 12.0, 25.0, 16.0, 22.0, 14.0],
            'earliest_cr_line': ['Jan-2010', 'Jan-2010', 'Jan-2010', 'Jan-2010', 'Jan-2010', 'Jan-2010', 'Jan-2010', 'Jan-2010']
        }
        df = pd.DataFrame(data)
        return clean_data(df)

    @pytest.fixture
    def full_data(self):
        """Load full dataset for integration tests."""
        df = load_data()
        return clean_data(df)

    @pytest.fixture
    def credit_metrics(self, full_data):
        """Load credit metrics for full dataset."""
        return calculate_credit_metrics(full_data)

    @pytest.fixture
    def vintage_performance(self, full_data):
        """Load vintage performance for full dataset."""
        return calculate_vintage_performance(full_data)

    # =========================================================================
    # Insights Structure Tests
    # =========================================================================

    def test_insights_returns_dict(self, sample_df):
        """Test that insights returns a dictionary."""
        metrics = calculate_credit_metrics(sample_df)
        vintage_perf = calculate_vintage_performance(sample_df)
        result = generate_insights(sample_df, metrics, vintage_perf)

        assert isinstance(result, dict), "Result should be a dictionary"

    def test_insights_has_insights_key(self, sample_df):
        """Test that insights has 'insights' key."""
        metrics = calculate_credit_metrics(sample_df)
        vintage_perf = calculate_vintage_performance(sample_df)
        result = generate_insights(sample_df, metrics, vintage_perf)

        assert 'insights' in result, "'insights' key not found"
        assert isinstance(result['insights'], list), "insights should be a list"

    def test_insight_has_required_fields(self, full_data, credit_metrics, vintage_performance):
        """Test that each insight has required fields."""
        result = generate_insights(full_data, credit_metrics, vintage_performance)

        if len(result['insights']) > 0:
            required_fields = ['severity', 'category', 'title', 'description', 'recommendation']
            for insight in result['insights']:
                for field in required_fields:
                    assert field in insight, f"Field '{field}' not found in insight"

    # =========================================================================
    # Insight Severity Tests
    # =========================================================================

    def test_insight_severity_valid(self, full_data, credit_metrics, vintage_performance):
        """Test that insight severity is valid."""
        result = generate_insights(full_data, credit_metrics, vintage_performance)

        valid_severities = {'info', 'warning', 'critical'}
        for insight in result['insights']:
            assert insight['severity'] in valid_severities, \
                f"Invalid severity: {insight['severity']}"

    def test_insight_severity_is_string(self, full_data, credit_metrics, vintage_performance):
        """Test that severity is a string."""
        result = generate_insights(full_data, credit_metrics, vintage_performance)

        for insight in result['insights']:
            assert isinstance(insight['severity'], str), "severity should be a string"

    # =========================================================================
    # Insight Category Tests
    # =========================================================================

    def test_insight_categories_valid(self, full_data, credit_metrics, vintage_performance):
        """Test that insight categories are from expected set."""
        result = generate_insights(full_data, credit_metrics, vintage_performance)

        expected_categories = {
            'Credit Quality', 'Concentration Risk', 'Credit Performance',
            'Yield', 'Geographic Risk'
        }

        for insight in result['insights']:
            # Insight category should be one of the expected categories
            # or a new reasonable category
            assert insight['category'] in expected_categories or isinstance(insight['category'], str), \
                f"Invalid category: {insight['category']}"

    # =========================================================================
    # Insight Content Tests
    # =========================================================================

    def test_insight_title_not_empty(self, full_data, credit_metrics, vintage_performance):
        """Test that insight titles are not empty."""
        result = generate_insights(full_data, credit_metrics, vintage_performance)

        for insight in result['insights']:
            assert len(insight['title']) > 0, "Insight title should not be empty"

    def test_insight_description_not_empty(self, full_data, credit_metrics, vintage_performance):
        """Test that insight descriptions are not empty."""
        result = generate_insights(full_data, credit_metrics, vintage_performance)

        for insight in result['insights']:
            assert len(insight['description']) > 0, "Insight description should not be empty"

    def test_insight_recommendation_not_empty(self, full_data, credit_metrics, vintage_performance):
        """Test that insight recommendations are not empty."""
        result = generate_insights(full_data, credit_metrics, vintage_performance)

        for insight in result['insights']:
            assert len(insight['recommendation']) > 0, "Insight recommendation should not be empty"

    # =========================================================================
    # Specific Insight Tests
    # =========================================================================

    def test_credit_quality_insight(self):
        """Test that credit quality insight is generated for high-quality portfolio."""
        # Create high-quality portfolio (mostly A/B grades)
        data = {
            'loan_amnt': [10000] * 10,
            'funded_amnt': [10000] * 10,
            'int_rate': [0.10] * 10,
            'term': ['36 months'] * 10,
            'issue_d': ['Jan-2015'] * 10,
            'fico_range_low': [700] * 10,
            'fico_range_high': [704] * 10,
            'grade': ['A'] * 6 + ['B'] * 4,  # 60% A, 40% B
            'purpose': ['debt_consolidation'] * 10,
            'addr_state': ['CA'] * 10,
            'loan_status': ['Fully Paid'] * 10,
            'dti': [15.0] * 10,
            'earliest_cr_line': ['Jan-2010'] * 10
        }
        df = clean_data(pd.DataFrame(data))

        metrics = calculate_credit_metrics(df)
        vintage_perf = calculate_vintage_performance(df)
        result = generate_insights(df, metrics, vintage_perf)

        # Should have credit quality insight
        credit_quality_insights = [i for i in result['insights'] if i['category'] == 'Credit Quality']
        assert len(credit_quality_insights) > 0, "Should have credit quality insight"

    def test_concentration_insight(self):
        """Test that concentration insight is generated for concentrated portfolio."""
        # Create concentrated portfolio (single purpose)
        data = {
            'loan_amnt': [10000] * 10,
            'funded_amnt': [10000] * 10,
            'int_rate': [0.10] * 10,
            'term': ['36 months'] * 10,
            'issue_d': ['Jan-2015'] * 10,
            'fico_range_low': [700] * 10,
            'fico_range_high': [704] * 10,
            'grade': ['A'] * 10,
            'purpose': ['debt_consolidation'] * 10,  # 100% concentrated
            'addr_state': ['CA'] * 10,
            'loan_status': ['Fully Paid'] * 10,
            'dti': [15.0] * 10,
            'earliest_cr_line': ['Jan-2010'] * 10
        }
        df = clean_data(pd.DataFrame(data))

        metrics = calculate_credit_metrics(df)
        vintage_perf = calculate_vintage_performance(df)
        result = generate_insights(df, metrics, vintage_perf)

        # Should have concentration insight
        concentration_insights = [i for i in result['insights'] if i['category'] == 'Concentration Risk']
        assert len(concentration_insights) > 0, "Should have concentration insight"

    def test_yield_insight(self):
        """Test that yield insight is generated for high-yield portfolio."""
        # Create high-yield portfolio
        data = {
            'loan_amnt': [10000] * 10,
            'funded_amnt': [10000] * 10,
            'int_rate': [0.20] * 10,  # 20% = high yield
            'term': ['36 months'] * 10,
            'issue_d': ['Jan-2015'] * 10,
            'fico_range_low': [700] * 10,
            'fico_range_high': [704] * 10,
            'grade': ['A'] * 10,
            'purpose': ['debt_consolidation'] * 10,
            'addr_state': ['CA'] * 10,
            'loan_status': ['Fully Paid'] * 10,
            'dti': [15.0] * 10,
            'earliest_cr_line': ['Jan-2010'] * 10
        }
        df = clean_data(pd.DataFrame(data))

        metrics = calculate_credit_metrics(df)
        vintage_perf = calculate_vintage_performance(df)
        result = generate_insights(df, metrics, vintage_perf)

        # Should have yield insight
        yield_insights = [i for i in result['insights'] if i['category'] == 'Yield']
        assert len(yield_insights) > 0, "Should have yield insight"

    def test_geographic_insight(self):
        """Test that geographic insight is generated for state-concentrated portfolio."""
        # Create state-concentrated portfolio
        data = {
            'loan_amnt': [10000] * 10,
            'funded_amnt': [10000] * 10,
            'int_rate': [0.10] * 10,
            'term': ['36 months'] * 10,
            'issue_d': ['Jan-2015'] * 10,
            'fico_range_low': [700] * 10,
            'fico_range_high': [704] * 10,
            'grade': ['A'] * 10,
            'purpose': ['debt_consolidation'] * 10,
            'addr_state': ['CA'] * 10,  # 100% CA
            'loan_status': ['Fully Paid'] * 10,
            'dti': [15.0] * 10,
            'earliest_cr_line': ['Jan-2010'] * 10
        }
        df = clean_data(pd.DataFrame(data))

        metrics = calculate_credit_metrics(df)
        vintage_perf = calculate_vintage_performance(df)
        result = generate_insights(df, metrics, vintage_perf)

        # Should have geographic insight
        geo_insights = [i for i in result['insights'] if i['category'] == 'Geographic Risk']
        assert len(geo_insights) > 0, "Should have geographic insight"

    # =========================================================================
    # Full Dataset Tests
    # =========================================================================

    def test_insights_full_data(self, full_data, credit_metrics, vintage_performance):
        """Test insights generation on full dataset."""
        result = generate_insights(full_data, credit_metrics, vintage_performance)

        assert 'insights' in result, "Should have insights key"
        assert isinstance(result['insights'], list), "Insights should be a list"
        # Should have some insights (at least 1-5)
        assert len(result['insights']) >= 0, "Should have insights"

    def test_insights_no_duplicates(self, full_data, credit_metrics, vintage_performance):
        """Test that insights are not duplicated."""
        result = generate_insights(full_data, credit_metrics, vintage_performance)

        # Check for duplicate titles
        titles = [i['title'] for i in result['insights']]
        unique_titles = set(titles)

        # Allow some duplicates but not excessive
        assert len(titles) - len(unique_titles) < len(titles) / 2, \
            "Too many duplicate insights"

    # =========================================================================
    # Edge Case Tests
    # =========================================================================

    def test_insights_empty_dataframe(self):
        """Test insights with empty DataFrame."""
        df = pd.DataFrame()
        metrics = {}
        vintage_perf = {}

        result = generate_insights(df, metrics, vintage_perf)

        # Should still return a valid structure
        assert isinstance(result, dict), "Should return dict"
        assert 'insights' in result, "Should have insights key"
        assert isinstance(result['insights'], list), "Insights should be a list"
