"""
Tests for credit metrics calculation functions.

Tests verify:
- WAC (Weighted Average Coupon) calculation
- WAM (Weighted Average Maturity) calculation
- WALA (Weighted Average Loan Age) calculation
- Average FICO calculation
- Average DTI calculation
- Average loan size calculation
"""

import pytest
import pandas as pd
import numpy as np
from pathlib import Path
import sys

# Add parent directory to path to import etl module
sys.path.insert(0, str(Path(__file__).parent.parent))

from etl import clean_data, load_data, calculate_credit_metrics


class TestCreditMetrics:
    """Test suite for credit metrics calculation."""

    @pytest.fixture
    def sample_df(self):
        """Create a sample DataFrame for testing credit metrics."""
        data = {
            'loan_amnt': [10000, 20000, 15000, 30000, 25000],
            'funded_amnt': [10000, 20000, 15000, 30000, 25000],
            'int_rate': [10.0, 12.0, 15.0, 8.0, 11.0],  # Percentage values (like real data)
            'term': ['36 months', '36 months', '60 months', '36 months', '60 months'],
            'issue_d': ['Jan-2015', 'Feb-2015', 'Mar-2015', 'Apr-2015', 'May-2015'],
            'fico_range_low': [700, 650, 680, 720, 690],
            'fico_range_high': [704, 654, 684, 724, 694],
            'dti': [15.0, 20.0, 18.0, 12.0, 25.0],
            'grade': ['A', 'B', 'C', 'A', 'B'],
            'loan_status': ['Fully Paid', 'Current', 'Current', 'Fully Paid', 'Current'],
            'earliest_cr_line': ['Jan-2010', 'Jan-2010', 'Jan-2010', 'Jan-2010', 'Jan-2010'],
            'emp_length': ['10+ years', '5 years', '2 years', '10+ years', '3 years'],
            'revol_util': [30.0, 45.0, 50.0, 25.0, 60.0],
            'total_acc': [15, 20, 18, 22, 17],
            'inq_last_6mths': [0, 1, 2, 0, 3],
            'annual_inc': [50000, 60000, 45000, 80000, 55000]
        }
        df = pd.DataFrame(data)
        return clean_data(df)

    @pytest.fixture
    def full_data(self):
        """Load full dataset for integration tests."""
        df = load_data()
        return clean_data(df)

    def test_wac_calculation(self, sample_df):
        """Test Weighted Average Coupon (WAC) calculation."""
        metrics = calculate_credit_metrics(sample_df)

        # WAC should be weighted by funded_amnt
        # Manual calculation:
        # (10000*0.10 + 20000*0.12 + 15000*0.15 + 30000*0.08 + 25000*0.11) / 100000
        # = (1000 + 2400 + 2250 + 2400 + 2750) / 100000 = 10800 / 100000 = 0.108
        expected_wac = 0.108
        assert abs(metrics['wac'] - expected_wac) < 0.001, \
            f"Expected WAC ~{expected_wac}, got {metrics['wac']}"

    def test_wac_exists(self, full_data):
        """Test that WAC is calculated for full dataset."""
        metrics = calculate_credit_metrics(full_data)
        assert 'wac' in metrics, "WAC not in metrics"
        assert metrics['wac'] > 0, "WAC should be positive"
        assert metrics['wac'] < 0.5, "WAC should be reasonable (< 50%)"

    def test_wam_calculation(self, sample_df):
        """Test Weighted Average Maturity (WAM) calculation."""
        metrics = calculate_credit_metrics(sample_df)

        # WAM should be weighted remaining term in months
        # All loans originated in 2015, as_of would be later
        # The remaining term calculation depends on the as_of date
        assert 'wam' in metrics, "WAM not in metrics"
        assert metrics['wam'] > 0, "WAM should be positive"
        assert metrics['wam'] <= 60, "WAM should not exceed max term (60 months)"

    def test_wam_exists(self, full_data):
        """Test that WAM is calculated for full dataset."""
        metrics = calculate_credit_metrics(full_data)
        assert 'wam' in metrics, "WAM not in metrics"
        assert metrics['wam'] > 0, "WAM should be positive"
        assert metrics['wam'] <= 60, "WAM should not exceed max term"

    def test_wala_calculation(self, sample_df):
        """Test Weighted Average Loan Age (WALA) calculation."""
        metrics = calculate_credit_metrics(sample_df)

        # WALA should be weighted loan age in months
        assert 'wala' in metrics, "WALA not in metrics"
        assert metrics['wala'] >= 0, "WALA should be non-negative"

    def test_wala_exists(self, full_data):
        """Test that WALA is calculated for full dataset."""
        metrics = calculate_credit_metrics(full_data)
        assert 'wala' in metrics, "WALA not in metrics"
        assert metrics['wala'] >= 0, "WALA should be non-negative"
        assert metrics['wala'] <= 120, "WALA should be reasonable (< 120 months)"

    def test_avg_fico_calculation(self, sample_df):
        """Test average FICO calculation."""
        metrics = calculate_credit_metrics(sample_df)

        # FICO should be weighted by funded_amnt
        # Midpoints: 702, 652, 682, 722, 692
        # (10000*702 + 20000*652 + 15000*682 + 30000*722 + 25000*692) / 100000
        expected_fico = 691.6
        assert abs(metrics['avg_fico'] - expected_fico) < 1, \
            f"Expected avg_fico ~{expected_fico}, got {metrics['avg_fico']}"

    def test_avg_fico_exists(self, full_data):
        """Test that avg_fico is calculated for full dataset."""
        metrics = calculate_credit_metrics(full_data)
        assert 'avg_fico' in metrics, "avg_fico not in metrics"
        assert 300 <= metrics['avg_fico'] <= 850, "avg_fico should be in valid FICO range"

    def test_avg_dti_calculation(self, sample_df):
        """Test average DTI calculation."""
        metrics = calculate_credit_metrics(sample_df)

        # DTI should be weighted by funded_amnt
        # (10000*15 + 20000*20 + 15000*18 + 30000*12 + 25000*25) / 100000
        # = (150000 + 400000 + 270000 + 360000 + 625000) / 100000 = 18.05
        expected_dti = 18.05
        assert abs(metrics['avg_dti'] - expected_dti) < 0.5, \
            f"Expected avg_dti ~{expected_dti}, got {metrics['avg_dti']}"

    def test_avg_dti_exists(self, full_data):
        """Test that avg_dti is calculated for full dataset."""
        metrics = calculate_credit_metrics(full_data)
        assert 'avg_dti' in metrics, "avg_dti not in metrics"
        assert metrics['avg_dti'] >= 0, "avg_dti should be non-negative"
        assert metrics['avg_dti'] <= 100, "avg_dti should be <= 100%"

    def test_avg_loan_size_calculation(self, sample_df):
        """Test average loan size calculation."""
        metrics = calculate_credit_metrics(sample_df)

        # Average should be simple mean of funded_amnt
        expected_avg = 20000  # (10000 + 20000 + 15000 + 30000 + 25000) / 5
        assert abs(metrics['avg_loan_size'] - expected_avg) < 1, \
            f"Expected avg_loan_size ~{expected_avg}, got {metrics['avg_loan_size']}"

    def test_avg_loan_size_exists(self, full_data):
        """Test that avg_loan_size is calculated for full dataset."""
        metrics = calculate_credit_metrics(full_data)
        assert 'avg_loan_size' in metrics, "avg_loan_size not in metrics"
        assert metrics['avg_loan_size'] > 0, "avg_loan_size should be positive"
        assert metrics['avg_loan_size'] > 1000, "avg_loan_size should be reasonable"

    def test_all_metrics_exist(self, sample_df):
        """Test that all credit metrics are present."""
        metrics = calculate_credit_metrics(sample_df)

        required_metrics = ['wac', 'wam', 'wala', 'avg_fico', 'avg_dti', 'avg_loan_size']
        for metric in required_metrics:
            assert metric in metrics, f"Required metric '{metric}' not found"

    def test_metrics_are_reasonable(self, full_data):
        """Test that all metrics are within reasonable ranges for full dataset."""
        metrics = calculate_credit_metrics(full_data)

        assert 0.01 <= metrics['wac'] <= 0.40, "WAC should be 1-40%"
        assert 0 <= metrics['wam'] <= 60, "WAM should be 0-60 months"
        assert 0 <= metrics['wala'] <= 120, "WALA should be 0-120 months"
        assert 300 <= metrics['avg_fico'] <= 850, "FICO should be 300-850"
        assert 0 <= metrics['avg_dti'] <= 100, "DTI should be 0-100%"
        assert 1000 <= metrics['avg_loan_size'] <= 50000, "Loan size should be reasonable"

    def test_wac_weighting(self):
        """Test that WAC is properly weighted by loan amount."""
        # Create test case with clear weighting
        data = {
            'loan_amnt': [1000, 9000],
            'funded_amnt': [1000, 9000],
            'int_rate': [30.0, 10.0],  # High rate on small loan, low rate on large loan (percentages)
            'term': ['36 months', '36 months'],
            'issue_d': ['Jan-2015', 'Jan-2015'],
            'fico_range_low': [700, 700],
            'fico_range_high': [704, 704],
            'dti': [15.0, 15.0],
            'grade': ['A', 'A'],
            'loan_status': ['Fully Paid', 'Fully Paid'],
            'earliest_cr_line': ['Jan-2010', 'Jan-2010'],
            'emp_length': ['10+ years', '10+ years']
        }
        df = clean_data(pd.DataFrame(data))
        metrics = calculate_credit_metrics(df)

        # Weighted average should be closer to the larger loan's rate
        # (1000*0.30 + 9000*0.10) / 10000 = 0.12
        expected_wac = 0.12
        assert abs(metrics['wac'] - expected_wac) < 0.01, \
            f"WAC should be weighted by UPB, expected ~{expected_wac}, got {metrics['wac']}"

    def test_fico_mid_calculation(self):
        """Test FICO midpoint is used for average calculation."""
        data = {
            'loan_amnt': [10000, 10000],
            'funded_amnt': [10000, 10000],
            'int_rate': [10.0, 10.0],  # Percentage values
            'term': ['36 months', '36 months'],
            'issue_d': ['Jan-2015', 'Jan-2015'],
            'fico_range_low': [700, 800],
            'fico_range_high': [710, 810],
            'dti': [15.0, 15.0],
            'grade': ['A', 'A'],
            'loan_status': ['Fully Paid', 'Fully Paid'],
            'earliest_cr_line': ['Jan-2010', 'Jan-2010'],
            'emp_length': ['10+ years', '10+ years']
        }
        df = clean_data(pd.DataFrame(data))
        metrics = calculate_credit_metrics(df)

        # Midpoints: 705 and 805, average = 755
        expected_fico = 755
        assert abs(metrics['avg_fico'] - expected_fico) < 1, \
            f"FICO should be midpoint, expected ~{expected_fico}, got {metrics['avg_fico']}"

    def test_metrics_with_missing_dti(self):
        """Test that metrics handle missing DTI values gracefully."""
        data = {
            'loan_amnt': [10000, 20000],
            'funded_amnt': [10000, 20000],
            'int_rate': [10.0, 12.0],  # Percentage values
            'term': ['36 months', '36 months'],
            'issue_d': ['Jan-2015', 'Feb-2015'],
            'fico_range_low': [700, 650],
            'fico_range_high': [704, 654],
            'dti': [15.0, np.nan],  # One missing DTI
            'grade': ['A', 'B'],
            'loan_status': ['Fully Paid', 'Fully Paid'],
            'earliest_cr_line': ['Jan-2010', 'Jan-2010'],
            'emp_length': ['10+ years', '5 years']
        }
        df = clean_data(pd.DataFrame(data))
        metrics = calculate_credit_metrics(df)

        # DTI should only consider non-null values
        # Only the 10000 loan with DTI=15 contributes, so avg_dti should be 15
        assert abs(metrics['avg_dti'] - 15.0) < 0.5, \
            f"DTI should handle nulls, expected ~15.0, got {metrics['avg_dti']}"

    def test_credit_metrics_integration(self, sample_df):
        """Test that all credit metrics work together correctly."""
        metrics = calculate_credit_metrics(sample_df)

        # Verify all metrics are present and valid
        assert isinstance(metrics, dict), "Metrics should be a dictionary"

        # All values should be numeric
        for value in metrics.values():
            assert isinstance(value, (int, float, np.number)), \
                f"Metric value {value} should be numeric"

        # No values should be NaN or infinite
        for key, value in metrics.items():
            assert not pd.isna(value), f"Metric {key} should not be NaN"
            assert not np.isinf(value), f"Metric {key} should not be infinite"

    def test_avg_revol_util_calculation(self, sample_df):
        """Test average revolving utilization calculation."""
        metrics = calculate_credit_metrics(sample_df)

        # Revolving utilization should be weighted by funded_amnt
        # (10000*30 + 20000*45 + 15000*50 + 30000*25 + 25000*60) / 100000
        # = (300000 + 900000 + 750000 + 750000 + 1500000) / 100000 = 42.0
        expected_revol_util = 42.0
        assert 'avg_revol_util' in metrics, "avg_revol_util not in metrics"
        assert abs(metrics['avg_revol_util'] - expected_revol_util) < 1.0, \
            f"Expected avg_revol_util ~{expected_revol_util}, got {metrics['avg_revol_util']}"

    def test_avg_credit_age_exists(self, sample_df):
        """Test that average credit age is calculated."""
        metrics = calculate_credit_metrics(sample_df)

        assert 'avg_credit_age' in metrics, "avg_credit_age not in metrics"
        assert metrics['avg_credit_age'] > 0, "avg_credit_age should be positive"

    def test_avg_total_accounts_calculation(self, sample_df):
        """Test average total accounts calculation."""
        metrics = calculate_credit_metrics(sample_df)

        # Total accounts should be weighted by funded_amnt
        # (10000*15 + 20000*20 + 15000*18 + 30000*22 + 25000*17) / 100000
        # = (150000 + 400000 + 270000 + 660000 + 425000) / 100000 = 19.05
        expected_total_accounts = 19.05
        assert 'avg_total_accounts' in metrics, "avg_total_accounts not in metrics"
        assert abs(metrics['avg_total_accounts'] - expected_total_accounts) < 0.5, \
            f"Expected avg_total_accounts ~{expected_total_accounts}, got {metrics['avg_total_accounts']}"

    def test_avg_inquiries_calculation(self, sample_df):
        """Test average inquiries calculation."""
        metrics = calculate_credit_metrics(sample_df)

        # Inquiries should be weighted by funded_amnt
        # (10000*0 + 20000*1 + 15000*2 + 30000*0 + 25000*3) / 100000
        # = (0 + 20000 + 30000 + 0 + 75000) / 100000 = 1.25
        expected_inquiries = 1.25
        assert 'avg_inquiries' in metrics, "avg_inquiries not in metrics"
        assert abs(metrics['avg_inquiries'] - expected_inquiries) < 0.1, \
            f"Expected avg_inquiries ~{expected_inquiries}, got {metrics['avg_inquiries']}"

    def test_avg_lti_calculation(self, sample_df):
        """Test average loan-to-income ratio calculation."""
        metrics = calculate_credit_metrics(sample_df)

        # LTI should be weighted by funded_amnt
        # loan_amnt / annual_inc for each loan, then weighted
        # 10000/50000=0.2, 20000/60000=0.333, 15000/45000=0.333, 30000/80000=0.375, 25000/55000=0.454
        # Weighted: (10000*0.2 + 20000*0.333 + 15000*0.333 + 30000*0.375 + 25000*0.454) / 100000
        assert 'avg_lti' in metrics, "avg_lti not in metrics"
        assert metrics['avg_lti'] > 0, "avg_lti should be positive"
        assert metrics['avg_lti'] < 1.0, "avg_lti should be less than 1.0 for reasonable loans"

    def test_risk_adjusted_yield_calculation(self, sample_df):
        """Test risk-adjusted yield calculation."""
        metrics = calculate_credit_metrics(sample_df)

        # Risk-adjusted yield = WAC - Expected Loss
        # Should be less than or equal to WAC (equal when expected_loss is 0)
        assert 'risk_adjusted_yield' in metrics, "risk_adjusted_yield not in metrics"
        assert metrics['risk_adjusted_yield'] <= metrics['wac'], \
            "Risk-adjusted yield should be less than or equal to WAC"
        assert metrics['risk_adjusted_yield'] > 0, \
            "Risk-adjusted yield should be positive for performing portfolio"

        # Verify calculation
        expected_risk_adj_yield = metrics['wac'] - metrics['expected_loss']
        assert abs(metrics['risk_adjusted_yield'] - expected_risk_adj_yield) < 0.0001, \
            "Risk-adjusted yield should equal WAC - Expected Loss"

    def test_new_metrics_exist_in_full_data(self, full_data):
        """Test that all new Phase 1 metrics are calculated for full dataset."""
        metrics = calculate_credit_metrics(full_data)

        required_new_metrics = [
            'avg_revol_util', 'avg_credit_age', 'avg_total_accounts',
            'avg_inquiries', 'avg_lti', 'risk_adjusted_yield'
        ]
        for metric in required_new_metrics:
            assert metric in metrics, f"Required new metric '{metric}' not found"

    def test_new_metrics_are_reasonable(self, full_data):
        """Test that all new metrics are within reasonable ranges for full dataset."""
        metrics = calculate_credit_metrics(full_data)

        assert 0 <= metrics['avg_revol_util'] <= 100, "Revolving utilization should be 0-100%"
        assert 0 <= metrics['avg_credit_age'] <= 600, "Credit age should be 0-600 months (50 years)"
        assert 0 <= metrics['avg_total_accounts'] <= 100, "Total accounts should be 0-100"
        assert 0 <= metrics['avg_inquiries'] <= 20, "Inquiries should be 0-20"
        assert 0 <= metrics['avg_lti'] <= 5.0, "LTI should be 0-5.0 (reasonable range)"
        assert -0.05 <= metrics['risk_adjusted_yield'] <= 0.50, "Risk-adjusted yield should be reasonable"
