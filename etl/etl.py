#!/usr/bin/env python3
"""
ETL Script for Lending Club Loan Data

This script processes the Lending Club loan data (accepted_2007_to_2018Q4.csv)
and transforms it into JSON descriptions for analysis.

Purpose:
- Extract loan data from the CSV source
- Transform data into structured format
- Load JSON output for downstream analysis
"""

import pandas as pd
import numpy as np
import json
from pathlib import Path


def load_raw_data():
    """
    Load raw Lending Club CSV data.

    Returns:
        DataFrame with loan data (~2.26M rows)
    """
    RAW_PATH = Path(__file__).parent.parent / "data" / "accepted_2007_to_2018Q4.csv"
    print(f"Loading {RAW_PATH}...")
    df = pd.read_csv(RAW_PATH, low_memory=False)
    print(f"Loaded {len(df):,} rows, {len(df.columns)} columns")
    return df


def extract_data(csv_path: str) -> pd.DataFrame:
    """
    Extract loan data from CSV file.

    Args:
        csv_path: Path to the accepted_2007_to_2018Q4.csv file

    Returns:
        DataFrame with loan data
    """
    print(f"Loading data from {csv_path}...")
    df = pd.read_csv(csv_path, low_memory=False)
    print(f"Loaded {len(df)} rows with {len(df.columns)} columns")
    return df


def transform_data(df: pd.DataFrame) -> dict:
    """
    Transform loan data into structured JSON description.

    Args:
        df: Raw loan data DataFrame

    Returns:
        Dictionary with transformed data
    """
    print("Transforming data...")

    # Basic statistics
    result = {
        "total_records": len(df),
        "columns": list(df.columns),
        "data_types": {col: str(dtype) for col, dtype in df.dtypes.items()},
        "summary": {
            "numeric": df.describe().to_dict(),
        },
        "sample_records": df.head(100).to_dict(orient="records")
    }

    return result


def load_json(data: dict, output_path: str) -> None:
    """
    Load transformed data to JSON file.

    Args:
        data: Transformed data dictionary
        output_path: Path to output JSON file
    """
    print(f"Writing output to {output_path}...")
    Path(output_path).parent.mkdir(parents=True, exist_ok=True)
    with open(output_path, "w") as f:
        json.dump(data, f, indent=2, default=str)
    print(f"Output written successfully")


def main():
    """Main ETL pipeline execution."""
    # Paths
    data_dir = Path(__file__).parent.parent / "data"
    csv_path = data_dir / "accepted_2007_to_2018Q4.csv"
    output_path = data_dir / "loans_transformed.json"

    # Verify input file exists
    if not csv_path.exists():
        raise FileNotFoundError(f"Input file not found: {csv_path}")

    # ETL Pipeline
    df = extract_data(str(csv_path))
    transformed = transform_data(df)
    load_json(transformed, str(output_path))

    print("ETL pipeline completed successfully!")


if __name__ == "__main__":
    main()
