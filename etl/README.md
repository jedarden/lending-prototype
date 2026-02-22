# ETL for Lending Club Loan Data

## Purpose

This ETL (Extract, Transform, Load) script processes the Lending Club accepted loans dataset (2007-2018 Q4) and transforms it into structured JSON format for analysis.

The dataset contains approximately 2.2 million loan records with 151 features including loan amount, interest rate, term, purpose, borrower credit history, and loan status.

## Input Data Requirements

**Source File:** `../data/accepted_2007_to_2018Q4.csv`

**Expected File Size:** ~1.6 GB (1,675,133,810 bytes)

**Format:** CSV with headers

**Row Count:** ~2.2 million records

### Data Verification Checklist

- [x] accepted_2007_to_2018Q4.csv exists in data/
- [x] File size is approximately 1.6GB
- [x] File is readable (not corrupted)

## Output

**File:** `../data/loans_transformed.json`

**Contents:**
- Total record count
- Column names and data types
- Summary statistics for numeric fields
- Sample records (first 100)

## Installation & Setup

```bash
cd etl/
python -m venv .venv
source .venv/bin/activate  # On Windows: .venv\Scripts\activate
pip install -r requirements.txt
```

## Usage

**Run the ETL pipeline:**

```bash
cd etl/
source .venv/bin/activate
python etl.py
```

**Expected output:**
```
Loading data from ../data/accepted_2007_to_2018Q4.csv...
Loaded 2260701 rows with 151 columns
Transforming data...
Writing output to ../data/loans_transformed.json...
Output written successfully
ETL pipeline completed successfully!
```

## Architecture

```
etl/
├── requirements.txt    # Python dependencies
├── etl.py             # Main ETL script
└── README.md          # This file
```

## Why Python/Pandas?

1. **Familiarity** - Standard data science stack with extensive documentation
2. **Performance** - Handles 2.2M rows efficiently with memory optimization
3. **Flexibility** - Easy to adjust transformations and add new features
4. **One-time use** - No need for complex ETL tooling for this use case

## Troubleshooting

**Memory Error:**
If you encounter memory issues, try processing the data in chunks:
```python
chunk_size = 100000
for chunk in pd.read_csv(csv_path, chunksize=chunk_size):
    # Process chunk
    pass
```

**File Not Found:**
Ensure the CSV file exists in the `../data/` directory relative to the `etl/` folder.

## Dependencies

- `pandas>=2.0.0` - Data manipulation and analysis
- `numpy>=1.24.0` - Numerical computing

## Python Version

Tested with Python 3.12+
