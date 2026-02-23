# ETL Data Validation Module

## Overview

The validation module provides comprehensive data quality checks for the Lending Club ETL pipeline. It validates CSV input data before processing, logs errors with line numbers, and generates detailed data quality reports.

## Features

### 1. Schema Validation
- Validates presence of all required columns
- Checks for completely empty columns
- Reports missing columns with severity levels

### 2. Data Quality Checks

#### FICO Score Validation
- Range: 300-850 (standard FICO range)
- Checks for missing values
- Validates that `fico_range_low` ≤ `fico_range_high`

#### Interest Rate Validation
- Range: 0-40%
- Handles both string format ("13.99%") and numeric format (13.99)
- Checks for missing values

#### Loan Term Validation
- Valid values: 36 or 60 months
- Handles string format ("36 months")
- Checks for missing values

#### Loan Amount Validation
- Checks for missing values
- Validates positive amounts
- Warns on amounts outside typical range ($0-$100K)

#### Loan Status Validation
- Validates against known status values:
  - Fully Paid, Charged Off, Default, Current
  - In Grace Period, Late (16-30 days), Late (31-120 days)
  - Policy exceptions
- Checks for missing values

#### Credit Grade Validation
- Valid grades: A, B, C, D, E, F, G
- Checks for missing values

#### DTI (Debt-to-Income) Validation
- Range: 0-100%
- Validates reasonable values

#### Date Validation
- Format: "MMM-YYYY" (e.g., "Jan-2015")
- Checks for missing issue dates
- Validates parseable date formats

### 3. Error Logging
- Logs all validation errors with line numbers
- Separates errors by severity (error, warning, info)
- Console and file logging support
- Detailed error messages for debugging

### 4. Data Quality Reports
- JSON format reports with:
  - Summary statistics (total/valid/invalid rows, error rates)
  - Error breakdown by type
  - First 100 errors and warnings (with row numbers)
  - Timestamp for tracking

## Usage

### Command Line

```bash
# Basic validation
python validation.py /path/to/data.csv

# With output directory for report
python validation.py /path/to/data.csv --output-dir ./reports

# With log file
python validation.py /path/to/data.csv --output-dir ./reports --log-file ./validation.log
```

### Python API

```python
from validation import validate_csv
from pathlib import Path

# Validate CSV file
df, report = validate_csv(
    csv_path=Path('data/loans.csv'),
    output_dir=Path('reports'),
    log_file=Path('logs/validation.log')
)

# Check validation results
summary = report.summary()
print(f"Valid rows: {summary['valid_rows']}/{summary['total_rows']}")
print(f"Error rate: {summary['error_rate']}%")

# Access detailed errors
for error in report.errors[:10]:
    print(f"Row {error.row_number}: {error.message}")
```

### Integration with ETL Pipeline

The validation module is automatically integrated into the main ETL pipeline:

```bash
cd etl
python etl.py
```

The pipeline will:
1. Validate raw CSV data before processing
2. Log validation errors to `validation_reports/validation.log`
3. Generate JSON report in `validation_reports/`
4. Display validation summary
5. Continue with data cleaning and analytics

## Validation Report Format

```json
{
  "summary": {
    "timestamp": "2024-02-23T10:30:00",
    "total_rows": 2260000,
    "valid_rows": 2255000,
    "invalid_rows": 5000,
    "error_rate": 0.22,
    "total_errors": 5000,
    "total_warnings": 1200,
    "schema_errors": 0,
    "data_quality_errors": 5000,
    "error_breakdown": {
      "invalid_fico_range": 1200,
      "missing_fico": 800,
      "invalid_rate": 500,
      "invalid_term": 300,
      "missing_amount": 2200
    }
  },
  "errors": [
    {
      "row": 42,
      "column": "fico_range_low",
      "type": "invalid_fico_range",
      "value": "250-254",
      "message": "FICO score 250-254 is outside valid range (300-850)",
      "severity": "error"
    }
  ],
  "warnings": [
    {
      "row": 100,
      "column": "loan_amnt",
      "type": "invalid_amount",
      "value": "150000",
      "message": "Loan amount 150000 is outside typical range (0-$100K)",
      "severity": "warning"
    }
  ]
}
```

## Error Handling

### Error Severity Levels

- **Error**: Critical issues that prevent proper analysis (missing required fields, out-of-range values)
- **Warning**: Unusual but potentially valid data (large loan amounts, unrecognized status codes)
- **Info**: Informational messages (empty optional columns)

### Graceful Degradation

The validation module handles errors gracefully:
- Missing columns are reported but don't crash the pipeline
- Invalid values in individual rows are logged but other rows continue processing
- Large datasets are validated efficiently with error limits to prevent memory issues

## Testing

Run the comprehensive test suite:

```bash
cd etl
pytest tests/test_validation.py -v
```

Test coverage includes:
- Schema validation (missing columns, empty columns)
- All data quality checks (FICO, rates, terms, amounts, etc.)
- Error logging and reporting
- Edge cases (empty DataFrames, single rows, large error counts)
- Integration tests (full CSV validation workflow)

## Performance

The validation module is optimized for large datasets:
- Vectorized operations using pandas
- Error count limits to prevent excessive logging
- Efficient memory usage with streaming where possible
- Typical validation time: ~1-2 minutes for 2.26M rows

## Configuration

### Required Columns

Edit `REQUIRED_COLUMNS` in `validation.py` to customize schema requirements:

```python
REQUIRED_COLUMNS = {
    'loan_amnt': 'numeric',
    'int_rate': 'numeric_or_string',
    # ... add more columns
}
```

### Validation Rules

Modify validation functions to adjust thresholds:
- FICO range: Lines 172-199 in `validate_data_quality()`
- Interest rate range: Lines 204-243
- Loan term values: Lines 248-281
- And more...

### Error Limits

Adjust `max_errors_per_type` parameter to control logging:

```python
report = validate_data_quality(df, logger, max_errors_per_type=100)
```

## Output Files

The validation process generates:

1. **Validation Report** (`validation_reports/validation_report_YYYYMMDD_HHMMSS.json`)
   - Complete validation results in JSON format
   - Includes summary and detailed errors

2. **Log File** (`validation_reports/validation.log`)
   - Timestamped log of all validation events
   - Includes DEBUG, INFO, WARNING, and ERROR messages

3. **Console Output**
   - Real-time validation progress
   - Summary statistics

## Troubleshooting

### High Error Rates

If validation shows >10% error rate:
1. Check validation report for error types
2. Verify CSV file is correct dataset (not a subset or different format)
3. Review error breakdown to identify systematic issues
4. Check if column names match expected schema

### Missing Required Columns

If schema validation fails:
1. Compare CSV columns to `REQUIRED_COLUMNS` in `validation.py`
2. Check for typos in column names
3. Verify CSV is from Lending Club (not a different data source)

### Performance Issues

For very large files (>5M rows):
1. Increase `max_errors_per_type` limit (reduces logging overhead)
2. Disable file logging (use console only)
3. Consider sampling for initial validation

## Best Practices

1. **Run validation before every ETL run** to catch data quality issues early
2. **Review validation reports regularly** to identify trends in data quality
3. **Archive validation reports** for audit trails and troubleshooting
4. **Monitor error rates over time** to detect dataset degradation
5. **Customize validation rules** to match your specific data requirements

## Future Enhancements

Potential improvements:
- [ ] Add custom validation rules via configuration file
- [ ] Support for incremental validation (only new rows)
- [ ] Statistical anomaly detection (outlier identification)
- [ ] Integration with data lineage tracking
- [ ] HTML report generation for better readability
- [ ] Email notifications for validation failures
