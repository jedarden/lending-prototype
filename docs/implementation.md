# Lending Portfolio Analysis Tool - Implementation Plan

## Overview

A web-based loan portfolio investment analysis tool with three core modules:
1. **Portfolio Analytics** - Data exploration and metrics visualization
2. **Cash Flow Projection** - IRR calculation and price solving
3. **Scenario Analysis** - Comparative stress testing

**Technology Stack:**
- **Backend:** Python 3.12 + FastAPI
- **Frontend:** React + TypeScript + Tailwind CSS
- **Data Processing:** Pandas, NumPy
- **Visualization:** Recharts (React)
- **Build:** Vite

---

## Testing & Deployment Philosophy

### Container-Based Testing

**All testing is performed against the deployed container.** There is no local testing environment. This ensures:
- Tests run against the exact same container image that will be in production
- No "works on my machine" issues
- Faster iteration by eliminating local environment setup

### Deployment Cycle

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                         DEVELOPMENT → DEPLOYMENT CYCLE                       │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│   1. MAKE CODE CHANGE                                                        │
│      └─→ Edit files in lending-prototype/                                   │
│                                                                              │
│   2. PUSH TO GITHUB                                                          │
│      └─→ git add . && git commit -m "..." && git push                       │
│                                                                              │
│   3. MONITOR GITHUB ACTIONS                                                  │
│      └─→ Watch build progress at github.com/ardenone/lending-prototype      │
│      └─→ Get the new semver version (e.g., 0.1.5)                           │
│                                                                              │
│   4. UPDATE DEPLOYMENT MANIFEST                                              │
│      └─→ Edit deployment.yaml with new image tag                            │
│      └─→ image: ronaldraygun/lending-prototype:0.1.5                        │
│                                                                              │
│   5. PUSH MANIFEST TO GITHUB                                                 │
│      └─→ Push changes to ardenone-cluster repo                              │
│                                                                              │
│   6. MONITOR ARGOCD                                                          │
│      └─→ Watch sync status in ArgoCD UI                                     │
│      └─→ Verify deployment is healthy                                        │
│                                                                              │
│   7. MONITOR POD LOGS                                                        │
│      └─→ kubectl logs -f deployment/lending-analyzer -n lending-prototype   │
│      └─→ Check for startup errors                                           │
│                                                                              │
│   8. RUN TESTS AGAINST DEPLOYED IMPLEMENTATION                               │
│      └─→ Test at https://lending.jedarden.com                               │
│      └─→ Verify API endpoints: /api/health, /api/analytics/summary          │
│      └─→ Test UI functionality                                               │
│                                                                              │
│   9. ITERATE                                                                 │
│      └─→ If issues found, return to step 1                                  │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Quick Reference Commands

```bash
# Step 2: Push to GitHub
git add . && git commit -m "feat: add feature X" && git push

# Step 4: Update deployment manifest (after getting new version from GitHub Actions)
cd /home/coder/ardenone-cluster/cluster-configuration/apexalgo-iad/lending-prototype
sed -i 's|image: ronaldraygun/lending-prototype:.*|image: ronaldraygun/lending-prototype:0.1.X|' deployment.yaml

# Step 5: Push manifest
git add deployment.yaml && git commit -m "deploy: lending-prototype v0.1.X" && git push

# Step 7: Monitor pod logs
export KUBECONFIG=/home/coder/.kube/apexalgo-iad.kubeconfig
kubectl logs -f deployment/lending-analyzer -n lending-prototype

# Step 8: Test endpoints
curl https://lending.jedarden.com/api/health
curl https://lending.jedarden.com/api/analytics/summary
```

### Deployment Endpoint

- **URL:** https://lending.jedarden.com
- **Ingress:** Traefik IngressRoute
- **TLS:** cert-manager (Let's Encrypt)
- **DNS:** external-dns (Cloudflare)

---

## Project Structure

```
lending-prototype/
├── backend/
│   ├── app/
│   │   ├── __init__.py
│   │   ├── main.py              # FastAPI application
│   │   ├── routers/
│   │   │   ├── analytics.py     # Part 1 endpoints
│   │   │   ├── cashflow.py      # Part 2 endpoints
│   │   │   └── scenarios.py     # Part 3 endpoints
│   │   ├── services/
│   │   │   ├── data_loader.py   # Data ingestion & cleaning
│   │   │   ├── metrics.py       # Credit & performance metrics
│   │   │   ├── cashflow.py      # Cash flow projection engine
│   │   │   └── solver.py        # IRR solver
│   │   └── models/
│   │       └── schemas.py       # Pydantic models
│   ├── requirements.txt
│   └── tests/
│       ├── test_metrics.py
│       ├── test_cashflow.py
│       └── test_solver.py
├── frontend/
│   ├── src/
│   │   ├── App.tsx
│   │   ├── components/
│   │   │   ├── PortfolioAnalytics.tsx
│   │   │   ├── CashFlowProjection.tsx
│   │   │   ├── ScenarioAnalysis.tsx
│   │   │   ├── StratificationTable.tsx
│   │   │   ├── MetricsCard.tsx
│   │   │   └── charts/
│   │   ├── hooks/
│   │   │   └── useApi.ts
│   │   └── types/
│   │       └── index.ts
│   ├── package.json
│   └── vite.config.ts
├── data/
│   └── (Lending Club CSV data)
├── docs/
│   ├── coding_project.md
│   ├── implementation.md
│   └── writeup.md
└── README.md
```

---

## Data Acquisition

### Overview

Data acquisition is a **one-time bootstrap process**, not a recurring operation. The workflow:

1. **Bootstrap (once):** Download raw CSV from Kaggle → Run ETL → Generate Parquet
2. **Runtime (every deploy):** Backend container mounts PVC with pre-processed Parquet data

This ensures fast container startup and avoids re-downloading 1.6GB on every deployment.

### Kaggle Credentials Secret

The Lending Club dataset is hosted on Kaggle and requires API credentials for download. Credentials are managed via Kubernetes secrets with cross-namespace reflection.

**Source Secret:**
```
Namespace: aravalli
Secret: kaggle-credentials
Keys: username, key
```

**Reflected To:**
```
Namespace: lending-prototype
Secret: kaggle-credentials (auto-copied via Reflector)
```

**Reflector Configuration:**
The source secret in `aravalli` namespace has these annotations:
```yaml
annotations:
  reflector.v1.k8s.emberstack.com/reflection-allowed: "true"
  reflector.v1.k8s.emberstack.com/reflection-allowed-namespaces: "lending-prototype"
  reflector.v1.k8s.emberstack.com/reflection-auto-enabled: "true"
  reflector.v1.k8s.emberstack.com/reflection-auto-namespaces: "lending-prototype"
```

**Manifest Location:**
`cluster-configuration/apexalgo-iad/aravalli/kaggle-credentials-sealedsecret.yml`

### Bootstrap Process (One-Time)

The bootstrap runs once to download and transform data, storing results on a PersistentVolumeClaim.

**Architecture:**
```
┌─────────────────────────────────────────────────────────────────────────────┐
│                         ONE-TIME BOOTSTRAP PROCESS                           │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│   1. BOOTSTRAP DEPLOYMENT (runs once, then sleeps)                          │
│      ┌────────────────────────────────────────────────────────────────┐     │
│      │ Container: data-bootstrap                                       │     │
│      │ ├─→ Mount kaggle-credentials secret (KAGGLE_USERNAME, KAGGLE_KEY)│    │
│      │ ├─→ Mount data-pvc at /data                                     │     │
│      │ ├─→ Check if /data/processed/loans.parquet exists              │     │
│      │ │   ├─→ If exists: Skip download, sleep infinity               │     │
│      │ │   └─→ If missing: Run bootstrap script                        │     │
│      │ └─→ Bootstrap script:                                           │     │
│      │     ├─→ kaggle datasets download wordsforthewise/lending-club  │     │
│      │     ├─→ unzip to /data/raw/                                     │     │
│      │     ├─→ python etl.py (raw CSV → Parquet)                       │     │
│      │     ├─→ Save to /data/processed/loans.parquet                   │     │
│      │     └─→ sleep infinity                                           │     │
│      └────────────────────────────────────────────────────────────────┘     │
│                                                                              │
│   2. DATA PVC (persists across deployments)                                 │
│      ┌────────────────────────────────────────────────────────────────┐     │
│      │ PersistentVolumeClaim: lending-data                             │     │
│      │ ├─→ /data/raw/accepted_2007_to_2018Q4.csv (1.6GB)              │     │
│      │ └─→ /data/processed/loans.parquet (~400MB, optimized)          │     │
│      └────────────────────────────────────────────────────────────────┘     │
│                                                                              │
│   3. BACKEND DEPLOYMENT (runtime, uses pre-processed data)                  │
│      ┌────────────────────────────────────────────────────────────────┐     │
│      │ Container: lending-analyzer                                      │     │
│      │ ├─→ Mount data-pvc at /data (read-only)                         │     │
│      │ ├─→ Load /data/processed/loans.parquet on startup               │     │
│      │ └─→ Serve API requests                                           │     │
│      └────────────────────────────────────────────────────────────────┘     │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

**Bootstrap Deployment Manifest:**
```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: data-bootstrap
  namespace: lending-prototype
spec:
  replicas: 1
  selector:
    matchLabels:
      app: data-bootstrap
  template:
    spec:
      containers:
      - name: bootstrap
        image: python:3.12-slim
        command:
        - /bin/bash
        - -c
        - |
          set -e
          if [ -f /data/processed/loans.parquet ]; then
            echo "Data already bootstrapped, sleeping..."
            sleep infinity
          fi
          echo "Installing dependencies..."
          pip install kaggle pandas pyarrow
          echo "Downloading Lending Club dataset..."
          kaggle datasets download wordsforthewise/lending-club -p /data/raw --unzip
          echo "Running ETL..."
          python /scripts/etl.py
          echo "Bootstrap complete!"
          sleep infinity
        env:
        - name: KAGGLE_USERNAME
          valueFrom:
            secretKeyRef:
              name: kaggle-credentials
              key: username
        - name: KAGGLE_KEY
          valueFrom:
            secretKeyRef:
              name: kaggle-credentials
              key: key
        volumeMounts:
        - name: data
          mountPath: /data
        - name: scripts
          mountPath: /scripts
      volumes:
      - name: data
        persistentVolumeClaim:
          claimName: lending-data
      - name: scripts
        configMap:
          name: etl-scripts
```

**PersistentVolumeClaim:**
```yaml
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: lending-data
  namespace: lending-prototype
spec:
  accessModes:
  - ReadWriteOnce
  resources:
    requests:
      storage: 5Gi  # 1.6GB raw + 400MB parquet + headroom
```

### ETL Script

**File:** `backend/scripts/etl.py`

The ETL script transforms raw CSV to optimized Parquet with normalized columns:

```python
#!/usr/bin/env python3
"""
ETL Script - One-time data transformation
Reads raw Lending Club CSV and outputs normalized Parquet.
"""
import pandas as pd
from pathlib import Path

RAW_PATH = Path("/data/raw/accepted_2007_to_2018Q4.csv")
OUTPUT_PATH = Path("/data/processed/loans.parquet")

def run_etl():
    print(f"Loading {RAW_PATH}...")
    df = pd.read_csv(RAW_PATH, low_memory=False)
    print(f"Loaded {len(df):,} rows")

    # === NORMALIZATIONS (add columns, preserve originals) ===

    # Interest rate: percentage to decimal
    df['int_rate_decimal'] = df['int_rate'] / 100

    # Term: " 36 months" → 36
    df['term_months'] = df['term'].str.extract(r'(\d+)').astype(float).astype('Int64')

    # Employment length: "10+ years" → 10.0, "< 1 year" → 0.5
    emp_map = {'< 1 year': 0.5, '1 year': 1, '2 years': 2, '3 years': 3,
               '4 years': 4, '5 years': 5, '6 years': 6, '7 years': 7,
               '8 years': 8, '9 years': 9, '10+ years': 10}
    df['emp_length_years'] = df['emp_length'].map(emp_map)

    # Date parsing
    df['issue_date'] = pd.to_datetime(df['issue_d'], format='%b-%Y', errors='coerce')
    df['last_pymnt_date'] = pd.to_datetime(df['last_pymnt_d'], format='%b-%Y', errors='coerce')

    # FICO midpoint
    df['fico_mid'] = (df['fico_range_low'] + df['fico_range_high']) / 2

    # Loan status flags
    df['is_default'] = df['loan_status'].isin(['Charged Off', 'Default'])
    df['is_prepaid'] = df['loan_status'] == 'Fully Paid'
    df['is_current'] = df['loan_status'].isin(['Current', 'In Grace Period'])

    # Vintage (quarter)
    df['vintage'] = df['issue_date'].dt.to_period('Q').astype(str)

    # === DATA QUALITY FILTERS ===
    initial_count = len(df)
    df = df[df['loan_amnt'].notna()]
    df = df[df['int_rate'].notna()]
    df = df[df['loan_status'].notna()]
    df = df[(df['fico_range_low'] >= 300) & (df['fico_range_high'] <= 850)]
    print(f"Filtered: {initial_count:,} → {len(df):,} rows")

    # === SAVE ===
    OUTPUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    df.to_parquet(OUTPUT_PATH, index=False, compression='snappy')
    print(f"Saved to {OUTPUT_PATH} ({OUTPUT_PATH.stat().st_size / 1e6:.1f} MB)")

if __name__ == "__main__":
    run_etl()
```

### Runtime Data Loading

The backend loads the pre-processed Parquet file on startup:

```python
# backend/app/services/data_loader.py
import pandas as pd
from pathlib import Path
from functools import lru_cache

DATA_PATH = Path("/data/processed/loans.parquet")

@lru_cache(maxsize=1)
def load_data() -> pd.DataFrame:
    """Load loan data from pre-processed Parquet file."""
    if not DATA_PATH.exists():
        raise FileNotFoundError(
            f"Data not found at {DATA_PATH}. "
            "Run the bootstrap deployment first."
        )
    return pd.read_parquet(DATA_PATH)
```

---

## Data Profiling & Normalization

### Source Data

**File:** `data/accepted_2007_to_2018Q4.csv`
**Source:** Lending Club public loan data (Kaggle: `wordsforthewise/lending-club`)
**Size:** ~1.6GB uncompressed, ~2.2M loans
**Data Dictionary:** `data/LCDataDictionary.xlsx`

### Data Profiling Results

#### Dataset Overview
- **Total Records:** ~2,260,701 loans
- **Date Range:** 2007 to Q4 2018
- **Total Columns:** 151 columns

#### Key Column Profiles

| Column | Raw Type | Sample Values | Null % | Notes |
|--------|----------|---------------|--------|-------|
| `int_rate` | float64 | 13.99, 11.99, 10.78 | 0.0% | Percentage (not decimal) |
| `term` | object | ' 36 months', ' 60 months' | 0.0% | Leading space, needs parsing |
| `emp_length` | object | '10+ years', '< 1 year', '3 years' | 5.5% | Text, needs parsing |
| `issue_d` | object | 'Dec-2015', 'Aug-2003' | 0.0% | MMM-YYYY format |
| `last_pymnt_d` | object | 'Jan-2019', 'Jun-2016' | 0.1% | MMM-YYYY format |
| `earliest_cr_line` | object | 'Aug-2003', 'Dec-1999' | 0.0% | MMM-YYYY format |
| `loan_status` | object | 'Fully Paid', 'Charged Off', 'Current' | 0.0% | Categorical |
| `fico_range_low` | float64 | 675.0, 715.0, 695.0 | 0.0% | Lower bound |
| `fico_range_high` | float64 | 679.0, 719.0, 699.0 | 0.0% | Upper bound |
| `revol_util` | float64 | 29.7, 19.2, 56.2 (range: 0-152.5) | 0.1% | Percentage (not decimal) |
| `sub_grade` | object | 'A1', 'B3', 'C5', 'G5' | 0.0% | 35 possible values |

#### Loan Status Distribution (Sample 100K)
| Status | Count | % |
|--------|-------|---|
| Fully Paid | 70,288 | 70.3% |
| Charged Off | 17,603 | 17.6% |
| Current | 11,402 | 11.4% |
| Late (31-120 days) | 441 | 0.4% |
| In Grace Period | 199 | 0.2% |
| Late (16-30 days) | 66 | 0.1% |
| Default | 1 | 0.0% |

#### Employment Length Distribution
| Value | Count |
|-------|-------|
| 10+ years | 33,591 |
| < 1 year | 8,765 |
| 2 years | 8,706 |
| 3 years | 8,063 |
| 1 year | 6,507 |
| 5 years | 5,997 |
| 4 years | 5,726 |
| 8 years | 5,081 |
| 6 years | 3,876 |
| 9 years | 3,851 |
| 7 years | 3,725 |

#### Interest Rate Range
- **Min:** 5.32%
- **Max:** 28.99%
- **Mean:** 12.20%

---

### Column Normalization Specifications

**IMPORTANT:** All normalizations ADD new columns. Original columns are preserved unchanged.

#### 1. Interest Rate Conversion

| Original Column | New Column | Transformation | Example |
|-----------------|------------|----------------|---------|
| `int_rate` | `int_rate_decimal` | `int_rate / 100` | 13.99 → 0.1399 |

```python
df['int_rate_decimal'] = df['int_rate'] / 100
```

#### 2. Term Parsing

| Original Column | New Column | Transformation | Example |
|-----------------|------------|----------------|---------|
| `term` | `term_months` | Extract numeric, convert to int | ' 36 months' → 36 |

```python
def parse_term(term_str) -> int:
    if pd.isna(term_str):
        return None
    match = re.search(r'(\d+)', str(term_str))
    return int(match.group(1)) if match else None

df['term_months'] = df['term'].apply(parse_term)
```

#### 3. Employment Length Parsing

| Original Column | New Column | Transformation | Example |
|-----------------|------------|----------------|---------|
| `emp_length` | `emp_length_years` | Parse to float | '10+ years' → 10.0, '< 1 year' → 0.5 |

```python
EMP_LENGTH_MAP = {
    '< 1 year': 0.5,
    '1 year': 1.0,
    '2 years': 2.0,
    '3 years': 3.0,
    '4 years': 4.0,
    '5 years': 5.0,
    '6 years': 6.0,
    '7 years': 7.0,
    '8 years': 8.0,
    '9 years': 9.0,
    '10+ years': 10.0,
}

df['emp_length_years'] = df['emp_length'].map(EMP_LENGTH_MAP)
```

#### 4. Date Parsing

| Original Column | New Column | Format | Example |
|-----------------|------------|--------|---------|
| `issue_d` | `issue_date` | datetime | 'Dec-2015' → 2015-12-01 |
| `last_pymnt_d` | `last_pymnt_date` | datetime | 'Jan-2019' → 2019-01-01 |
| `earliest_cr_line` | `earliest_cr_line_date` | datetime | 'Aug-2003' → 2003-08-01 |

```python
df['issue_date'] = pd.to_datetime(df['issue_d'], format='%b-%Y', errors='coerce')
df['last_pymnt_date'] = pd.to_datetime(df['last_pymnt_d'], format='%b-%Y', errors='coerce')
df['earliest_cr_line_date'] = pd.to_datetime(df['earliest_cr_line'], format='%b-%Y', errors='coerce')
```

#### 5. FICO Midpoint Calculation

| Original Columns | New Column | Transformation | Example |
|------------------|------------|----------------|---------|
| `fico_range_low`, `fico_range_high` | `fico_mid` | Average | 675, 679 → 677.0 |

```python
df['fico_mid'] = (df['fico_range_low'] + df['fico_range_high']) / 2
```

#### 6. Sub-Grade Numeric Score

| Original Column | New Column | Transformation | Example |
|-----------------|------------|----------------|---------|
| `sub_grade` | `sub_grade_score` | A1=1, A2=2, ..., G5=35 | 'C3' → 13 |

```python
def sub_grade_to_score(sub_grade: str) -> int:
    if pd.isna(sub_grade) or len(sub_grade) < 2:
        return None
    grade_letter = sub_grade[0].upper()
    grade_num = int(sub_grade[1])
    grade_base = {'A': 0, 'B': 5, 'C': 10, 'D': 15, 'E': 20, 'F': 25, 'G': 30}
    return grade_base.get(grade_letter, 0) + grade_num

df['sub_grade_score'] = df['sub_grade'].apply(sub_grade_to_score)
```

#### 7. Loan Status Categorization

| Original Column | New Columns | Transformation |
|-----------------|-------------|----------------|
| `loan_status` | `is_default` | True if 'Charged Off' or 'Default' |
| `loan_status` | `is_prepaid` | True if 'Fully Paid' |
| `loan_status` | `is_current` | True if 'Current' or 'In Grace Period' |
| `loan_status` | `is_delinquent` | True if 'Late (16-30 days)' or 'Late (31-120 days)' |

```python
DEFAULT_STATUSES = ['Charged Off', 'Default']
PREPAID_STATUSES = ['Fully Paid']
CURRENT_STATUSES = ['Current', 'In Grace Period']
DELINQUENT_STATUSES = ['Late (16-30 days)', 'Late (31-120 days)']

df['is_default'] = df['loan_status'].isin(DEFAULT_STATUSES)
df['is_prepaid'] = df['loan_status'].isin(PREPAID_STATUSES)
df['is_current'] = df['loan_status'].isin(CURRENT_STATUSES)
df['is_delinquent'] = df['loan_status'].isin(DELINQUENT_STATUSES)
```

#### 8. Derived Time Columns

| New Column | Derivation | Description |
|------------|------------|-------------|
| `vintage` | From `issue_date` | Quarter format: '2018Q1' |
| `loan_age_months` | `(as_of_date - issue_date).days / 30` | Months since origination |
| `remaining_months` | `term_months - loan_age_months` | Remaining term (clipped to 0) |

```python
df['vintage'] = df['issue_date'].dt.to_period('Q').astype(str)
as_of_date = df['issue_date'].max() + pd.DateOffset(months=3)
df['loan_age_months'] = ((as_of_date - df['issue_date']).dt.days / 30).fillna(0).astype(int)
df['remaining_months'] = (df['term_months'] - df['loan_age_months']).clip(lower=0)
```

#### 9. Revolving Utilization (Optional)

| Original Column | New Column | Transformation | Example |
|-----------------|------------|----------------|---------|
| `revol_util` | `revol_util_decimal` | `revol_util / 100` (if > 1) | 56.2 → 0.562 |

```python
# Only convert if values appear to be percentages (> 1)
if df['revol_util'].max() > 1:
    df['revol_util_decimal'] = df['revol_util'] / 100
```

---

### ETL Pipeline

**File:** `backend/scripts/etl.py`

The ETL script performs the following steps:

1. **Load** raw CSV data
2. **Validate** required columns exist
3. **Add** normalized columns (preserving originals)
4. **Filter** out invalid records (missing critical fields)
5. **Save** to Parquet format for faster loading

```python
# ETL output columns (added to original 151 columns)
NORMALIZED_COLUMNS = [
    'int_rate_decimal',      # Interest rate as decimal
    'term_months',           # Term as integer months
    'emp_length_years',      # Employment length as float years
    'issue_date',            # Parsed datetime
    'last_pymnt_date',       # Parsed datetime
    'earliest_cr_line_date', # Parsed datetime
    'fico_mid',              # FICO midpoint
    'sub_grade_score',       # Sub-grade as numeric (1-35)
    'is_default',            # Boolean flag
    'is_prepaid',            # Boolean flag
    'is_current',            # Boolean flag
    'is_delinquent',         # Boolean flag
    'vintage',               # Quarter string (e.g., '2018Q1')
    'loan_age_months',       # Integer months since origination
    'remaining_months',      # Integer months remaining
]
```

### Data Quality Handling

| Issue | Detection | Resolution |
|-------|-----------|------------|
| Missing `loan_amnt` | `loan_amnt.isna()` | Exclude row |
| Missing `int_rate` | `int_rate.isna()` | Exclude row |
| Missing `loan_status` | `loan_status.isna()` | Exclude row |
| Missing `addr_state` | `addr_state.isna()` | Set to 'UNK' |
| Invalid FICO (< 300 or > 850) | Range check | Exclude row |
| Future `issue_d` | `issue_date > today` | Exclude row |
| Negative `loan_amnt` | `loan_amnt < 0` | Exclude row |

---

## Data Schema (Lending Club Key Fields)

| Field | Type | Description | Usage |
|-------|------|-------------|-------|
| `id` | string | Unique loan ID | Primary key |
| `loan_amnt` | float | Loan amount | Pool sizing |
| `funded_amnt` | float | Amount funded | UPB calculations |
| `term` | string | "36 months" or "60 months" | WAM, stratification |
| `int_rate` | string | "10.99%" | WAC calculation |
| `grade` | string | A-G | Stratification |
| `sub_grade` | string | A1-G5 | Detailed credit |
| `issue_d` | date | Loan issue date | Vintage |
| `loan_status` | string | Current, Charged Off, etc. | Performance |
| `fico_range_low` | int | FICO lower bound | Credit metrics |
| `fico_range_high` | int | FICO upper bound | Credit metrics |
| `dti` | float | Debt-to-income ratio | Credit metrics |
| `addr_state` | string | State | Geography strat |
| `purpose` | string | Loan purpose | Purpose strat |
| `total_pymnt` | float | Total payments received | Recovery calc |
| `recoveries` | float | Post-charge-off recoveries | Loss severity |
| `last_pymnt_d` | date | Last payment date | Delinquency |

---

## PART 1: Portfolio Analytics

### 1.1 Data Ingestion Pipeline

**File:** `backend/app/services/data_loader.py`

```python
# Key functions to implement:
def load_and_clean_data(filepath: str) -> pd.DataFrame
def parse_interest_rate(rate_str: str) -> float  # "10.99%" → 0.1099
def parse_term(term_str: str) -> int  # "36 months" → 36
def extract_vintage(issue_date: datetime) -> str  # → "2018Q1"
def standardize_loan_status(status: str) -> str  # Normalize categories
```

**Data Cleaning Rules:**
- Remove loans with missing `loan_amnt`, `int_rate`, or `loan_status`
- Parse percentage strings to floats
- Parse term strings to integers
- Create vintage column (YYYYQ#)
- Compute FICO midpoint: `(fico_range_low + fico_range_high) / 2`

### 1.2 Stratification Tables

**Endpoint:** `GET /api/analytics/stratifications`

| Stratification | Grouping | Metrics per Group |
|----------------|----------|-------------------|
| Grade | A, B, C, D, E, F, G | Count, UPB, % of Pool, Avg Rate |
| Term | 36mo, 60mo | Count, UPB, % of Pool |
| Purpose | debt_consolidation, credit_card, etc. | Count, UPB, % of Pool |
| Geography | State | Count, UPB, % of Pool |
| Vintage | YYYYQ# | Count, UPB, % of Pool |

**UI Component:** `StratificationTable.tsx`
- Dropdown to select stratification type
- Sortable columns
- Percentage bar visualization

### 1.3 Credit Metrics

**Endpoint:** `GET /api/analytics/credit-metrics`

| Metric | Formula | Implementation |
|--------|---------|----------------|
| **WAC** (Weighted Avg Coupon) | Σ(rate × UPB) / Σ(UPB) | Sum-product weighted by current balance |
| **WAM** (Weighted Avg Maturity) | Σ(remaining_months × UPB) / Σ(UPB) | Based on term minus age |
| **WALA** (Weighted Avg Loan Age) | Σ(age_months × UPB) / Σ(UPB) | Months since issue_d |
| **Avg FICO** | Σ(fico_mid × UPB) / Σ(UPB) | Weighted by balance |
| **Avg DTI** | Σ(dti × UPB) / Σ(UPB) | Weighted by balance |

**UI Component:** `MetricsCard.tsx`
- Display each metric with value and description
- Option to filter by vintage

### 1.4 Performance Metrics by Vintage

**Endpoint:** `GET /api/analytics/performance?vintage={vintage}`

| Metric | Formula | Notes |
|--------|---------|-------|
| **CDR** (Cumulative Default Rate) | Total Charged Off $ / Original Pool $ | By vintage cohort |
| **CPR** (Cumulative Prepay Rate) | Total Prepaid $ / Original Pool $ | Loans "Fully Paid" early |
| **Loss Severity** | (Charged Off - Recoveries) / Charged Off | Net loss % |
| **Recovery Rate** | Recoveries / Charged Off | 1 - Loss Severity |

**Loan Status Mapping:**
```python
DEFAULT_STATUSES = ["Charged Off", "Default"]
PREPAID_STATUSES = ["Fully Paid"]  # Determine if early via payment count
CURRENT_STATUSES = ["Current", "In Grace Period"]
DELINQUENT_STATUSES = ["Late (16-30 days)", "Late (31-120 days)"]
```

### 1.5 Delinquency Transition Matrix (Roll Rates)

**Endpoint:** `GET /api/analytics/roll-rates`

**Matrix Structure:**
```
              To →
From ↓     Current  30DPD  60DPD  90+DPD  ChargedOff
Current       95%     4%     0.5%   0.3%    0.2%
30DPD         40%    30%     25%      3%      2%
60DPD         10%    15%     35%     30%     10%
90+DPD         5%     5%     10%     50%     30%
```

**Implementation Notes:**
- Requires historical snapshots (if available) or approximation from current status distribution
- If only current snapshot available, provide static distribution with note

### 1.6 Credit Risk Metrics

**Endpoint:** `GET /api/analytics/credit-risk`

| Metric | Formula | Implementation |
|--------|---------|----------------|
| **Expected Loss (EL)** | PD × LGD × EAD | `sum(default_prob * loss_severity * balance)` |
| **Probability of Default (PD)** | Defaults / Total Loans | By grade, vintage, or segment |
| **Loss Given Default (LGD)** | 1 - Recovery Rate | `1 - (recoveries / charged_off_amount)` |
| **Exposure at Default (EAD)** | Balance at charge-off | Avg balance when loans default |
| **Weighted Avg Sub-Grade** | Σ(sub_grade_score × UPB) / Σ(UPB) | A1=1, A2=2, ... G5=35 |
| **Early Payment Default (EPD)** | Defaults within 6 months / Originations | Underwriting quality signal |

```python
def calculate_expected_loss(df: pd.DataFrame) -> dict:
    """Calculate EL = PD × LGD × EAD"""
    pd_rate = df[df['loan_status'].isin(DEFAULT_STATUSES)]['loan_amnt'].sum() / df['loan_amnt'].sum()
    lgd = 1 - (df['recoveries'].sum() / df[df['loan_status'].isin(DEFAULT_STATUSES)]['loan_amnt'].sum())
    ead = df['funded_amnt'].sum()  # Current exposure

    return {
        'pd': pd_rate,
        'lgd': lgd,
        'ead': ead,
        'expected_loss': pd_rate * lgd * ead,
        'expected_loss_rate': pd_rate * lgd
    }
```

### 1.7 Concentration Risk Metrics

**Endpoint:** `GET /api/analytics/concentration`

| Metric | Formula | Implementation |
|--------|---------|----------------|
| **Top 10 State Exposure** | Sum of top 10 states / Total UPB | Geographic concentration |
| **HHI (Herfindahl Index)** | Σ(market_share²) | Lower = more diversified (0-10000 scale) |
| **Max Single Loan Exposure** | Max loan / Total UPB | Large loan concentration |
| **Purpose Concentration** | Largest purpose % of pool | Sector concentration |
| **Top 3 Purpose Exposure** | Sum of top 3 purposes / Total | Purpose diversification |

```python
def calculate_hhi(df: pd.DataFrame, group_col: str) -> float:
    """Calculate Herfindahl-Hirschman Index for concentration"""
    grouped = df.groupby(group_col)['funded_amnt'].sum()
    total = grouped.sum()
    market_shares = (grouped / total) * 100  # As percentage
    hhi = (market_shares ** 2).sum()
    return hhi  # 0-10000 scale; <1500 = diversified, >2500 = concentrated

def concentration_metrics(df: pd.DataFrame) -> dict:
    state_totals = df.groupby('addr_state')['funded_amnt'].sum().sort_values(ascending=False)
    purpose_totals = df.groupby('purpose')['funded_amnt'].sum().sort_values(ascending=False)
    total_upb = df['funded_amnt'].sum()

    return {
        'top_10_state_pct': state_totals.head(10).sum() / total_upb,
        'top_state': state_totals.index[0],
        'top_state_pct': state_totals.iloc[0] / total_upb,
        'hhi_state': calculate_hhi(df, 'addr_state'),
        'hhi_purpose': calculate_hhi(df, 'purpose'),
        'max_single_loan_pct': df['funded_amnt'].max() / total_upb,
        'top_purpose': purpose_totals.index[0],
        'top_purpose_pct': purpose_totals.iloc[0] / total_upb,
        'top_3_purpose_pct': purpose_totals.head(3).sum() / total_upb
    }
```

### 1.8 Yield & Spread Analysis

**Endpoint:** `GET /api/analytics/yield`

| Metric | Formula | Implementation |
|--------|---------|----------------|
| **Gross Yield (WAC)** | Σ(rate × UPB) / Σ(UPB) | Weighted average coupon |
| **Net Yield** | WAC - Expected Loss Rate | Risk-adjusted return |
| **Spread to Treasury** | WAC - 5Y Treasury Rate | Excess return over risk-free |
| **Risk-Adjusted Spread** | Net Yield - Risk-Free Rate | True excess return |
| **Yield by Grade** | WAC per grade bucket | Risk/return by credit tier |
| **Excess Spread** | Interest - Losses - Servicing | Cash margin (use 1% servicing assumption) |

```python
SERVICING_FEE = 0.01  # 1% annual servicing fee assumption
TREASURY_5Y = 0.04    # Configurable benchmark rate

def yield_metrics(df: pd.DataFrame, expected_loss_rate: float) -> dict:
    wac = (df['int_rate'] * df['funded_amnt']).sum() / df['funded_amnt'].sum()

    # Yield by grade
    yield_by_grade = df.groupby('grade').apply(
        lambda g: (g['int_rate'] * g['funded_amnt']).sum() / g['funded_amnt'].sum()
    ).to_dict()

    return {
        'gross_yield': wac,
        'net_yield': wac - expected_loss_rate,
        'spread_to_treasury': wac - TREASURY_5Y,
        'risk_adjusted_spread': wac - expected_loss_rate - TREASURY_5Y,
        'excess_spread': wac - expected_loss_rate - SERVICING_FEE,
        'yield_by_grade': yield_by_grade
    }
```

### 1.9 Delinquency Pipeline Metrics

**Endpoint:** `GET /api/analytics/delinquency`

| Metric | Formula | Implementation |
|--------|---------|----------------|
| **30+ DPD Rate** | Loans 30+ days past due / Total | Early warning |
| **60+ DPD Rate** | Loans 60+ days past due / Total | Serious delinquency |
| **90+ DPD Rate** | Loans 90+ days past due / Total | Near-default |
| **Delinquency Pipeline** | 30+ DPD $ / Total UPB | Dollars at risk |
| **Cure Rate** | Loans cured to current / Total ever delinquent | Recovery likelihood |
| **Roll Rate 30→60** | 60 DPD this month / 30 DPD last month | Deterioration speed |
| **Roll Rate 60→90** | 90 DPD this month / 60 DPD last month | Deterioration speed |
| **Avg Months to Charge-Off** | Avg time from first DPD to charge-off | Loss timing |

```python
def delinquency_metrics(df: pd.DataFrame) -> dict:
    total_count = len(df)
    total_upb = df['funded_amnt'].sum()

    dpd_30_plus = df[df['loan_status'].str.contains('Late|Default', na=False)]
    dpd_60_plus = df[df['loan_status'].str.contains('Late \\(31-120|Late \\(61-120|Default', na=False, regex=True)]
    dpd_90_plus = df[df['loan_status'].str.contains('Late \\(91-120|Default', na=False, regex=True)]

    return {
        'dpd_30_plus_rate': len(dpd_30_plus) / total_count,
        'dpd_30_plus_upb_rate': dpd_30_plus['funded_amnt'].sum() / total_upb,
        'dpd_60_plus_rate': len(dpd_60_plus) / total_count,
        'dpd_60_plus_upb_rate': dpd_60_plus['funded_amnt'].sum() / total_upb,
        'dpd_90_plus_rate': len(dpd_90_plus) / total_count,
        'dpd_90_plus_upb_rate': dpd_90_plus['funded_amnt'].sum() / total_upb,
        'delinquency_pipeline': dpd_30_plus['funded_amnt'].sum() / total_upb
    }
```

### 1.10 Prepayment Analysis

**Endpoint:** `GET /api/analytics/prepayment`

| Metric | Formula | Implementation |
|--------|---------|----------------|
| **CPR (Conditional Prepay Rate)** | Annualized prepay rate | `1 - (1 - SMM)^12` |
| **SMM (Single Monthly Mortality)** | Monthly prepay rate | Prepaid $ / Beginning balance |
| **Voluntary Prepay Rate** | Full payoffs / Total originated | Borrower-initiated |
| **Prepay by Rate Bucket** | CPR grouped by coupon range | Rate sensitivity |
| **Prepay by Seasoning** | CPR by loan age | Seasoning ramp pattern |
| **Avg Prepay Speed by Grade** | CPR per credit grade | Credit quality effect |

```python
def prepayment_metrics(df: pd.DataFrame) -> dict:
    total_originated = df['loan_amnt'].sum()
    fully_paid = df[df['loan_status'] == 'Fully Paid']

    # Prepay by interest rate bucket
    df['rate_bucket'] = pd.cut(df['int_rate'], bins=[0, 0.08, 0.12, 0.16, 0.20, 1.0],
                                labels=['<8%', '8-12%', '12-16%', '16-20%', '20%+'])
    prepay_by_rate = df.groupby('rate_bucket').apply(
        lambda g: len(g[g['loan_status'] == 'Fully Paid']) / len(g)
    ).to_dict()

    # Prepay by grade
    prepay_by_grade = df.groupby('grade').apply(
        lambda g: len(g[g['loan_status'] == 'Fully Paid']) / len(g)
    ).to_dict()

    return {
        'total_prepaid_pct': fully_paid['loan_amnt'].sum() / total_originated,
        'prepay_count_rate': len(fully_paid) / len(df),
        'prepay_by_rate_bucket': prepay_by_rate,
        'prepay_by_grade': prepay_by_grade
    }
```

### 1.11 Vintage & Cohort Analysis

**Endpoint:** `GET /api/analytics/vintage-analysis`

| Metric | Formula | Implementation |
|--------|---------|----------------|
| **Vintage CDR Curve** | CDR at each month since origination | Loss timing pattern |
| **Vintage CPR Curve** | CPR at each month since origination | Prepay timing pattern |
| **Loss Emergence %** | % of lifetime loss by month | When losses materialize |
| **Vintage Comparison** | CDR at month 12/24/36 across vintages | Underwriting trend |
| **Survival Rate** | % still current at month N | Portfolio durability |
| **Cohort IRR (Realized)** | Actual IRR for completed vintages | Realized returns |

```python
def vintage_analysis(df: pd.DataFrame, as_of_date: datetime) -> dict:
    df['loan_age_months'] = ((as_of_date - df['issue_d']).dt.days / 30).astype(int)
    df['vintage'] = df['issue_d'].dt.to_period('Q').astype(str)

    # CDR by vintage at various ages
    vintages = df.groupby('vintage')

    vintage_metrics = {}
    for vintage, group in vintages:
        originated = group['loan_amnt'].sum()
        defaulted = group[group['loan_status'].isin(DEFAULT_STATUSES)]['loan_amnt'].sum()
        prepaid = group[group['loan_status'] == 'Fully Paid']['loan_amnt'].sum()
        current = group[group['loan_status'] == 'Current']['loan_amnt'].sum()

        vintage_metrics[vintage] = {
            'originated': originated,
            'cdr': defaulted / originated,
            'cpr': prepaid / originated,
            'survival_rate': current / originated,
            'avg_age_months': group['loan_age_months'].mean()
        }

    return vintage_metrics
```

### 1.12 Cash Flow & Duration Metrics

**Endpoint:** `GET /api/analytics/cashflow-metrics`

| Metric | Formula | Implementation |
|--------|---------|----------------|
| **Weighted Avg Life (WAL)** | Σ(time × principal) / Total principal | Avg time to receive principal |
| **Effective Duration** | ΔPrice / Δrate | Interest rate sensitivity |
| **Principal Window** | Last payment month - First payment month | Cash flow dispersion |
| **Monthly Cash Yield** | Monthly CF / Current UPB | Periodic return |
| **Payback Period** | Months until cumulative CF = Purchase Price | Liquidity timing |

```python
def cashflow_duration_metrics(df: pd.DataFrame, purchase_price_pct: float = 1.0) -> dict:
    total_upb = df['funded_amnt'].sum()
    wac = (df['int_rate'] * df['funded_amnt']).sum() / total_upb
    wam = (df['remaining_months'] * df['funded_amnt']).sum() / total_upb

    # Weighted Average Life (simplified - assumes level amortization)
    # WAL ≈ (WAM + 1) / 2 for level-pay amortizing loans
    wal = (wam + 1) / 2

    # Approximate duration (modified duration for amortizing loan)
    # Duration ≈ WAL / (1 + WAC/12) for monthly payments
    duration = wal / (1 + wac / 12)

    # Monthly cash yield
    monthly_payment_rate = wac / 12 / (1 - (1 + wac/12) ** -wam)
    monthly_cash_yield = monthly_payment_rate * 12  # Annualized

    return {
        'weighted_avg_life': wal,
        'effective_duration': duration,
        'wam': wam,
        'monthly_cash_yield': monthly_cash_yield,
        'estimated_payback_months': int(purchase_price_pct / monthly_payment_rate)
    }
```

### 1.13 Borrower Quality Metrics

**Endpoint:** `GET /api/analytics/borrower-quality`

| Metric | Formula | Implementation |
|--------|---------|----------------|
| **Avg Annual Income** | Σ(income × UPB) / Σ(UPB) | Weighted repayment capacity |
| **Payment-to-Income (PTI)** | Monthly payment / Monthly income | Affordability |
| **Loan-to-Income (LTI)** | Loan amount / Annual income | Borrower leverage |
| **Employment Length Avg** | Weighted avg years employed | Income stability |
| **Home Ownership Rate** | % homeowners / Total | Stability proxy |
| **Income Verification Rate** | % verified income / Total | Data quality |

```python
def borrower_quality_metrics(df: pd.DataFrame) -> dict:
    total_upb = df['funded_amnt'].sum()

    # Weighted average income
    avg_income = (df['annual_inc'] * df['funded_amnt']).sum() / total_upb

    # Payment-to-Income (PTI)
    df['monthly_income'] = df['annual_inc'] / 12
    df['pti'] = df['installment'] / df['monthly_income']
    avg_pti = (df['pti'] * df['funded_amnt']).sum() / total_upb

    # Loan-to-Income (LTI)
    df['lti'] = df['loan_amnt'] / df['annual_inc']
    avg_lti = (df['lti'] * df['funded_amnt']).sum() / total_upb

    # Employment length (parse "10+ years", "< 1 year", etc.)
    emp_length_map = {'< 1 year': 0.5, '1 year': 1, '2 years': 2, '3 years': 3,
                      '4 years': 4, '5 years': 5, '6 years': 6, '7 years': 7,
                      '8 years': 8, '9 years': 9, '10+ years': 10}
    df['emp_length_years'] = df['emp_length'].map(emp_length_map)
    avg_emp_length = df['emp_length_years'].mean()

    # Home ownership
    homeowner_rate = len(df[df['home_ownership'].isin(['MORTGAGE', 'OWN'])]) / len(df)

    # Income verification
    verified_rate = len(df[df['verification_status'] != 'Not Verified']) / len(df)

    return {
        'avg_annual_income': avg_income,
        'avg_pti': avg_pti,
        'avg_lti': avg_lti,
        'avg_employment_length': avg_emp_length,
        'homeowner_rate': homeowner_rate,
        'income_verified_rate': verified_rate
    }
```

### 1.14 Portfolio Quality Flags

**Endpoint:** `GET /api/analytics/quality-flags`

| Metric | Formula | Implementation |
|--------|---------|----------------|
| **High DTI Rate** | Loans with DTI > 35% / Total | Stretched borrowers |
| **Low FICO Rate** | Loans with FICO < 660 / Total | Subprime exposure |
| **High Rate Loans** | Loans with rate > 20% / Total | High-risk segment |
| **Large Loan Rate** | Loans > $30K / Total | Large exposure concentration |
| **Policy Exception Proxies** | Low FICO + High DTI loans | Potential exceptions |

```python
def quality_flags(df: pd.DataFrame) -> dict:
    total_count = len(df)
    total_upb = df['funded_amnt'].sum()

    high_dti = df[df['dti'] > 35]
    low_fico = df[df['fico_mid'] < 660]
    high_rate = df[df['int_rate'] > 0.20]
    large_loans = df[df['loan_amnt'] > 30000]
    policy_exceptions = df[(df['dti'] > 35) & (df['fico_mid'] < 660)]

    return {
        'high_dti_rate': len(high_dti) / total_count,
        'high_dti_upb_pct': high_dti['funded_amnt'].sum() / total_upb,
        'low_fico_rate': len(low_fico) / total_count,
        'low_fico_upb_pct': low_fico['funded_amnt'].sum() / total_upb,
        'high_rate_loan_pct': len(high_rate) / total_count,
        'large_loan_pct': len(large_loans) / total_count,
        'policy_exception_proxy_pct': len(policy_exceptions) / total_count,
        'flags': {
            'high_dti_warning': len(high_dti) / total_count > 0.15,
            'low_fico_warning': len(low_fico) / total_count > 0.10,
            'concentration_warning': large_loans['funded_amnt'].sum() / total_upb > 0.20
        }
    }
```

### 1.15 Summary API Response

**Endpoint:** `GET /api/analytics/summary`

Returns all Part 1 metrics in a single consolidated response:

```python
@router.get("/summary")
async def get_portfolio_summary(vintage: Optional[str] = None):
    df = load_data()
    if vintage:
        df = df[df['vintage'] == vintage]

    return {
        "pool_summary": {
            "total_upb": df['funded_amnt'].sum(),
            "loan_count": len(df),
            "avg_loan_size": df['funded_amnt'].mean()
        },
        "credit_metrics": calculate_credit_metrics(df),
        "credit_risk": calculate_expected_loss(df),
        "concentration": concentration_metrics(df),
        "yield_analysis": yield_metrics(df, expected_loss_rate),
        "delinquency": delinquency_metrics(df),
        "prepayment": prepayment_metrics(df),
        "vintage_analysis": vintage_analysis(df, datetime.now()),
        "cashflow_duration": cashflow_duration_metrics(df),
        "borrower_quality": borrower_quality_metrics(df),
        "quality_flags": quality_flags(df)
    }
```

### 1.16 Automated Insights Engine

**Endpoint:** `GET /api/analytics/insights`

**Purpose:** Auto-generate key findings that address "what stands out about this portfolio?"

```python
from dataclasses import dataclass
from enum import Enum
from typing import List

class InsightSeverity(Enum):
    INFO = "info"
    WARNING = "warning"
    CRITICAL = "critical"
    POSITIVE = "positive"

@dataclass
class Insight:
    category: str           # "concentration", "performance", "trend", "anomaly"
    severity: InsightSeverity
    title: str              # Short headline
    description: str        # Detailed explanation
    metric_value: float     # The actual value
    benchmark_value: float  # Expected/comparison value
    affected_segment: str   # Which part of portfolio
    recommendation: str     # Suggested action

def generate_insights(df: pd.DataFrame) -> List[Insight]:
    insights = []

    # 1. Concentration Insights
    state_concentration = df.groupby('addr_state')['funded_amnt'].sum()
    top_state_pct = state_concentration.max() / state_concentration.sum()
    if top_state_pct > 0.15:
        insights.append(Insight(
            category="concentration",
            severity=InsightSeverity.WARNING,
            title=f"{state_concentration.idxmax()} represents {top_state_pct:.1%} of portfolio",
            description="Single state concentration exceeds 15% threshold",
            metric_value=top_state_pct,
            benchmark_value=0.15,
            affected_segment=f"State: {state_concentration.idxmax()}",
            recommendation="Consider geographic diversification or concentration limits"
        ))

    # 2. Vintage Performance Anomalies
    vintage_cdr = df.groupby('vintage').apply(calculate_cdr)
    pool_avg_cdr = vintage_cdr.mean()
    for vintage, cdr in vintage_cdr.items():
        if cdr > pool_avg_cdr * 1.5:  # 50% worse than average
            insights.append(Insight(
                category="anomaly",
                severity=InsightSeverity.CRITICAL,
                title=f"{vintage} CDR {cdr:.1%} vs {pool_avg_cdr:.1%} pool average",
                description=f"Vintage performing significantly worse than pool",
                metric_value=cdr,
                benchmark_value=pool_avg_cdr,
                affected_segment=f"Vintage: {vintage}",
                recommendation="Investigate underwriting changes during this period"
            ))

    # 3. Trend Analysis
    recent_vintages = sorted(vintage_cdr.index)[-4:]
    if len(recent_vintages) >= 4:
        trend = vintage_cdr[recent_vintages].diff().mean()
        if trend > 0.01:  # CDR increasing by >1% per quarter
            insights.append(Insight(
                category="trend",
                severity=InsightSeverity.WARNING,
                title=f"CDR increasing {trend:.1%} per quarter",
                description="Default rates trending upward over recent vintages",
                metric_value=trend,
                benchmark_value=0,
                affected_segment="Recent vintages",
                recommendation="Review current underwriting standards"
            ))

    # 4. Recovery Rate Changes
    # 5. Grade Distribution Shifts
    # 6. Purpose Concentration
    # 7. FICO Score Trends
    # ... (additional insight generators)

    return sorted(insights, key=lambda x: x.severity.value, reverse=True)
```

**Response Format:**
```json
{
  "generated_at": "2024-01-15T10:30:00Z",
  "total_insights": 8,
  "critical": 2,
  "warnings": 4,
  "insights": [
    {
      "category": "anomaly",
      "severity": "critical",
      "title": "2016Q2 CDR 18.2% vs 11.1% pool average",
      "description": "Vintage performing 64% worse than pool average",
      "metric_value": 0.182,
      "benchmark_value": 0.111,
      "affected_segment": "Vintage: 2016Q2",
      "recommendation": "Investigate underwriting changes during this period"
    },
    {
      "category": "concentration",
      "severity": "warning",
      "title": "CA + TX = 31% of UPB",
      "description": "Top 2 states exceed 30% concentration threshold",
      "metric_value": 0.31,
      "benchmark_value": 0.30,
      "affected_segment": "States: CA, TX",
      "recommendation": "Consider geographic concentration limits"
    }
  ]
}
```

### 1.17 Dynamic Filtering & Segmentation

**Endpoint:** `POST /api/analytics/filtered`

**Purpose:** Recalculate all metrics for a filtered subset of the portfolio

```python
@dataclass
class FilterCriteria:
    vintage_start: Optional[str] = None      # "2017Q1"
    vintage_end: Optional[str] = None        # "2019Q4"
    grades: Optional[List[str]] = None       # ["A", "B", "C"]
    states: Optional[List[str]] = None       # ["CA", "TX", "NY"]
    purposes: Optional[List[str]] = None     # ["debt_consolidation"]
    term: Optional[int] = None               # 36 or 60
    fico_min: Optional[int] = None           # 660
    fico_max: Optional[int] = None           # 780
    dti_min: Optional[float] = None          # 0.0
    dti_max: Optional[float] = None          # 0.35
    loan_amount_min: Optional[float] = None  # 5000
    loan_amount_max: Optional[float] = None  # 35000
    statuses: Optional[List[str]] = None     # ["Current", "Fully Paid"]
    int_rate_min: Optional[float] = None     # 0.08
    int_rate_max: Optional[float] = None     # 0.18

def apply_filters(df: pd.DataFrame, filters: FilterCriteria) -> pd.DataFrame:
    filtered = df.copy()

    if filters.vintage_start:
        filtered = filtered[filtered['vintage'] >= filters.vintage_start]
    if filters.vintage_end:
        filtered = filtered[filtered['vintage'] <= filters.vintage_end]
    if filters.grades:
        filtered = filtered[filtered['grade'].isin(filters.grades)]
    if filters.states:
        filtered = filtered[filtered['addr_state'].isin(filters.states)]
    if filters.fico_min:
        filtered = filtered[filtered['fico_mid'] >= filters.fico_min]
    if filters.fico_max:
        filtered = filtered[filtered['fico_mid'] <= filters.fico_max]
    # ... additional filters

    return filtered

@router.post("/filtered")
async def get_filtered_analytics(filters: FilterCriteria):
    df = load_data()
    filtered_df = apply_filters(df, filters)

    return {
        "filter_summary": {
            "original_count": len(df),
            "filtered_count": len(filtered_df),
            "original_upb": df['funded_amnt'].sum(),
            "filtered_upb": filtered_df['funded_amnt'].sum(),
            "pct_of_pool": len(filtered_df) / len(df)
        },
        "credit_metrics": calculate_credit_metrics(filtered_df),
        "performance": calculate_performance_metrics(filtered_df),
        "stratifications": calculate_stratifications(filtered_df),
        # ... all other metrics recalculated
    }
```

### 1.18 Cohort Comparison Tool

**Endpoint:** `POST /api/analytics/compare`

**Purpose:** Side-by-side comparison of any two portfolio segments

```python
@dataclass
class ComparisonRequest:
    segment_a: FilterCriteria
    segment_a_name: str  # "2017 Vintages"
    segment_b: FilterCriteria
    segment_b_name: str  # "2019 Vintages"

@router.post("/compare")
async def compare_segments(request: ComparisonRequest):
    df = load_data()

    df_a = apply_filters(df, request.segment_a)
    df_b = apply_filters(df, request.segment_b)

    metrics_a = calculate_all_metrics(df_a)
    metrics_b = calculate_all_metrics(df_b)

    # Calculate deltas
    comparison = []
    metric_pairs = [
        ("total_upb", "Total UPB", "currency"),
        ("loan_count", "Loan Count", "number"),
        ("wac", "WAC", "percent"),
        ("avg_fico", "Avg FICO", "number"),
        ("avg_dti", "Avg DTI", "percent"),
        ("cdr", "CDR", "percent"),
        ("cpr", "CPR", "percent"),
        ("loss_severity", "Loss Severity", "percent"),
    ]

    for key, label, fmt in metric_pairs:
        val_a = metrics_a.get(key, 0)
        val_b = metrics_b.get(key, 0)
        delta = val_b - val_a
        delta_pct = (val_b / val_a - 1) if val_a != 0 else 0

        comparison.append({
            "metric": label,
            "segment_a": val_a,
            "segment_b": val_b,
            "delta": delta,
            "delta_pct": delta_pct,
            "format": fmt
        })

    return {
        "segment_a_name": request.segment_a_name,
        "segment_b_name": request.segment_b_name,
        "segment_a_summary": {
            "loan_count": len(df_a),
            "upb": df_a['funded_amnt'].sum()
        },
        "segment_b_summary": {
            "loan_count": len(df_b),
            "upb": df_b['funded_amnt'].sum()
        },
        "comparison": comparison
    }
```

### 1.19 Data Quality Dashboard

**Endpoint:** `GET /api/analytics/data-quality`

**Purpose:** Comprehensive view of data issues for writeup deliverable

```python
@dataclass
class DataQualityReport:
    total_records: int
    clean_records: int
    dropped_records: int
    drop_rate: float
    issues: List[dict]
    column_completeness: dict
    parsing_errors: dict
    outliers_detected: dict
    recommendations: List[str]

def generate_data_quality_report(raw_df: pd.DataFrame) -> DataQualityReport:
    issues = []
    total = len(raw_df)

    # 1. Missing value analysis
    missing_by_col = raw_df.isnull().sum()
    for col, count in missing_by_col.items():
        if count > 0:
            issues.append({
                "type": "missing_value",
                "column": col,
                "count": int(count),
                "pct": count / total,
                "action": "excluded" if col in REQUIRED_COLS else "imputed"
            })

    # 2. Parsing errors
    parsing_errors = {}
    # Interest rate parsing
    invalid_rates = raw_df[~raw_df['int_rate'].str.match(r'^\d+\.?\d*%?$', na=False)]
    if len(invalid_rates) > 0:
        parsing_errors['int_rate'] = len(invalid_rates)
        issues.append({
            "type": "parsing_error",
            "column": "int_rate",
            "count": len(invalid_rates),
            "sample_values": invalid_rates['int_rate'].head(3).tolist(),
            "action": "parsed_or_excluded"
        })

    # 3. Outlier detection
    outliers = {}
    # FICO outliers
    fico_outliers = raw_df[(raw_df['fico_range_low'] < 300) | (raw_df['fico_range_high'] > 850)]
    if len(fico_outliers) > 0:
        outliers['fico'] = len(fico_outliers)
        issues.append({
            "type": "outlier",
            "column": "fico_range",
            "count": len(fico_outliers),
            "description": "FICO outside valid range (300-850)",
            "action": "excluded"
        })

    # 4. Logical inconsistencies
    future_dates = raw_df[raw_df['issue_d'] > pd.Timestamp.now()]
    if len(future_dates) > 0:
        issues.append({
            "type": "logical_error",
            "column": "issue_d",
            "count": len(future_dates),
            "description": "Issue date in the future",
            "action": "excluded"
        })

    # 5. Column completeness
    completeness = {col: 1 - (missing_by_col[col] / total) for col in raw_df.columns}

    dropped = sum(i['count'] for i in issues if i['action'] == 'excluded')

    return DataQualityReport(
        total_records=total,
        clean_records=total - dropped,
        dropped_records=dropped,
        drop_rate=dropped / total,
        issues=sorted(issues, key=lambda x: x['count'], reverse=True),
        column_completeness=completeness,
        parsing_errors=parsing_errors,
        outliers_detected=outliers,
        recommendations=[
            "Consider imputation for emp_length (12% missing)",
            "Review 2016Q2 vintage data - high anomaly rate",
            "State 'UNK' assigned to 40,533 loans - investigate source"
        ]
    )
```

### 1.20 Time Series Trend Analysis

**Endpoint:** `GET /api/analytics/trends`

**Purpose:** Show how metrics evolve over time

```python
@router.get("/trends")
async def get_trends(metric: str = "cdr", granularity: str = "quarter"):
    df = load_data()

    # Group by time period
    if granularity == "quarter":
        df['period'] = df['issue_d'].dt.to_period('Q').astype(str)
    elif granularity == "year":
        df['period'] = df['issue_d'].dt.to_period('Y').astype(str)
    else:  # month
        df['period'] = df['issue_d'].dt.to_period('M').astype(str)

    trends = []
    periods = sorted(df['period'].unique())

    for period in periods:
        period_df = df[df['period'] == period]
        value = calculate_metric(period_df, metric)
        trends.append({
            "period": period,
            "value": value,
            "loan_count": len(period_df),
            "upb": period_df['funded_amnt'].sum()
        })

    # Calculate trend statistics
    values = [t['value'] for t in trends]
    trend_direction = "increasing" if values[-1] > values[0] else "decreasing"
    trend_slope = (values[-1] - values[0]) / len(values)

    return {
        "metric": metric,
        "granularity": granularity,
        "data_points": trends,
        "statistics": {
            "min": min(values),
            "max": max(values),
            "mean": sum(values) / len(values),
            "latest": values[-1],
            "trend_direction": trend_direction,
            "trend_slope": trend_slope
        }
    }
```

**Available Trend Metrics:**
- `origination_volume` - UPB and count over time
- `wac` - Weighted average coupon trend
- `avg_fico` - Credit quality trend
- `avg_dti` - Leverage trend
- `cdr_at_12` - CDR at month 12 for each vintage
- `cpr` - Prepayment trend
- `loss_severity` - Recovery trend

### 1.21 Correlation Analysis

**Endpoint:** `GET /api/analytics/correlations`

**Purpose:** Identify relationships between variables

```python
@router.get("/correlations")
async def get_correlations(target: str = "default_flag"):
    df = load_data()

    # Create default flag
    df['default_flag'] = df['loan_status'].isin(DEFAULT_STATUSES).astype(int)

    # Numeric columns for correlation
    numeric_cols = ['fico_mid', 'dti', 'int_rate', 'loan_amnt', 'annual_inc',
                    'emp_length_years', 'installment']

    correlations = {}
    for col in numeric_cols:
        if col in df.columns:
            corr = df[col].corr(df[target])
            correlations[col] = {
                "correlation": corr,
                "strength": "strong" if abs(corr) > 0.5 else "moderate" if abs(corr) > 0.3 else "weak",
                "direction": "positive" if corr > 0 else "negative"
            }

    # Sort by absolute correlation strength
    sorted_correlations = sorted(
        correlations.items(),
        key=lambda x: abs(x[1]['correlation']),
        reverse=True
    )

    return {
        "target_variable": target,
        "correlations": dict(sorted_correlations),
        "strongest_predictor": sorted_correlations[0][0],
        "interpretation": generate_correlation_interpretation(sorted_correlations)
    }

def generate_correlation_interpretation(correlations: List) -> List[str]:
    interpretations = []
    for col, data in correlations[:5]:
        corr = data['correlation']
        if col == 'fico_mid':
            interpretations.append(f"FICO score has {data['strength']} negative correlation ({corr:.2f}) - higher FICO = lower default")
        elif col == 'int_rate':
            interpretations.append(f"Interest rate has {data['strength']} positive correlation ({corr:.2f}) - pricing reflects risk")
        elif col == 'dti':
            interpretations.append(f"DTI has {data['strength']} positive correlation ({corr:.2f}) - leveraged borrowers default more")
        # ... more interpretations
    return interpretations
```

### 1.22 Loan-Level Drill-Down

**Endpoint:** `GET /api/analytics/loans`

**Purpose:** Access individual loan details for any segment

```python
@router.get("/loans")
async def get_loans(
    filters: FilterCriteria = None,
    page: int = 1,
    page_size: int = 50,
    sort_by: str = "loan_amnt",
    sort_desc: bool = True,
    search: str = None  # Search by loan_id
):
    df = load_data()

    if filters:
        df = apply_filters(df, filters)

    if search:
        df = df[df['id'].str.contains(search, case=False, na=False)]

    # Sort
    df = df.sort_values(sort_by, ascending=not sort_desc)

    # Paginate
    total = len(df)
    start = (page - 1) * page_size
    end = start + page_size
    page_df = df.iloc[start:end]

    # Select columns for display
    display_cols = ['id', 'loan_amnt', 'int_rate', 'grade', 'term', 'issue_d',
                    'loan_status', 'fico_mid', 'dti', 'addr_state', 'purpose',
                    'annual_inc', 'emp_length', 'home_ownership']

    return {
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size,
        "loans": page_df[display_cols].to_dict(orient='records')
    }

@router.get("/loans/{loan_id}")
async def get_loan_detail(loan_id: str):
    df = load_data()
    loan = df[df['id'] == loan_id]

    if len(loan) == 0:
        raise HTTPException(status_code=404, detail="Loan not found")

    return loan.iloc[0].to_dict()
```

### 1.23 Custom Stratification Builder

**Endpoint:** `POST /api/analytics/custom-strat`

**Purpose:** Create user-defined groupings

```python
@dataclass
class CustomBucket:
    name: str
    min_value: Optional[float] = None
    max_value: Optional[float] = None
    values: Optional[List[str]] = None  # For categorical

@dataclass
class CustomStratRequest:
    name: str                    # "FICO Tiers"
    column: str                  # "fico_mid"
    buckets: List[CustomBucket]  # User-defined buckets

@router.post("/custom-strat")
async def create_custom_stratification(request: CustomStratRequest):
    df = load_data()

    # Apply custom bucketing
    def assign_bucket(value):
        for bucket in request.buckets:
            if bucket.values and value in bucket.values:
                return bucket.name
            if bucket.min_value is not None and bucket.max_value is not None:
                if bucket.min_value <= value < bucket.max_value:
                    return bucket.name
            elif bucket.min_value is not None and value >= bucket.min_value:
                return bucket.name
            elif bucket.max_value is not None and value < bucket.max_value:
                return bucket.name
        return "Other"

    df['custom_bucket'] = df[request.column].apply(assign_bucket)

    # Calculate stratification
    strat = df.groupby('custom_bucket').agg({
        'funded_amnt': ['sum', 'count', 'mean'],
        'int_rate': 'mean',
        'fico_mid': 'mean',
        'loan_status': lambda x: (x.isin(DEFAULT_STATUSES)).mean()  # CDR
    }).reset_index()

    total_upb = df['funded_amnt'].sum()

    result = []
    for _, row in strat.iterrows():
        result.append({
            "bucket": row['custom_bucket'],
            "upb": row[('funded_amnt', 'sum')],
            "count": row[('funded_amnt', 'count')],
            "pct_of_pool": row[('funded_amnt', 'sum')] / total_upb,
            "avg_loan_size": row[('funded_amnt', 'mean')],
            "avg_rate": row[('int_rate', 'mean')],
            "avg_fico": row[('fico_mid', 'mean')],
            "cdr": row[('loan_status', '<lambda>')]
        })

    return {
        "stratification_name": request.name,
        "column": request.column,
        "buckets": result
    }
```

**Example Request:**
```json
{
  "name": "Risk Tiers",
  "column": "fico_mid",
  "buckets": [
    {"name": "Subprime", "max_value": 660},
    {"name": "Near-Prime", "min_value": 660, "max_value": 700},
    {"name": "Prime", "min_value": 700, "max_value": 750},
    {"name": "Super-Prime", "min_value": 750}
  ]
}
```

### 1.24 Loss Timing Analysis

**Endpoint:** `GET /api/analytics/loss-timing`

**Purpose:** When do losses emerge? (Critical for cash flow modeling)

```python
@router.get("/loss-timing")
async def get_loss_timing(vintage: str = None):
    df = load_data()

    if vintage:
        df = df[df['vintage'] == vintage]

    # Get defaulted loans
    defaults = df[df['loan_status'].isin(DEFAULT_STATUSES)]

    # Calculate months to default
    defaults['months_to_default'] = (
        (defaults['last_pymnt_d'] - defaults['issue_d']).dt.days / 30
    ).astype(int)

    # Loss emergence curve
    max_months = 60
    emergence_curve = []
    total_defaults = len(defaults)

    for month in range(1, max_months + 1):
        defaults_by_month = len(defaults[defaults['months_to_default'] <= month])
        emergence_curve.append({
            "month": month,
            "cumulative_defaults": defaults_by_month,
            "pct_of_lifetime_defaults": defaults_by_month / total_defaults if total_defaults > 0 else 0
        })

    # Key statistics
    median_months = defaults['months_to_default'].median()
    mean_months = defaults['months_to_default'].mean()
    pct_by_12 = len(defaults[defaults['months_to_default'] <= 12]) / total_defaults
    pct_by_24 = len(defaults[defaults['months_to_default'] <= 24]) / total_defaults

    return {
        "vintage": vintage or "All",
        "total_defaults": total_defaults,
        "emergence_curve": emergence_curve,
        "statistics": {
            "median_months_to_default": median_months,
            "mean_months_to_default": mean_months,
            "pct_defaults_by_month_12": pct_by_12,
            "pct_defaults_by_month_24": pct_by_24,
            "pct_defaults_by_month_36": len(defaults[defaults['months_to_default'] <= 36]) / total_defaults
        },
        "interpretation": f"50% of defaults occur by month {int(median_months)}, "
                         f"{pct_by_24:.0%} by month 24"
    }
```

### 1.25 Statistical Distribution Analysis

**Endpoint:** `GET /api/analytics/distributions`

**Purpose:** Understand distribution shape, not just averages

```python
@router.get("/distributions")
async def get_distributions(column: str = "fico_mid", by_segment: str = None):
    df = load_data()

    def calculate_distribution_stats(series: pd.Series) -> dict:
        return {
            "count": len(series),
            "mean": series.mean(),
            "median": series.median(),
            "std": series.std(),
            "min": series.min(),
            "max": series.max(),
            "percentiles": {
                "p10": series.quantile(0.10),
                "p25": series.quantile(0.25),
                "p50": series.quantile(0.50),
                "p75": series.quantile(0.75),
                "p90": series.quantile(0.90)
            },
            "histogram": create_histogram(series, bins=20)
        }

    def create_histogram(series: pd.Series, bins: int) -> List[dict]:
        hist, bin_edges = np.histogram(series.dropna(), bins=bins)
        return [
            {
                "bin_start": bin_edges[i],
                "bin_end": bin_edges[i + 1],
                "count": int(hist[i]),
                "pct": hist[i] / len(series)
            }
            for i in range(len(hist))
        ]

    if by_segment:
        # Distribution by segment (e.g., by grade)
        distributions = {}
        for segment_value in df[by_segment].unique():
            segment_df = df[df[by_segment] == segment_value]
            distributions[segment_value] = calculate_distribution_stats(segment_df[column])
        return {
            "column": column,
            "segmented_by": by_segment,
            "distributions": distributions
        }
    else:
        return {
            "column": column,
            "distribution": calculate_distribution_stats(df[column])
        }
```

### 1.26 Export & Reporting

**Endpoint:** `GET /api/analytics/export/{format}`

**Purpose:** Generate deliverables for presentation

```python
from fastapi.responses import FileResponse, StreamingResponse
import io

@router.get("/export/excel")
async def export_excel(filters: FilterCriteria = None):
    df = load_data()
    if filters:
        df = apply_filters(df, filters)

    output = io.BytesIO()
    with pd.ExcelWriter(output, engine='openpyxl') as writer:
        # Summary sheet
        summary_df = pd.DataFrame([calculate_all_metrics(df)])
        summary_df.to_excel(writer, sheet_name='Summary', index=False)

        # Stratification sheets
        for strat_type in ['grade', 'term', 'purpose', 'addr_state', 'vintage']:
            strat_df = calculate_stratification(df, strat_type)
            strat_df.to_excel(writer, sheet_name=f'Strat_{strat_type}', index=False)

        # Vintage performance
        vintage_perf = calculate_vintage_performance(df)
        vintage_perf.to_excel(writer, sheet_name='Vintage_Performance', index=False)

        # Raw data sample (first 10K rows)
        df.head(10000).to_excel(writer, sheet_name='Loan_Sample', index=False)

    output.seek(0)
    return StreamingResponse(
        output,
        media_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        headers={'Content-Disposition': 'attachment; filename=portfolio_analysis.xlsx'}
    )

@router.get("/export/pdf")
async def export_pdf_report():
    # Generate PDF using reportlab or weasyprint
    # Include: executive summary, key charts, insights
    pass

@router.get("/export/csv")
async def export_csv(filters: FilterCriteria = None, columns: List[str] = None):
    df = load_data()
    if filters:
        df = apply_filters(df, filters)
    if columns:
        df = df[columns]

    output = io.StringIO()
    df.to_csv(output, index=False)
    output.seek(0)

    return StreamingResponse(
        iter([output.getvalue()]),
        media_type='text/csv',
        headers={'Content-Disposition': 'attachment; filename=portfolio_data.csv'}
    )
```

### 1.27 Part 1 Visualizations

#### V1.1: Pool Composition Donut Charts
**Component:** `PoolCompositionCharts.tsx`
**Chart Type:** Recharts `PieChart` with inner radius (donut)

```
┌─────────────────────────────────────────────────────────────┐
│  Pool Composition                                           │
├─────────────────┬─────────────────┬─────────────────────────┤
│   By Grade      │    By Term      │      By Purpose         │
│                 │                 │                         │
│     ┌───┐       │     ┌───┐       │        ┌───┐            │
│   ╱A│   │B╲     │   ╱36│   │60╲   │   ╱Debt│   │CC╲         │
│  ├──┤   ├──┤    │  ├──┤   ├──┤   │  ├────┤   ├──┤         │
│   ╲C│   │D╱     │   ╲mo│   │mo╱   │   ╲Cons│   │  ╱         │
│     └───┘       │     └───┘       │        └───┘            │
│                 │                 │                         │
│  Center: $XXB   │  Center: $XXB   │    Center: $XXB         │
│  Total UPB      │  Total UPB      │    Total UPB            │
└─────────────────┴─────────────────┴─────────────────────────┘
```

**Data Format:**
```typescript
interface DonutData {
  name: string;      // "Grade A", "36 months"
  value: number;     // UPB in dollars
  percent: number;   // % of total
  color: string;     // Segment color
}
```

**Interactivity:**
- Hover: Show tooltip with exact UPB and count
- Click segment: Filter entire dashboard to that segment

---

#### V1.2: Geographic Heatmap
**Component:** `GeographicHeatmap.tsx`
**Chart Type:** US State choropleth map (react-simple-maps + d3-scale)

```
┌─────────────────────────────────────────────────────────────┐
│  Geographic Distribution                     [UPB ▼] [CDR] │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│            ┌──┐                                             │
│         ┌──┤WA├──┐     ┌──┐                                │
│      ┌──┤OR├──┤MT├─────┤ND├──┐                             │
│      │  └──┘  └──┘     └──┘  │                             │
│   ┌──┤                       ├──┐                          │
│   │CA│    (Colored by UPB    │  │     Legend:              │
│   │██│     or CDR with       │NY│     ░░ Low               │
│   │██│     gradient)         │▓▓│     ▒▒ Medium            │
│   └──┤                       ├──┘     ▓▓ High              │
│      └───────────────────────┘        ██ Very High         │
│                                                             │
│  Top 5 States: CA ($2.1B), TX ($1.8B), NY ($1.5B)...       │
└─────────────────────────────────────────────────────────────┘
```

**Toggle Options:**
- UPB (absolute dollar volume)
- Loan Count
- CDR (default rate by state)
- Avg FICO (credit quality by state)

---

#### V1.3: Vintage Performance Curves
**Component:** `VintagePerformanceChart.tsx`
**Chart Type:** Recharts `LineChart` with multiple series

```
┌─────────────────────────────────────────────────────────────┐
│  Cumulative Default Rate by Vintage                         │
├─────────────────────────────────────────────────────────────┤
│  CDR%                                                       │
│  20% ┤                                           ╱──2015Q1  │
│      │                                      ╱───╱           │
│  15% ┤                                 ╱───╱    ──2016Q1    │
│      │                            ╱───╱                     │
│  10% ┤                       ╱───╱          ────2017Q1      │
│      │                  ╱───╱                               │
│   5% ┤             ╱───╱                    ─ ─ 2018Q1      │
│      │        ╱───╱                                         │
│   0% ┼───────┴────┬────┬────┬────┬────┬────┬────┬────┬────│
│      0    6    12   18   24   30   36   42   48   54   60  │
│                        Months Since Origination             │
└─────────────────────────────────────────────────────────────┘
```

**Features:**
- Line per vintage (color-coded)
- X-axis: Months since origination (loan age)
- Y-axis: Cumulative default rate
- Toggle between CDR and CPR views
- Vintage selector to show/hide specific lines

---

#### V1.4: Credit Distribution Histograms
**Component:** `CreditDistributionCharts.tsx`
**Chart Type:** Recharts `BarChart` (histogram style)

```
┌─────────────────────────────────────────────────────────────┐
│  FICO Score Distribution                                    │
├─────────────────────────────────────────────────────────────┤
│  % of Pool                                                  │
│  25% ┤           ████                                       │
│      │           ████                                       │
│  20% ┤      ████ ████ ████                                 │
│      │      ████ ████ ████                                 │
│  15% ┤ ████ ████ ████ ████ ████                            │
│      │ ████ ████ ████ ████ ████                            │
│  10% ┤ ████ ████ ████ ████ ████ ████                       │
│      │ ████ ████ ████ ████ ████ ████ ████                  │
│   5% ┤ ████ ████ ████ ████ ████ ████ ████ ████             │
│   0% ┼──┬────┬────┬────┬────┬────┬────┬────┬────┬──────────│
│      <660 660  680  700  720  740  760  780  800+          │
│                        FICO Score                           │
│                                                             │
│  Weighted Avg: 702 │ Median: 698 │ Std Dev: 42             │
└─────────────────────────────────────────────────────────────┘
```

**Additional Histograms:**
- DTI Distribution (buckets: <10%, 10-20%, 20-30%, 30-40%, 40%+)
- Interest Rate Distribution (buckets: <8%, 8-12%, 12-16%, 16-20%, 20%+)
- Loan Size Distribution (buckets: <$5K, $5-15K, $15-25K, $25-35K, $35K+)

---

#### V1.5: Roll Rate Heatmap
**Component:** `RollRateHeatmap.tsx`
**Chart Type:** Custom table with color-coded cells

```
┌─────────────────────────────────────────────────────────────┐
│  Delinquency Transition Matrix (Monthly Roll Rates)         │
├─────────────────────────────────────────────────────────────┤
│              │ Current │ 30 DPD │ 60 DPD │ 90+ DPD│Charged │
│              │         │        │        │        │  Off   │
├──────────────┼─────────┼────────┼────────┼────────┼────────┤
│   Current    │  ░░95%  │  ▒▒4%  │  ▒0.5% │  ▒0.3% │  ▒0.2% │
├──────────────┼─────────┼────────┼────────┼────────┼────────┤
│   30 DPD     │  ░░40%  │  ▓▓30% │  ▓▓25% │  ▒▒3%  │  ▒▒2%  │
├──────────────┼─────────┼────────┼────────┼────────┼────────┤
│   60 DPD     │  ░░10%  │  ▒▒15% │  ▓▓35% │  ▓▓30% │  ▓▓10% │
├──────────────┼─────────┼────────┼────────┼────────┼────────┤
│   90+ DPD    │  ░░5%   │  ░░5%  │  ▒▒10% │  ██50% │  ██30% │
└──────────────┴─────────┴────────┴────────┴────────┴────────┘

 Color Scale:  ░░ 0-20%  ▒▒ 20-40%  ▓▓ 40-60%  ██ 60%+
```

**Features:**
- Color intensity = transition probability
- Hover: Show exact percentage and loan count
- Diagonal = loans staying in same bucket

---

#### V1.6: Key Metrics Dashboard Cards
**Component:** `MetricsDashboard.tsx`
**Chart Type:** KPI cards with sparklines

```
┌───────────────┬───────────────┬───────────────┬───────────────┐
│  Total UPB    │  Loan Count   │  WAC          │  Avg FICO     │
│               │               │               │               │
│  $24.7B       │  2,260,701    │  13.24%       │  702          │
│  ───────      │  ───────      │  ~~~──        │  ───~~        │
│  ↑ vs 2017    │  ↓ -12%       │  ↓ -45bps     │  ↑ +8 pts     │
└───────────────┴───────────────┴───────────────┴───────────────┘
┌───────────────┬───────────────┬───────────────┬───────────────┐
│  WAM          │  WALA         │  Avg DTI      │  CDR (Pool)   │
│               │               │               │               │
│  38 months    │  22 months    │  18.2%        │  11.4%        │
│  ───────      │  ───────      │  ───────      │  ╱──────      │
│  (avg term)   │  (seasoning)  │  Healthy      │  ↑ +2.1%      │
└───────────────┴───────────────┴───────────────┴───────────────┘
```

**Sparkline:** Mini trend chart (last 8 vintages) embedded in each card

---

#### V1.7: Credit Risk Summary Panel
**Component:** `CreditRiskPanel.tsx`
**Chart Type:** KPI cards + risk gauge

```
┌─────────────────────────────────────────────────────────────┐
│  Credit Risk Summary                                        │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │           EXPECTED LOSS GAUGE                        │   │
│  │                                                      │   │
│  │              ╭───────────────╮                       │   │
│  │         ╱    │     2.8%      │    ╲                  │   │
│  │       ╱ LOW  │    Expected   │ HIGH ╲                │   │
│  │      └───────┴───────────────┴───────┘               │   │
│  │          0%      2%      4%      6%                  │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
│  ┌──────────────┬──────────────┬──────────────┐            │
│  │     PD       │     LGD      │     EAD      │            │
│  │    4.2%      │    67%       │   $24.7B     │            │
│  │ Prob Default │ Loss Given   │ Exposure at  │            │
│  │              │ Default      │ Default      │            │
│  └──────────────┴──────────────┴──────────────┘            │
│                                                             │
│  Expected Loss = PD × LGD × EAD = $691M                    │
└─────────────────────────────────────────────────────────────┘
```

---

#### V1.8: Concentration Risk Dashboard
**Component:** `ConcentrationDashboard.tsx`
**Chart Type:** Treemap + HHI gauge

```
┌─────────────────────────────────────────────────────────────┐
│  Concentration Risk Analysis                                │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  Geographic Concentration (Treemap)     │ HHI: 842         │
│  ┌──────────────────────────────────┐   │ ░░░░░●────────   │
│  │ ████████████ │ ▓▓▓▓▓▓▓ │ ░░░░░  │   │ 0   1500   2500  │
│  │     CA       │   TX    │  NY    │   │ Diversified      │
│  │    18.2%     │  12.1%  │  9.8%  │   │                   │
│  ├──────────────┴─────────┴────────┤   │                   │
│  │ ░░░░░ │ ░░░░ │ ░░░ │ ░░ │ Other │   │                   │
│  │  FL   │  IL  │ PA  │ OH │ 32.1% │   │                   │
│  │ 7.2%  │ 5.4% │4.8% │4.2%│       │   │                   │
│  └──────────────────────────────────┘   │                   │
│                                                             │
│  Purpose Concentration                  │ HHI: 2,180       │
│  ┌──────────────────────────────────┐   │ ──────●────────  │
│  │ ████████████████████ │ ▓▓▓▓▓▓▓▓ │   │ 0   1500   2500  │
│  │   Debt Consolidation │   Credit │   │ Moderate         │
│  │        52.3%         │   Card   │   │                   │
│  │                      │   24.1%  │   │                   │
│  └──────────────────────────────────┘   │                   │
│                                                             │
│  ⚠ Warning: Purpose HHI > 2000 indicates concentration     │
└─────────────────────────────────────────────────────────────┘
```

---

#### V1.9: Yield Analysis Chart
**Component:** `YieldAnalysisChart.tsx`
**Chart Type:** Stacked bar + waterfall

```
┌─────────────────────────────────────────────────────────────┐
│  Yield Decomposition                                        │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  Gross to Net Yield Waterfall:                              │
│                                                             │
│  14% ┤ ████                                                 │
│      │ ████  -2.8%                                         │
│  12% ┤ ████ ▒▒▒▒▒                                          │
│      │ ████ ▒▒▒▒▒  -1.0%                                   │
│  10% ┤ ████ ▒▒▒▒▒ ░░░░░                                    │
│      │ ████ ▒▒▒▒▒ ░░░░░  -0.5%                             │
│   8% ┤ ████ ▒▒▒▒▒ ░░░░░ ▓▓▓▓▓                              │
│      │ ████ ▒▒▒▒▒ ░░░░░ ▓▓▓▓▓                              │
│   6% ┤ WAC  Loss  Svc   Other  NET                         │
│      │13.2% -2.8% -1.0% -0.5%  8.9%                        │
│   0% ┼──────────────────────────────────────────────────────│
│                                                             │
│  ████ Gross Yield (WAC)    ▒▒▒▒ Expected Loss              │
│  ░░░░ Servicing (1%)       ▓▓▓▓ Net Yield                  │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│  Yield by Grade                                             │
├─────────────────────────────────────────────────────────────┤
│      │                                                      │
│  25% ┤                                         ████         │
│      │                                    ████ ████         │
│  20% ┤                               ████ ████ ████         │
│      │                          ████ ████ ████ ████         │
│  15% ┤                     ████ ████ ████ ████ ████         │
│      │                ████ ████ ████ ████ ████ ████         │
│  10% ┤           ████ ████ ████ ████ ████ ████ ████         │
│      │      ████ ████ ████ ████ ████ ████ ████ ████         │
│   5% ┤ ████ ████ ████ ████ ████ ████ ████ ████ ████         │
│   0% ┼──┬────┬────┬────┬────┬────┬────┬────┬────────────────│
│        A    B    C    D    E    F    G                      │
│                       Grade                                 │
│                                                             │
│  ████ Gross Yield    ░░░░ Net Yield (after expected loss)  │
└─────────────────────────────────────────────────────────────┘
```

---

#### V1.10: Delinquency Pipeline Chart
**Component:** `DelinquencyPipeline.tsx`
**Chart Type:** Funnel chart + trend lines

```
┌─────────────────────────────────────────────────────────────┐
│  Delinquency Pipeline                                       │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  Current Status Funnel:          Delinquency Trend:         │
│                                                             │
│  ┌──────────────────────────┐    │ DPD%                     │
│  │██████████████████████████│    │  6% ┤     ╱──30+         │
│  │      Current: 85.2%      │    │     │    ╱               │
│  └──────────────────────────┘    │  4% ┤   ╱  ╱──60+        │
│        ↓ 4.2% flow               │     │  ╱  ╱              │
│  ┌──────────────────────┐        │  2% ┤ ╱  ╱   ╱──90+      │
│  │░░░░░░░░░░░░░░░░░░░░░░│        │     │╱  ╱   ╱            │
│  │    30 DPD: 4.8%      │        │  0% ┼───┬───┬───┬───┬─── │
│  └──────────────────────┘        │    Q1  Q2  Q3  Q4  Q1    │
│        ↓ 2.1% flow               │                          │
│  ┌────────────────────┐          │                          │
│  │▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓│          │  Cure Rate: 42%         │
│  │   60 DPD: 2.3%     │          │  Avg Months to CO: 4.2   │
│  └────────────────────┘          │                          │
│        ↓ 1.5% flow               │                          │
│  ┌──────────────────┐            │                          │
│  │████████████████████│          │                          │
│  │  90+ DPD: 1.8%   │            │                          │
│  └──────────────────┘            │                          │
│        ↓                         │                          │
│  ┌────────────────┐              │                          │
│  │▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒│              │                          │
│  │ Charged Off:   │              │                          │
│  │    5.9%        │              │                          │
│  └────────────────┘              │                          │
└─────────────────────────────────────────────────────────────┘
```

---

#### V1.11: Borrower Quality Dashboard
**Component:** `BorrowerQualityDashboard.tsx`
**Chart Type:** Scatter plot + distribution charts

```
┌─────────────────────────────────────────────────────────────┐
│  Borrower Quality Analysis                                  │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  FICO vs DTI Scatter (sized by UPB, colored by status):    │
│                                                             │
│  DTI%                                                       │
│  50% ┤  ○  ○    ○      ○  ●         ● = Default            │
│      │    ○  ○ ○ ○  ○  ○  ●  ●      ○ = Current            │
│  40% ┤  ○ ○○ ○○○○○○ ○○ ○  ○  ●                             │
│      │   ○○○○○○○○○○○○○○○ ○○  ○                              │
│  30% ┤  ○○○○○○○○○○○○○○○○○○○  ○                              │
│      │   ○○○○○○○○○○○○○○○○○○○○                               │
│  20% ┤    ○○○○○○○○○○○○○○○○○○                                │
│      │      ○○○○○○○○○○○○○○                                  │
│  10% ┤         ○○○○○○○○○                                    │
│   0% ┼────┬────┬────┬────┬────┬────┬────┬────┬──────────────│
│      620  660  700  740  780  820                           │
│                    FICO Score                               │
│                                                             │
├─────────────────────────────────────────────────────────────┤
│  ┌─────────────────┬─────────────────┬─────────────────┐   │
│  │ Avg PTI: 12.4%  │ Avg LTI: 0.32x  │ Avg Income:     │   │
│  │ ░░░░░●─────     │ ░░░░●──────     │ $78,450         │   │
│  │ 0%   15%   30%  │ 0x  0.5x  1.0x  │ ▓▓▓▓▓▓░░░░░     │   │
│  │ Payment/Income  │ Loan/Income     │ vs. National    │   │
│  └─────────────────┴─────────────────┴─────────────────┘   │
│                                                             │
│  ┌─────────────────┬─────────────────┬─────────────────┐   │
│  │ Homeowner: 68%  │ Verified: 72%   │ Emp 5+ Yrs: 54% │   │
│  │ ██████████░░░░  │ ████████████░░  │ ██████████░░░░  │   │
│  └─────────────────┴─────────────────┴─────────────────┘   │
└─────────────────────────────────────────────────────────────┘
```

---

#### V1.12: Quality Flags Alert Panel
**Component:** `QualityFlagsPanel.tsx`
**Chart Type:** Alert cards with thresholds

```
┌─────────────────────────────────────────────────────────────┐
│  Portfolio Quality Flags                                    │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │ ⚠ HIGH DTI EXPOSURE                          18.2%  │   │
│  │   ░░░░░░░░░░░░░░░░░░░●────                   > 15%  │   │
│  │   Loans with DTI > 35%         Threshold ─────┘     │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │ ✓ LOW FICO EXPOSURE                           8.4%  │   │
│  │   ░░░░░░░░░●──────────────                   < 10%  │   │
│  │   Loans with FICO < 660                             │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │ ✓ LARGE LOAN CONCENTRATION                   12.1%  │   │
│  │   ░░░░░░░░░░░░░●──────────                   < 20%  │   │
│  │   Loans > $30K as % of UPB                          │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │ ⚠ HIGH RATE LOANS                            22.4%  │   │
│  │   ░░░░░░░░░░░░░░░░░░░░░░░●                   > 20%  │   │
│  │   Loans with rate > 20%                             │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
│  Summary: 2 of 4 flags triggered                            │
└─────────────────────────────────────────────────────────────┘
```

---

#### V1.13: Prepayment Analysis Charts
**Component:** `PrepaymentAnalysis.tsx`
**Chart Type:** Line charts + grouped bar

```
┌─────────────────────────────────────────────────────────────┐
│  Prepayment Behavior Analysis                               │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  CPR by Loan Age (Seasoning Ramp):                         │
│                                                             │
│  CPR%                                                       │
│  25% ┤                    ●────●────●────●────●             │
│      │               ●───●                                  │
│  20% ┤          ●───●                                       │
│      │      ●──●                                            │
│  15% ┤   ●──●                                               │
│      │  ●                                                   │
│  10% ┤ ●                                                    │
│      │●                                                     │
│   5% ┤                                                      │
│   0% ┼──┬────┬────┬────┬────┬────┬────┬────┬────┬──────────│
│      0   6   12   18   24   30   36   42   48   54         │
│                    Loan Age (Months)                        │
│                                                             │
├─────────────────────────────────────────────────────────────┤
│  Prepay Rate by Interest Rate:      │ Prepay Rate by Grade: │
│                                     │                       │
│  30% ┤ ████                         │ 30% ┤ ████            │
│      │ ████ ████                    │     │ ████ ████       │
│  20% ┤ ████ ████ ████               │ 20% ┤ ████ ████ ████  │
│      │ ████ ████ ████ ████          │     │ ████ ████ ████  │
│  10% ┤ ████ ████ ████ ████ ████     │ 10% ┤ ████ ████ ████  │
│   0% ┼──┬────┬────┬────┬────┬───    │  0% ┼──┬────┬────┬─── │
│      <8% 8-12 12-16 16-20 >20%      │      A   B   C   D-G  │
└─────────────────────────────────────────────────────────────┘
```

---

#### V1.14: Cash Flow Duration Metrics
**Component:** `DurationMetrics.tsx`
**Chart Type:** Timeline + KPI cards

```
┌─────────────────────────────────────────────────────────────┐
│  Cash Flow Timing & Duration                                │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  Principal Repayment Timeline:                              │
│                                                             │
│  % of │                                                     │
│  UPB  │████████████████████████████████████░░░░░░░░░░░░░░  │
│  Paid │ ↑                      ↑                      ↑    │
│       │ WAL: 22mo              50% paid               100%  │
│       │                        by mo 28               mo 60 │
│       └────┬────┬────┬────┬────┬────┬────┬────┬────┬───────│
│            0   12   24   36   48   60                       │
│                        Month                                │
│                                                             │
│  ┌──────────────┬──────────────┬──────────────┬───────────┐│
│  │ WAL          │ Duration     │ Payback      │ Monthly   ││
│  │ 22 months    │ 1.8 years    │ 18 months    │ Cash Yld  ││
│  │              │              │ (at 95%)     │ 14.2%     ││
│  │ Weighted Avg │ Interest     │ Time to      │ Annualized││
│  │ Life         │ Rate Risk    │ Recover $    │ Cash/UPB  ││
│  └──────────────┴──────────────┴──────────────┴───────────┘│
└─────────────────────────────────────────────────────────────┘
```

---

#### V1.15: Automated Insights Panel
**Component:** `InsightsPanel.tsx`
**Chart Type:** Alert cards with severity indicators

```
┌─────────────────────────────────────────────────────────────┐
│  Key Portfolio Insights                    [8 insights]     │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │ 🔴 CRITICAL                                          │   │
│  │ 2016Q2 CDR 18.2% vs 11.1% pool average              │   │
│  │ Vintage performing 64% worse than pool average.      │   │
│  │ Segment: Vintage 2016Q2 ($1.2B, 89K loans)          │   │
│  │ → Investigate underwriting changes during this period│   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │ 🔴 CRITICAL                                          │   │
│  │ Debt consolidation purpose = 52% of pool            │   │
│  │ Purpose concentration exceeds 50% threshold.         │   │
│  │ Segment: Purpose: debt_consolidation                 │   │
│  │ → Consider purpose diversification limits            │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │ ⚠️ WARNING                                           │   │
│  │ CA + TX = 31% of UPB (geographic concentration)     │   │
│  │ Top 2 states exceed 30% concentration threshold.     │   │
│  │ → Consider geographic concentration limits           │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │ ✅ POSITIVE                                          │   │
│  │ Recovery rates improving: 34% → 41% over 3 years    │   │
│  │ Collections performance trending favorably.          │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
│  [ Show All 8 Insights ]                                   │
└─────────────────────────────────────────────────────────────┘
```

---

#### V1.16: Filter Panel & Active Filters
**Component:** `FilterPanel.tsx`
**Chart Type:** Interactive filter controls

```
┌─────────────────────────────────────────────────────────────┐
│  Portfolio Filters                    [ Clear All Filters ] │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  Vintage Range:                                             │
│  [ 2015Q1 ]────────●────────────●────────[ 2020Q4 ]        │
│                 2017Q1       2019Q2                         │
│                                                             │
│  Grade:  [✓] A  [✓] B  [✓] C  [ ] D  [ ] E  [ ] F  [ ] G   │
│                                                             │
│  Term:   (●) All  ( ) 36 months  ( ) 60 months              │
│                                                             │
│  FICO Range:                                                │
│  [ 620 ]─────────────●───────────────────[ 850 ]           │
│                     700                                     │
│                                                             │
│  DTI Range:                                                 │
│  [ 0% ]────●─────────────────────────────[ 50% ]           │
│           15%                                               │
│                                                             │
│  States: [ CA ✕ ] [ TX ✕ ] [ NY ✕ ] [ + Add State ]        │
│                                                             │
│  Purpose: [ debt_consolidation ▼ ]                          │
│                                                             │
│  Status: [✓] Current [✓] Fully Paid [ ] Charged Off        │
│                                                             │
├─────────────────────────────────────────────────────────────┤
│  Active Filters: 847,234 loans ($12.4B) of 2.2M ($24.7B)   │
│  Showing 38% of portfolio                                   │
└─────────────────────────────────────────────────────────────┘
```

---

#### V1.17: Cohort Comparison View
**Component:** `CohortComparison.tsx`
**Chart Type:** Side-by-side comparison table + delta chart

```
┌─────────────────────────────────────────────────────────────┐
│  Compare Cohorts                                            │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  Cohort A: [ 2017 Vintages ▼ ]    Cohort B: [ 2019 ▼ ]     │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │ Metric           │  2017    │  2019    │   Delta    │   │
│  ├──────────────────┼──────────┼──────────┼────────────┤   │
│  │ Total UPB        │  $4.2B   │  $5.1B   │ ▲ +21.4%   │   │
│  │ Loan Count       │  312K    │  398K    │ ▲ +27.6%   │   │
│  │ WAC              │  14.2%   │  12.8%   │ ▼ -1.40%   │   │
│  │ Avg FICO         │  698     │  712     │ ▲ +14 pts  │   │
│  │ Avg DTI          │  19.2%   │  18.1%   │ ▼ -1.10%   │   │
│  │ CDR (at mo 24)   │  9.8%    │  7.2%    │ ▼ -2.60%   │   │
│  │ CPR              │  18.4%   │  21.2%   │ ▲ +2.80%   │   │
│  │ Loss Severity    │  72%     │  68%     │ ▼ -4.00%   │   │
│  └──────────────────┴──────────┴──────────┴────────────┘   │
│                                                             │
│  Delta Visualization:                                       │
│                                                             │
│  CDR    ████████████████░░░░░░░░░░ 2017: 9.8%              │
│         ████████████░░░░░░░░░░░░░░ 2019: 7.2%   ▼ Better   │
│                                                             │
│  FICO   ████████████████████████░░ 2017: 698               │
│         ██████████████████████████ 2019: 712    ▲ Better   │
│                                                             │
│  Key Finding: 2019 vintages show improved credit quality    │
│  (+14 FICO pts) and lower defaults (-2.6% CDR)             │
└─────────────────────────────────────────────────────────────┘
```

---

#### V1.18: Data Quality Dashboard
**Component:** `DataQualityDashboard.tsx`
**Chart Type:** Summary cards + issue table + completeness heatmap

```
┌─────────────────────────────────────────────────────────────┐
│  Data Quality Report                                        │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌─────────────┬─────────────┬─────────────┬─────────────┐ │
│  │ Total       │ Clean       │ Dropped     │ Drop Rate   │ │
│  │ Records     │ Records     │ Records     │             │ │
│  │ 2,260,701   │ 2,198,412   │ 62,289      │ 2.76%       │ │
│  │ ██████████  │ █████████░  │ ░░░░░░░░░░  │ ▓░░░░░░░░░  │ │
│  └─────────────┴─────────────┴─────────────┴─────────────┘ │
│                                                             │
│  Column Completeness:                                       │
│  ┌──────────────────────────────────────────────────────┐  │
│  │ loan_amnt    ██████████████████████████████ 100%     │  │
│  │ int_rate     █████████████████████████████░  99.8%   │  │
│  │ grade        ██████████████████████████████ 100%     │  │
│  │ fico_range   █████████████████████████████░  99.2%   │  │
│  │ emp_length   ████████████████████████░░░░░░  88.1%   │  │
│  │ annual_inc   █████████████████████████████░  99.5%   │  │
│  │ purpose      ██████████████████████████████ 100%     │  │
│  │ addr_state   █████████████████████████████░  98.2%   │  │
│  └──────────────────────────────────────────────────────┘  │
│                                                             │
│  Issues Found:                                              │
│  ┌──────────────────────┬─────────┬──────────┬───────────┐ │
│  │ Issue                │ Count   │ % Pool   │ Action    │ │
│  ├──────────────────────┼─────────┼──────────┼───────────┤ │
│  │ Missing FICO score   │ 18,234  │ 0.81%    │ Excluded  │ │
│  │ Missing state        │ 40,533  │ 1.79%    │ Set 'UNK' │ │
│  │ Invalid rate format  │ 3,421   │ 0.15%    │ Parsed    │ │
│  │ Future issue dates   │ 89      │ 0.00%    │ Excluded  │ │
│  │ Negative loan amount │ 12      │ 0.00%    │ Excluded  │ │
│  └──────────────────────┴─────────┴──────────┴───────────┘ │
│                                                             │
│  Recommendations:                                           │
│  • Consider imputation for emp_length (12% missing)        │
│  • Investigate source of 'UNK' state values                │
│  • Review 2016Q2 data - higher anomaly rate observed       │
└─────────────────────────────────────────────────────────────┘
```

---

#### V1.19: Time Series Trends
**Component:** `TrendAnalysis.tsx`
**Chart Type:** Multi-line chart with trend indicators

```
┌─────────────────────────────────────────────────────────────┐
│  Trend Analysis                    Metric: [ CDR at mo 12 ▼]│
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  %                                                          │
│  12% ┤                    ●                                 │
│      │                   ╱ ╲                                │
│  10% ┤              ●───●   ╲                               │
│      │         ●───●         ╲     Trend: ▼ Improving      │
│   8% ┤    ●───●               ●───●                         │
│      │   ╱                         ╲                        │
│   6% ┤  ●                           ●───●───●               │
│      │                                                      │
│   4% ┤                                                      │
│      │                                                      │
│   2% ┼────┬────┬────┬────┬────┬────┬────┬────┬────┬────────│
│     2015 2016 2017 2018 2019 2020 2021                      │
│                        Vintage Year                         │
│                                                             │
│  Statistics:                                                │
│  ┌─────────┬─────────┬─────────┬─────────┬─────────┐       │
│  │ Min     │ Max     │ Mean    │ Latest  │ Trend   │       │
│  │ 5.2%    │ 11.8%   │ 7.9%    │ 5.8%    │ -0.8%/yr│       │
│  └─────────┴─────────┴─────────┴─────────┴─────────┘       │
│                                                             │
│  Other Metrics: [Origination Volume] [WAC] [FICO] [DTI]    │
└─────────────────────────────────────────────────────────────┘
```

---

#### V1.20: Correlation Matrix
**Component:** `CorrelationMatrix.tsx`
**Chart Type:** Heatmap matrix with values

```
┌─────────────────────────────────────────────────────────────┐
│  Correlation with Default Rate                              │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  Correlation Strength:                                      │
│  ┌─────────────────────────────────────────────────────┐   │
│  │                                                      │   │
│  │  FICO Score    ████████████████████▓▓▓▓  -0.72      │   │
│  │                Strong Negative (Protective)          │   │
│  │                                                      │   │
│  │  Interest Rate ████████████████░░░░░░░░  +0.65      │   │
│  │                Strong Positive (Risk Priced)         │   │
│  │                                                      │   │
│  │  DTI           ██████████████░░░░░░░░░░  +0.48      │   │
│  │                Moderate Positive                     │   │
│  │                                                      │   │
│  │  Annual Income ██████████░░░░░░░░░░░░░░  -0.38      │   │
│  │                Moderate Negative                     │   │
│  │                                                      │   │
│  │  Loan Amount   ██████░░░░░░░░░░░░░░░░░░  +0.21      │   │
│  │                Weak Positive                         │   │
│  │                                                      │   │
│  │  Emp Length    █████░░░░░░░░░░░░░░░░░░░  -0.18      │   │
│  │                Weak Negative                         │   │
│  │                                                      │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
│  Key Interpretation:                                        │
│  • FICO is the strongest predictor of default              │
│  • Interest rate correlation suggests risk-based pricing   │
│  • DTI > 35% should be flagged as higher risk              │
└─────────────────────────────────────────────────────────────┘
```

---

#### V1.21: Loan-Level Data Table
**Component:** `LoanDataTable.tsx`
**Chart Type:** Virtualized data grid with search/sort/export

```
┌─────────────────────────────────────────────────────────────┐
│  Loan-Level Data                                            │
├─────────────────────────────────────────────────────────────┤
│  Search: [ Enter loan ID or keyword... ]  [ 🔍 ]           │
│                                                             │
│  Showing 847,234 loans matching current filters             │
│                                                             │
│  ┌──────────┬────────┬───────┬──────┬───────┬──────┬──────┐│
│  │ Loan ID  │ Amount │ Rate  │ Grade│ FICO  │ State│Status││
│  ├──────────┼────────┼───────┼──────┼───────┼──────┼──────┤│
│  │ 12345678 │$25,000 │ 12.5% │  B   │  712  │  CA  │Currnt││
│  │ 12345679 │$15,000 │ 18.2% │  D   │  658  │  TX  │Currnt││
│  │ 12345680 │$30,000 │ 10.8% │  A   │  748  │  NY  │Paid  ││
│  │ 12345681 │$20,000 │ 15.4% │  C   │  689  │  FL  │Late  ││
│  │ 12345682 │$35,000 │ 22.1% │  E   │  632  │  CA  │CO    ││
│  │ ...      │ ...    │ ...   │ ...  │ ...   │ ...  │ ...  ││
│  └──────────┴────────┴───────┴──────┴───────┴──────┴──────┘│
│                                                             │
│  ◄ Prev │ Page 1 of 16,945 │ Next ► │ [Export CSV] [Export]│
│                                                             │
│  Click any row to view full loan details →                 │
└─────────────────────────────────────────────────────────────┘
```

---

#### V1.22: Custom Stratification Builder
**Component:** `CustomStratBuilder.tsx`
**Chart Type:** Form builder + result table

```
┌─────────────────────────────────────────────────────────────┐
│  Custom Stratification Builder                              │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  Stratification Name: [ Risk Tiers                       ]  │
│                                                             │
│  Column: [ fico_mid ▼ ]                                     │
│                                                             │
│  Define Buckets:                                            │
│  ┌─────────────────────────────────────────────────────┐   │
│  │ Bucket Name    │ Min Value    │ Max Value    │ [×]  │   │
│  ├────────────────┼──────────────┼──────────────┼──────┤   │
│  │ Subprime       │ -            │ 660          │  ×   │   │
│  │ Near-Prime     │ 660          │ 700          │  ×   │   │
│  │ Prime          │ 700          │ 750          │  ×   │   │
│  │ Super-Prime    │ 750          │ -            │  ×   │   │
│  └────────────────┴──────────────┴──────────────┴──────┘   │
│  [ + Add Bucket ]                                           │
│                                                             │
│                              [ Generate Stratification ]    │
│                                                             │
│  Result:                                                    │
│  ┌─────────────┬─────────┬────────┬───────┬───────┬───────┐│
│  │ Bucket      │ Count   │ UPB    │ % Pool│ WAC   │ CDR   ││
│  ├─────────────┼─────────┼────────┼───────┼───────┼───────┤│
│  │ Subprime    │ 198K    │ $2.4B  │ 9.7%  │ 21.2% │ 18.4% ││
│  │ Near-Prime  │ 412K    │ $5.1B  │ 20.7% │ 15.8% │ 11.2% ││
│  │ Prime       │ 687K    │ $9.2B  │ 37.2% │ 12.4% │ 6.8%  ││
│  │ Super-Prime │ 803K    │ $8.0B  │ 32.4% │ 9.2%  │ 3.1%  ││
│  └─────────────┴─────────┴────────┴───────┴───────┴───────┘│
└─────────────────────────────────────────────────────────────┘
```

---

#### V1.23: Loss Timing Curve
**Component:** `LossTimingChart.tsx`
**Chart Type:** Area chart + cumulative line

```
┌─────────────────────────────────────────────────────────────┐
│  Loss Emergence Pattern                   Vintage: [All ▼]  │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  % of Lifetime Defaults                                     │
│ 100% ┤                              ●───●───●───●───●───●   │
│      │                         ●───●                        │
│  80% ┤                    ●───●                             │
│      │               ●───●                                  │
│  60% ┤          ●───●                                       │
│      │      ●──●          Cumulative Defaults               │
│  40% ┤   ●──●                                               │
│      │  ●                                                   │
│  20% ┤ ●    ████                                            │
│      │█████ ████ ████                                       │
│   0% ┼██████████████████████░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░│
│      0    6   12   18   24   30   36   42   48   54   60   │
│                    Months Since Origination                 │
│                                                             │
│  ████ Monthly Default Rate    ●── Cumulative %              │
│                                                             │
│  Key Statistics:                                            │
│  ┌──────────────────┬──────────────────┬──────────────────┐│
│  │ Median: 18 mo    │ 50% by: mo 22    │ 90% by: mo 42    ││
│  │ Mean: 21 mo      │ Peak: mo 12-18   │ Tail: mo 48+     ││
│  └──────────────────┴──────────────────┴──────────────────┘│
│                                                             │
│  Interpretation: Most defaults occur between months 12-24. │
│  Half of all lifetime losses materialize by month 22.      │
└─────────────────────────────────────────────────────────────┘
```

---

#### V1.24: Distribution Box Plots
**Component:** `DistributionBoxPlots.tsx`
**Chart Type:** Box plots by segment

```
┌─────────────────────────────────────────────────────────────┐
│  Distribution Analysis              Column: [ FICO ▼ ]      │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  FICO Distribution by Grade:                                │
│                                                             │
│  850 ┤     ○                                                │
│      │     │        ○                                       │
│  800 ┤  ┌──┴──┐  ┌──┴──┐     ○                              │
│      │  │     │  │     │  ┌──┴──┐     ○                     │
│  750 ┤  │  □  │  │  □  │  │     │  ┌──┴──┐                  │
│      │  │     │  │     │  │  □  │  │     │     ○            │
│  700 ┤  │     │  ├─────┤  │     │  │  □  │  ┌──┴──┐         │
│      │  ├─────┤  │     │  ├─────┤  │     │  │  □  │         │
│  650 ┤  │     │  │     │  │     │  ├─────┤  │     │         │
│      │  └──┬──┘  └──┬──┘  │     │  │     │  ├─────┤         │
│  600 ┤     │        │     └──┬──┘  └──┬──┘  │     │         │
│      │     ○        ○        ○        ○     └──┬──┘         │
│  550 ┼─────┼────────┼────────┼────────┼────────┼────────────│
│           A        B        C        D        E             │
│                          Grade                              │
│                                                             │
│  □ = Median   ─ = IQR (25th-75th)   ○ = Outliers           │
│                                                             │
│  Key Finding: Grade A median FICO is 762, while Grade E    │
│  median is 662 - a 100 point spread across grades.         │
└─────────────────────────────────────────────────────────────┘
```

---

#### V1.25: Export Panel
**Component:** `ExportPanel.tsx`
**Chart Type:** Export options modal

```
┌─────────────────────────────────────────────────────────────┐
│  Export Portfolio Data                              [ × ]   │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  Export Format:                                             │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │ (●) Excel Workbook (.xlsx)                          │   │
│  │     Includes: Summary, Stratifications, Vintage     │   │
│  │     Performance, Data Sample (10K loans)            │   │
│  ├─────────────────────────────────────────────────────┤   │
│  │ ( ) PDF Report                                      │   │
│  │     Executive summary with key charts and insights  │   │
│  ├─────────────────────────────────────────────────────┤   │
│  │ ( ) CSV Data Export                                 │   │
│  │     Raw loan-level data (filtered)                  │   │
│  ├─────────────────────────────────────────────────────┤   │
│  │ ( ) Chart Images (PNG/SVG)                          │   │
│  │     All visualizations as individual files          │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
│  Options:                                                   │
│  [✓] Apply current filters (847K of 2.2M loans)           │
│  [✓] Include data quality summary                          │
│  [ ] Include loan-level detail (large file)                │
│                                                             │
│  Estimated file size: ~4.2 MB                              │
│                                                             │
│              [ Cancel ]  [ Download Export ]                │
└─────────────────────────────────────────────────────────────┘
```

---

## PART 2: Cash Flow Projection & IRR

### 2.1 Cash Flow Model

**File:** `backend/app/services/cashflow.py`

**Monthly Cash Flow Components:**
```python
@dataclass
class MonthlyCashFlow:
    month: int
    beginning_balance: float
    scheduled_principal: float
    scheduled_interest: float
    prepayment: float
    default_principal: float
    recovery: float
    ending_balance: float
    net_cash_flow: float
```

**Projection Logic:**
```python
def project_cash_flows(
    upb: float,           # Starting unpaid principal balance
    wac: float,           # Weighted average coupon (annual)
    wam: int,             # Weighted average maturity (months)
    cdr: float,           # Annual CDR assumption
    cpr: float,           # Annual CPR assumption
    loss_severity: float, # Loss severity assumption
    recovery_lag: int = 6 # Months until recovery
) -> List[MonthlyCashFlow]:

    # Convert annual rates to monthly (SMM/MDR)
    smm = 1 - (1 - cpr) ** (1/12)  # Single Monthly Mortality (prepay)
    mdr = 1 - (1 - cdr) ** (1/12)  # Monthly Default Rate

    monthly_rate = wac / 12

    for month in range(1, wam + 1):
        # Scheduled payment (level pay amortization)
        scheduled_payment = beginning_balance * (
            monthly_rate / (1 - (1 + monthly_rate) ** -remaining_months)
        )

        scheduled_interest = beginning_balance * monthly_rate
        scheduled_principal = scheduled_payment - scheduled_interest

        # Apply prepayment
        prepayment = (beginning_balance - scheduled_principal) * smm

        # Apply defaults
        default_principal = (beginning_balance - scheduled_principal - prepayment) * mdr

        # Recovery (lagged)
        recovery = defaults_from_lag_months_ago * (1 - loss_severity)

        # Net cash flow to investor
        net_cash_flow = (
            scheduled_principal +
            scheduled_interest +
            prepayment -
            default_principal +
            recovery
        )

        ending_balance = (
            beginning_balance -
            scheduled_principal -
            prepayment -
            default_principal
        )
```

### 2.2 IRR Calculation

**Endpoint:** `POST /api/cashflow/project`

**Request:**
```json
{
  "vintage": "2018Q1",
  "price": 0.95,
  "cdr": 0.10,
  "cpr": 0.15,
  "loss_severity": 0.70
}
```

**Response:**
```json
{
  "irr": 0.1023,
  "upb": 125000000,
  "purchase_price": 118750000,
  "total_cash_flows": 142500000,
  "monthly_cash_flows": [
    {"month": 1, "principal": 1250000, "interest": 950000, ...},
    ...
  ]
}
```

**IRR Implementation:**
```python
from scipy.optimize import brentq

def calculate_irr(purchase_price: float, cash_flows: List[float]) -> float:
    """
    IRR is the rate r such that:
    -purchase_price + Σ(CF_t / (1+r)^t) = 0
    """
    def npv(rate):
        return -purchase_price + sum(
            cf / (1 + rate) ** t
            for t, cf in enumerate(cash_flows, 1)
        )

    # Solve for rate where NPV = 0
    irr = brentq(npv, -0.99, 2.0)
    return irr * 12  # Annualize monthly IRR
```

### 2.3 Price Solver (Inverse IRR)

**Endpoint:** `POST /api/cashflow/solve-price`

**Request:**
```json
{
  "vintage": "2018Q1",
  "target_irr": 0.12,
  "cdr": 0.10,
  "cpr": 0.15,
  "loss_severity": 0.70
}
```

**Response:**
```json
{
  "price": 0.923,
  "upb": 125000000,
  "purchase_price": 115375000,
  "irr": 0.1200
}
```

**Implementation:**
```python
def solve_price_for_irr(
    target_irr: float,
    cash_flows: List[float]
) -> float:
    """
    Find price P such that IRR(P, cash_flows) = target_irr
    """
    monthly_irr = target_irr / 12

    # Price is just the NPV of cash flows at the target rate
    price = sum(
        cf / (1 + monthly_irr) ** t
        for t, cf in enumerate(cash_flows, 1)
    )
    return price
```

### 2.4 Part 2 Visualizations

#### V2.1: Cash Flow Waterfall Chart
**Component:** `CashFlowWaterfall.tsx`
**Chart Type:** Recharts `AreaChart` (stacked)

```
┌─────────────────────────────────────────────────────────────┐
│  Projected Monthly Cash Flows                               │
├─────────────────────────────────────────────────────────────┤
│  $M                                                         │
│  3.5 ┤████████████████████                                  │
│      │████████████████████████                              │
│  3.0 ┤████████████████████████████                          │
│      │░░░░████████████████████████████                      │
│  2.5 ┤░░░░░░░░████████████████████████████                  │
│      │░░░░░░░░░░░░████████████████████████████              │
│  2.0 ┤░░░░░░░░░░░░░░░░░████████████████████████████         │
│      │▓▓▓▓░░░░░░░░░░░░░░░░░░████████████████████████████    │
│  1.5 ┤▓▓▓▓▓▓▓▓░░░░░░░░░░░░░░░░░░████████████████████████    │
│      │▓▓▓▓▓▓▓▓▓▓▓▓░░░░░░░░░░░░░░░░░░░██████████████████     │
│  1.0 ┤▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓░░░░░░░░░░░░░░░░░░░░████████████      │
│      │▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓░░░░░░░░░░░░░░░░░░░░░███████      │
│  0.5 ┤▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓░░░░░░░░░░░░░░░░░░░░████      │
│  0.0 ┼────┬────┬────┬────┬────┬────┬────┬────┬────┬────┬───│
│      0    6   12   18   24   30   36   42   48   54   60   │
│                           Month                             │
│                                                             │
│  Legend:  ████ Interest  ░░░░ Principal  ▓▓▓▓ Prepayments  │
│           ░░░░ (net of defaults shown as negative below)    │
└─────────────────────────────────────────────────────────────┘
```

**Interactivity:**
- Hover on month: Tooltip with breakdown (principal, interest, prepay, default, recovery)
- Click + drag: Zoom into specific month range
- Toggle layers on/off via legend

---

#### V2.2: IRR Gauge / Speedometer
**Component:** `IRRGauge.tsx`
**Chart Type:** Custom SVG gauge

```
┌─────────────────────────────────────────────────────────────┐
│                     Projected IRR                           │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│                    ╭───────────╮                            │
│               ╱    │           │    ╲                       │
│            ╱       │   10.2%   │       ╲                    │
│          ╱    ◄────┼───────────┼────►    ╲                  │
│        ┌─────RED───┼───YELLOW──┼───GREEN───┐                │
│        │  0%   5%  │    10%    │   15%  20%│                │
│        └───────────┴───────────┴───────────┘                │
│                         ▲                                   │
│                       10.2%                                 │
│                                                             │
│    ┌────────────────────────────────────────────────────┐   │
│    │ Purchase: $118.75M @ 95% │ Total CFs: $142.5M      │   │
│    │ Net Profit: $23.75M      │ Payback: 28 months      │   │
│    └────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
```

**Color Zones:**
- Red: IRR < 5% (unattractive)
- Yellow: 5% ≤ IRR < 10% (marginal)
- Green: IRR ≥ 10% (attractive)

---

#### V2.3: Balance Runoff Chart
**Component:** `BalanceRunoffChart.tsx`
**Chart Type:** Recharts `AreaChart` with stacked negative/positive

```
┌─────────────────────────────────────────────────────────────┐
│  Outstanding Balance Over Time                              │
├─────────────────────────────────────────────────────────────┤
│  $M                                                         │
│ 125 ┤██████████                                             │
│     │██████████████                                         │
│ 100 ┤████████████████████                                   │
│     │░░░░░░██████████████████                               │
│  75 ┤░░░░░░░░░░░░██████████████████                         │
│     │░░░░░░░░░░░░░░░░░░██████████████████                   │
│  50 ┤░░░░░░░░░░░░░░░░░░░░░░░░██████████████████             │
│     │▓▓▓▓░░░░░░░░░░░░░░░░░░░░░░░░░░██████████████████       │
│  25 ┤▓▓▓▓▓▓▓▓░░░░░░░░░░░░░░░░░░░░░░░░░░░░██████████████     │
│     │▓▓▓▓▓▓▓▓▓▓▓▓░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░████████     │
│   0 ┼────┬────┬────┬────┬────┬────┬────┬────┬────┬────┬───│
│      0    6   12   18   24   30   36   42   48   54   60   │
│                           Month                             │
│                                                             │
│  ████ Remaining Balance  ░░░░ Scheduled Amort  ▓▓▓▓ Prepaid │
│  ▒▒▒▒ Defaulted (shown separately below line)               │
└─────────────────────────────────────────────────────────────┘
```

---

#### V2.4: Input Controls Panel
**Component:** `ProjectionInputs.tsx`
**Chart Type:** Interactive sliders with synchronized text inputs

```
┌─────────────────────────────────────────────────────────────┐
│  Projection Assumptions                                     │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  Vintage: [  2018Q1  ▼]     UPB: $125,000,000              │
│                                                             │
│  ─────────────────────────────────────────────────────────  │
│                                                             │
│  Purchase Price (% of UPB)                        [ 95.0 ]% │
│  ├──────────────────●─────────────────┤                     │
│  50%                                110%                    │
│                                                             │
│  Annual CDR (Default Rate)                        [ 10.0 ]% │
│  ├────────●───────────────────────────┤                     │
│  0%                                  30%                    │
│                                                             │
│  Annual CPR (Prepay Rate)                         [ 15.0 ]% │
│  ├───────────●────────────────────────┤                     │
│  0%                                  40%                    │
│                                                             │
│  Loss Severity                                    [ 70.0 ]% │
│  ├─────────────────────●──────────────┤                     │
│  0%                                 100%                    │
│                                                             │
│  Recovery Lag (months)                            [   6   ] │
│  ├────●───────────────────────────────┤                     │
│  0                                   12                     │
│                                                             │
│  ─────────────────────────────────────────────────────────  │
│                                                             │
│  Mode: (●) Calculate IRR  ( ) Solve for Price               │
│        Target IRR: [ 12.0 ]% (when solving)                 │
│                                                             │
│             [ Calculate ]  [ Reset to Base ]                │
└─────────────────────────────────────────────────────────────┘
```

**Input Behavior:**
- Sliders and text inputs are **synchronized** - changing one updates the other
- Text inputs validate on blur (enforce min/max ranges)
- Invalid inputs show red border and revert to last valid value
- Tab key moves between text inputs for keyboard-only entry
- Up/Down arrow keys increment/decrement values in text fields

**Implementation:**
```typescript
interface SliderInputProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit: string;  // "%" or "months" or "$"
  onChange: (value: number) => void;
}

function SliderInput({ label, value, min, max, step, unit, onChange }: SliderInputProps) {
  const [textValue, setTextValue] = useState(value.toString());
  const [isValid, setIsValid] = useState(true);

  // Sync text input when slider changes
  useEffect(() => {
    setTextValue(value.toFixed(1));
  }, [value]);

  const handleTextChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setTextValue(e.target.value);
  };

  const handleTextBlur = () => {
    const parsed = parseFloat(textValue);
    if (!isNaN(parsed) && parsed >= min && parsed <= max) {
      onChange(parsed);
      setIsValid(true);
    } else {
      setTextValue(value.toFixed(1));  // Revert to valid value
      setIsValid(false);
      setTimeout(() => setIsValid(true), 1000);  // Clear error state
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      onChange(Math.min(value + step, max));
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      onChange(Math.max(value - step, min));
    } else if (e.key === 'Enter') {
      handleTextBlur();
    }
  };

  return (
    <div className="slider-input-group">
      <div className="label-row">
        <label>{label}</label>
        <div className="text-input-wrapper">
          <input
            type="text"
            value={textValue}
            onChange={handleTextChange}
            onBlur={handleTextBlur}
            onKeyDown={handleKeyDown}
            className={isValid ? '' : 'invalid'}
          />
          <span className="unit">{unit}</span>
        </div>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
      />
      <div className="range-labels">
        <span>{min}{unit}</span>
        <span>{max}{unit}</span>
      </div>
    </div>
  );
}
```

**Keyboard Shortcuts:**
| Key | Action |
|-----|--------|
| `Tab` | Move to next input |
| `Shift+Tab` | Move to previous input |
| `↑` / `↓` | Increment/decrement by step |
| `Enter` | Apply text input value |
| `Escape` | Revert to last valid value |

---

#### V2.5: Cash Flow Data Table
**Component:** `CashFlowTable.tsx`
**Chart Type:** Virtualized data table with export

```
┌─────────────────────────────────────────────────────────────┐
│  Monthly Cash Flow Detail          [▼ Collapse] [⬇ Export] │
├─────────────────────────────────────────────────────────────┤
│ Month│ Beg Bal │Sched P+I│ Prepay │Default │Recover│Net CF │
├──────┼─────────┼─────────┼────────┼────────┼───────┼───────┤
│   1  │ $125.0M │ $3.21M  │ $1.45M │ $0.98M │  $0   │ $3.68M│
│   2  │ $121.5M │ $3.18M  │ $1.40M │ $0.95M │  $0   │ $3.63M│
│   3  │ $118.2M │ $3.15M  │ $1.36M │ $0.92M │  $0   │ $3.59M│
│  ... │   ...   │   ...   │  ...   │  ...   │  ...  │  ...  │
│  58  │  $2.1M  │ $0.12M  │ $0.02M │ $0.02M │$0.01M │ $0.13M│
│  59  │  $1.0M  │ $0.06M  │ $0.01M │ $0.01M │$0.01M │ $0.07M│
│  60  │  $0.5M  │ $0.52M  │  $0    │  $0    │  $0   │ $0.52M│
├──────┴─────────┴─────────┴────────┴────────┴───────┴───────┤
│ TOTAL│         │ $142.5M │ $31.2M │ $18.7M │ $5.6M │$160.6M│
└─────────────────────────────────────────────────────────────┘
```

---

#### V2.6: Price vs IRR Sensitivity Curve
**Component:** `PriceIRRCurve.tsx`
**Chart Type:** Recharts `LineChart`

```
┌─────────────────────────────────────────────────────────────┐
│  IRR Sensitivity to Purchase Price                          │
├─────────────────────────────────────────────────────────────┤
│  IRR%                                                       │
│  25% ┤●                                                     │
│      │  ●                                                   │
│  20% ┤    ●                                                 │
│      │      ●                                               │
│  15% ┤        ●                                             │
│      │          ●                                           │
│  10% ┤ ─ ─ ─ ─ ─ ●─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ Target: 10%    │
│      │             ●                                        │
│   5% ┤               ●                                      │
│      │                 ●                                    │
│   0% ┼────┬────┬────┬──●─┬────┬────┬────┬────┬────┬────────│
│     80%  85%  90%  95% 100% 105% 110%                       │
│                    Price (% of UPB)                         │
│                         ▲                                   │
│                    Current: 95%                             │
└─────────────────────────────────────────────────────────────┘
```

**Features:**
- Vertical line at current price
- Horizontal line at target IRR
- Intersection point highlighted

---

## PART 3: Scenario Analysis

### Overview

**Part 3 supports UNLIMITED scenarios.** Users can:
- Select from 6 pre-defined templates (Base, Moderate Stress, Severe Stress, GFC-Like, Mild Upside, Strong Upside)
- Create unlimited custom scenarios with specific CDR/CPR/severity values
- Compare any number of scenarios simultaneously
- Save, edit, and delete custom scenarios

**NOT limited to 3 scenarios (Base/Stress/Upside).** The system is designed for N-scenario comparison.

### 3.1 Scenario Data Model

**File:** `backend/app/services/scenarios.py`

**Scenario Schema:**
```python
from dataclasses import dataclass
from typing import Optional, List
from enum import Enum
import uuid

class ScenarioType(Enum):
    TEMPLATE = "template"      # Pre-defined scenario templates
    CUSTOM = "custom"          # User-created scenarios
    DERIVED = "derived"        # Based on multipliers from base

@dataclass
class Scenario:
    id: str                           # Unique identifier
    name: str                         # Display name
    description: str                  # Explanation of scenario
    type: ScenarioType
    cdr: Optional[float] = None       # Explicit CDR value
    cpr: Optional[float] = None       # Explicit CPR value
    loss_severity: Optional[float] = None
    recovery_lag: int = 6
    # For derived scenarios (multipliers applied to base case)
    cdr_multiplier: Optional[float] = None
    cpr_multiplier: Optional[float] = None
    severity_adder: Optional[float] = None
    # Metadata
    color: str = "#6366f1"            # Chart color
    is_base: bool = False             # Is this the base case?
    created_at: Optional[str] = None

    @staticmethod
    def create_custom(name: str, cdr: float, cpr: float,
                      loss_severity: float, description: str = "") -> "Scenario":
        return Scenario(
            id=str(uuid.uuid4())[:8],
            name=name,
            description=description or f"Custom scenario: CDR={cdr:.1%}, CPR={cpr:.1%}",
            type=ScenarioType.CUSTOM,
            cdr=cdr,
            cpr=cpr,
            loss_severity=loss_severity
        )
```

**Pre-defined Templates (Starting Point):**
```python
SCENARIO_TEMPLATES = [
    Scenario(
        id="base",
        name="Base Case",
        description="Historical averages calculated from portfolio data",
        type=ScenarioType.TEMPLATE,
        is_base=True,
        color="#6366f1"
    ),
    Scenario(
        id="moderate_stress",
        name="Moderate Stress",
        description="1.5x defaults, 0.75x prepays, +5% severity",
        type=ScenarioType.DERIVED,
        cdr_multiplier=1.5,
        cpr_multiplier=0.75,
        severity_adder=0.05,
        color="#f59e0b"
    ),
    Scenario(
        id="severe_stress",
        name="Severe Stress",
        description="2x defaults, 0.5x prepays, +10% severity",
        type=ScenarioType.DERIVED,
        cdr_multiplier=2.0,
        cpr_multiplier=0.5,
        severity_adder=0.10,
        color="#ef4444"
    ),
    Scenario(
        id="gfc_stress",
        name="GFC-Like Stress",
        description="3x defaults, 0.3x prepays, +20% severity (2008-level)",
        type=ScenarioType.DERIVED,
        cdr_multiplier=3.0,
        cpr_multiplier=0.3,
        severity_adder=0.20,
        color="#dc2626"
    ),
    Scenario(
        id="mild_upside",
        name="Mild Upside",
        description="0.8x defaults, 1.25x prepays, -3% severity",
        type=ScenarioType.DERIVED,
        cdr_multiplier=0.8,
        cpr_multiplier=1.25,
        severity_adder=-0.03,
        color="#10b981"
    ),
    Scenario(
        id="strong_upside",
        name="Strong Upside",
        description="0.5x defaults, 1.5x prepays, -8% severity",
        type=ScenarioType.DERIVED,
        cdr_multiplier=0.5,
        cpr_multiplier=1.5,
        severity_adder=-0.08,
        color="#059669"
    ),
]
```

### 3.2 Scenario Management

**Endpoints:**

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/scenarios` | GET | List all scenarios (templates + custom) |
| `/api/scenarios` | POST | Create new custom scenario |
| `/api/scenarios/{id}` | GET | Get scenario by ID |
| `/api/scenarios/{id}` | PUT | Update custom scenario |
| `/api/scenarios/{id}` | DELETE | Delete custom scenario |
| `/api/scenarios/compare` | POST | Run comparison across selected scenarios |
| `/api/scenarios/templates` | GET | List only pre-defined templates |

**Create Scenario Request:**
```json
{
  "name": "Q2 2024 Forecast",
  "description": "Based on current economic outlook",
  "cdr": 0.095,
  "cpr": 0.14,
  "loss_severity": 0.72,
  "recovery_lag": 6,
  "color": "#8b5cf6"
}
```

**Create Scenario Response:**
```json
{
  "id": "a1b2c3d4",
  "name": "Q2 2024 Forecast",
  "description": "Based on current economic outlook",
  "type": "custom",
  "cdr": 0.095,
  "cpr": 0.14,
  "loss_severity": 0.72,
  "recovery_lag": 6,
  "color": "#8b5cf6",
  "created_at": "2024-01-15T10:30:00Z"
}
```

**List Scenarios Response:**
```json
{
  "templates": [
    {"id": "base", "name": "Base Case", "type": "template", ...},
    {"id": "moderate_stress", "name": "Moderate Stress", "type": "derived", ...},
    {"id": "severe_stress", "name": "Severe Stress", "type": "derived", ...}
  ],
  "custom": [
    {"id": "a1b2c3d4", "name": "Q2 2024 Forecast", "type": "custom", ...},
    {"id": "e5f6g7h8", "name": "Management Case", "type": "custom", ...}
  ]
}
```

### 3.3 Scenario Comparison

**Endpoint:** `POST /api/scenarios/compare`

**Request:**
```json
{
  "vintage": "2018Q1",
  "price": 0.95,
  "scenario_ids": ["base", "moderate_stress", "a1b2c3d4", "e5f6g7h8"],
  "include_cash_flows": false
}
```

**Response:**
```json
{
  "vintage": "2018Q1",
  "upb": 125000000,
  "price": 0.95,
  "base_assumptions": {
    "cdr": 0.08,
    "cpr": 0.12,
    "loss_severity": 0.70
  },
  "results": [
    {
      "scenario_id": "base",
      "name": "Base Case",
      "type": "template",
      "color": "#6366f1",
      "assumptions": {
        "cdr": 0.08,
        "cpr": 0.12,
        "loss_severity": 0.70
      },
      "outputs": {
        "irr": 0.1023,
        "total_cash_flows": 142500000,
        "net_profit": 23750000,
        "payback_months": 28,
        "wal": 22.4
      },
      "vs_base": null
    },
    {
      "scenario_id": "moderate_stress",
      "name": "Moderate Stress",
      "type": "derived",
      "color": "#f59e0b",
      "assumptions": {
        "cdr": 0.12,
        "cpr": 0.09,
        "loss_severity": 0.75
      },
      "outputs": {
        "irr": 0.0682,
        "total_cash_flows": 134200000,
        "net_profit": 15450000,
        "payback_months": 32,
        "wal": 24.1
      },
      "vs_base": {
        "irr_delta": -0.0341,
        "cash_flow_delta": -8300000
      }
    },
    {
      "scenario_id": "a1b2c3d4",
      "name": "Q2 2024 Forecast",
      "type": "custom",
      "color": "#8b5cf6",
      "assumptions": {
        "cdr": 0.095,
        "cpr": 0.14,
        "loss_severity": 0.72
      },
      "outputs": {
        "irr": 0.0891,
        "total_cash_flows": 138900000,
        "net_profit": 20150000,
        "payback_months": 29,
        "wal": 21.8
      },
      "vs_base": {
        "irr_delta": -0.0132,
        "cash_flow_delta": -3600000
      }
    }
  ],
  "summary": {
    "best_case": {"id": "base", "irr": 0.1023},
    "worst_case": {"id": "moderate_stress", "irr": 0.0682},
    "irr_range": [0.0682, 0.1023],
    "breakeven_scenarios": []
  }
}
```

### 3.4 Scenario Persistence

**Frontend State Management:**
```typescript
interface ScenarioState {
  templates: Scenario[];           // Pre-defined, read-only
  customScenarios: Scenario[];     // User-created, editable
  selectedIds: string[];           // Currently selected for comparison
  editingScenario: Scenario | null;
}

// Persist custom scenarios to localStorage
const STORAGE_KEY = 'lending-analyzer-scenarios';

function saveScenarios(scenarios: Scenario[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(scenarios));
}

function loadScenarios(): Scenario[] {
  const stored = localStorage.getItem(STORAGE_KEY);
  return stored ? JSON.parse(stored) : [];
}
```

**Backend Persistence (Optional):**
- For single-user: scenarios stored in JSON file alongside data
- For multi-user: scenarios stored in database per user/session

### 3.5 Part 3 Visualizations

**All visualizations support N scenarios.** Charts and tables dynamically resize based on selected scenarios.

#### V3.1: Scenario Comparison Bar Chart
**Component:** `ScenarioComparisonChart.tsx`
**Chart Type:** Recharts `BarChart` with color coding

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  IRR by Scenario (6 scenarios selected)                      [+ Add More]  │
├─────────────────────────────────────────────────────────────────────────────┤
│  IRR%                                                                       │
│      │                                                                      │
│  15% ┤                                        ████  ████                    │
│      │                                        ████  ████  Strong Upside     │
│      │                              ████      ████  ████  13.7%             │
│  10% ┤ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ Target IRR │
│      │  ░░░░      ████              Mild      Q2                            │
│      │  ░░░░      ████  ░░░░        Upside    Forecast                      │
│   5% ┤  Base      Mod   Severe      10.8%     9.2%                          │
│      │  10.2%     Stress 6.2%                                               │
│      │            7.4%        ▓▓▓▓                                          │
│   0% ┤                        ▓▓▓▓  GFC                                     │
│      │                        ▓▓▓▓  -2.1%                                   │
│  -5% ┼──────┬──────┬──────┬──────┬──────┬──────┬──────┬──────┬─────────────│
│         Base   Mod    Severe  GFC   Mild   Strong  Q2     Custom            │
│         Case  Stress  Stress Stress Upside Upside Forecast  #1              │
│                                                                             │
│  Color:  ████ IRR ≥ 10%   ░░░░ 5-10%   ▓▓▓▓ < 5%   ▒▒▒▒ < 0%              │
│                                                                             │
│  Chart scrolls horizontally when > 8 scenarios selected                    │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

#### V3.2: Scenario Assumptions Radar Chart
**Component:** `ScenarioRadarChart.tsx`
**Chart Type:** Recharts `RadarChart`

```
┌─────────────────────────────────────────────────────────────┐
│  Scenario Assumptions Comparison                            │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│                        CDR                                  │
│                         ▲                                   │
│                    ╱    │    ╲                              │
│               ╱         │         ╲                         │
│          ╱   ─ ─ ─●─ ─ ─│─ ─ ─● ─ ─ ─  ╲                   │
│         │  ╱      ╱     │     ╲      ╲  │                  │
│  Loss   │ ●─────●───────┼───────●─────● │  CPR             │
│ Severity│  ╲     ╲      │      ╱     ╱  │                  │
│         │   ╲     ●─────┼─────●     ╱   │                  │
│          ╲   ─ ─ ─ ─ ─ ─│─ ─ ─ ─ ─ ─   ╱                   │
│               ╲         │         ╱                         │
│                    ╲    │    ╱                              │
│                         ▼                                   │
│                                                             │
│  ──── Base    ─ ─ ─ Stress    ●───● Upside                 │
└─────────────────────────────────────────────────────────────┘
```

**Axes:**
- CDR (higher = worse)
- CPR (position relative to base)
- Loss Severity (higher = worse)
- Optional: Recovery lag, prepay speed

---

#### V3.3: Scenario Results Comparison Table
**Component:** `ScenarioResultsTable.tsx`
**Chart Type:** Data table with conditional formatting, supports N scenarios

```
┌───────────────────────────────────────────────────────────────────────────────┐
│  Scenario Comparison Results                               8 scenarios shown │
├───────────────────────────────────────────────────────────────────────────────┤
│                                                                               │
│  ┌─────────────────────┬───────┬───────┬──────┬───────┬──────────┬─────────┐ │
│  │  Scenario           │  CDR  │  CPR  │ Sev. │  IRR  │ vs Base  │  Type   │ │
│  ├─────────────────────┼───────┼───────┼──────┼───────┼──────────┼─────────┤ │
│  │ ░░ Base Case        │  8.0% │ 12.0% │  70% │ 10.2% │    —     │ Template│ │
│  ├─────────────────────┼───────┼───────┼──────┼───────┼──────────┼─────────┤ │
│  │ ░░ Moderate Stress  │ 12.0% │  9.0% │  75% │  7.4% │ ▼ -2.8%  │ Derived │ │
│  ├─────────────────────┼───────┼───────┼──────┼───────┼──────────┼─────────┤ │
│  │ ▓▓ Severe Stress    │ 16.0% │  6.0% │  80% │  4.1% │ ▼ -6.1%  │ Derived │ │
│  ├─────────────────────┼───────┼───────┼──────┼───────┼──────────┼─────────┤ │
│  │ ▓▓ GFC-Like Stress  │ 24.0% │  3.6% │  90% │ -2.1% │ ▼-12.3%  │ Derived │ │
│  ├─────────────────────┼───────┼───────┼──────┼───────┼──────────┼─────────┤ │
│  │ ██ Mild Upside      │  6.4% │ 15.0% │  67% │ 10.8% │ ▲ +0.6%  │ Derived │ │
│  ├─────────────────────┼───────┼───────┼──────┼───────┼──────────┼─────────┤ │
│  │ ██ Strong Upside    │  4.0% │ 18.0% │  62% │ 13.7% │ ▲ +3.5%  │ Derived │ │
│  ├─────────────────────┼───────┼───────┼──────┼───────┼──────────┼─────────┤ │
│  │ ░░ Q2 2024 Forecast │  9.5% │ 14.0% │  72% │  9.2% │ ▼ -1.0%  │ Custom  │ │
│  ├─────────────────────┼───────┼───────┼──────┼───────┼──────────┼─────────┤ │
│  │ ░░ Conservative     │ 11.0% │ 10.0% │  73% │  6.8% │ ▼ -3.4%  │ Custom  │ │
│  └─────────────────────┴───────┴───────┴──────┴───────┴──────────┴─────────┘ │
│                                                                               │
│  Row colors:  ██ IRR ≥ 10%  ░░ 5-10%  ▓▓ < 5%  ▒▒ < 0%                       │
│                                                                               │
│  Table is sortable by any column. Click column header to sort.               │
│  Table scrolls vertically when > 10 scenarios selected.                      │
└───────────────────────────────────────────────────────────────────────────────┘
```

---

#### V3.4: Cash Flow Comparison Overlay
**Component:** `ScenarioCashFlowOverlay.tsx`
**Chart Type:** Recharts `LineChart` with multiple series

```
┌─────────────────────────────────────────────────────────────┐
│  Cash Flow Comparison Across Scenarios                      │
├─────────────────────────────────────────────────────────────┤
│  $M                                                         │
│  4.0 ┤████████████████████                                  │
│      │████████████████████████                              │
│  3.5 ┤────────████████████████████                          │
│      │░░░░────────████████████████████                      │
│  3.0 ┤░░░░░░░░────────████████████████████                  │
│      │░░░░░░░░░░░░────────████████████████████              │
│  2.5 ┤▓▓▓▓░░░░░░░░░░░░────────████████████████████          │
│      │▓▓▓▓▓▓▓▓░░░░░░░░░░░░────────████████████████████      │
│  2.0 ┤▓▓▓▓▓▓▓▓▓▓▓▓░░░░░░░░░░░░────────████████████████      │
│      │▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓░░░░░░░░░░░░────────██████████████    │
│  1.5 ┤▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓░░░░░░░░░░░░────────██████████    │
│  1.0 ┼────┬────┬────┬────┬────┬────┬────┬────┬────┬────┬───│
│      0    6   12   18   24   30   36   42   48   54   60   │
│                           Month                             │
│                                                             │
│  ──── Base    ░░░░ Upside    ▓▓▓▓ Stress                   │
└─────────────────────────────────────────────────────────────┘
```

---

#### V3.5: IRR Sensitivity Heatmap (2D)
**Component:** `IRRSensitivityHeatmap.tsx`
**Chart Type:** Custom heatmap grid

```
┌─────────────────────────────────────────────────────────────┐
│  IRR Sensitivity: CDR vs CPR (at Price = 95%)               │
├─────────────────────────────────────────────────────────────┤
│       │  CPR 5%│ CPR 10%│ CPR 15%│ CPR 20%│ CPR 25%│       │
│  ─────┼────────┼────────┼────────┼────────┼────────┼       │
│ CDR 5%│  ██12% │  ██13% │  ██14% │  ██15% │  ██16% │       │
│  ─────┼────────┼────────┼────────┼────────┼────────┼       │
│CDR 10%│  ░░ 8% │  ░░ 9% │  ██10% │  ██11% │  ██12% │       │
│  ─────┼────────┼────────┼────────┼────────┼────────┼       │
│CDR 15%│  ▓▓ 4% │  ░░ 5% │  ░░ 6% │  ░░ 7% │  ░░ 8% │       │
│  ─────┼────────┼────────┼────────┼────────┼────────┼       │
│CDR 20%│  ▓▓ 0% │  ▓▓ 1% │  ▓▓ 2% │  ▓▓ 3% │  ▓▓ 4% │       │
│  ─────┼────────┼────────┼────────┼────────┼────────┼       │
│CDR 25%│  ▓▓-4% │  ▓▓-3% │  ▓▓-2% │  ▓▓-1% │  ▓▓ 0% │       │
│  ─────┴────────┴────────┴────────┴────────┴────────┘       │
│                                                             │
│  ██ IRR ≥ 10%    ░░ IRR 5-10%    ▓▓ IRR < 5%               │
│                                                             │
│  ● Current assumptions (CDR=10%, CPR=15%) → IRR = 10.2%    │
└─────────────────────────────────────────────────────────────┘
```

**Features:**
- X-axis: CPR values (5% to 25%)
- Y-axis: CDR values (5% to 25%)
- Cell color: IRR value
- Click cell: Load that scenario

---

#### V3.6: Break-even Analysis Chart
**Component:** `BreakEvenChart.tsx`
**Chart Type:** Recharts `LineChart` with markers

```
┌─────────────────────────────────────────────────────────────┐
│  Break-even Default Rate Analysis                           │
├─────────────────────────────────────────────────────────────┤
│  IRR%                                                       │
│  15% ┤●                                                     │
│      │  ●                                                   │
│  10% ┤    ●                                                 │
│      │      ●                                               │
│   5% ┤        ●      Base Case                              │
│      │          ●                                           │
│   0% ┼ ─ ─ ─ ─ ─ ─●─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ Break-even     │
│      │              ●                                       │
│  -5% ┤                ●                                     │
│      │                  ●                                   │
│ -10% ┼────┬────┬────┬────┬────┬────┬────┬────┬────┬────────│
│      5%  10%  15%  20%  25%  30%  35%  40%                  │
│                        CDR                                  │
│                    ▲                                        │
│             Break-even: 18.5%                               │
│                                                             │
│  At 95% price, investment breaks even at 18.5% CDR         │
│  Current CDR assumption: 10% → 8.5% cushion                │
└─────────────────────────────────────────────────────────────┘
```

---

#### V3.7: Scenario Manager Panel
**Component:** `ScenarioManager.tsx`
**Chart Type:** Multi-scenario list with CRUD operations

**Supports unlimited scenarios.** Users can create as many custom scenarios as needed.

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  Scenario Manager                                        [ + New Scenario ] │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  [Select All Templates] [Deselect All]              Filter: [_________]    │
│                                                                             │
│  Templates (6 Pre-defined):                                                 │
│  ┌───────────────────────────────────────────────────────────────────────┐ │
│  │ [✓] ● Base Case           CDR: 8.0%   CPR: 12.0%  Sev: 70%           │ │
│  │ [✓] ● Moderate Stress     CDR: 12.0%  CPR: 9.0%   Sev: 75%   1.5x    │ │
│  │ [✓] ● Severe Stress       CDR: 16.0%  CPR: 6.0%   Sev: 80%   2.0x    │ │
│  │ [✓] ● GFC-Like Stress     CDR: 24.0%  CPR: 3.6%   Sev: 90%   3.0x    │ │
│  │ [✓] ● Mild Upside         CDR: 6.4%   CPR: 15.0%  Sev: 67%   0.8x    │ │
│  │ [✓] ● Strong Upside       CDR: 4.0%   CPR: 18.0%  Sev: 62%   0.5x    │ │
│  └───────────────────────────────────────────────────────────────────────┘ │
│                                                                             │
│  My Scenarios (8 Custom - Unlimited):                                       │
│  ┌───────────────────────────────────────────────────────────────────────┐ │
│  │ [✓] ● Q2 2024 Forecast    CDR: 9.5%   CPR: 14.0%  Sev: 72%        ✎ 🗑│ │
│  │ [✓] ● Management Case     CDR: 7.5%   CPR: 13.0%  Sev: 68%        ✎ 🗑│ │
│  │ [✓] ● Board Presentation  CDR: 10.0%  CPR: 11.0%  Sev: 71%        ✎ 🗑│ │
│  │ [✓] ● Recession 2025      CDR: 18.0%  CPR: 5.0%   Sev: 82%        ✎ 🗑│ │
│  │ [ ] ● Conservative        CDR: 11.0%  CPR: 10.0%  Sev: 73%        ✎ 🗑│ │
│  │ [ ] ● Optimistic          CDR: 5.0%   CPR: 16.0%  Sev: 65%        ✎ 🗑│ │
│  │ [ ] ● Fed Hike Scenario   CDR: 14.0%  CPR: 7.0%   Sev: 78%        ✎ 🗑│ │
│  │ [ ] ● Soft Landing        CDR: 8.5%   CPR: 14.5%  Sev: 69%        ✎ 🗑│ │
│  └───────────────────────────────────────────────────────────────────────┘ │
│                                                                             │
│  ┌───────────────────────────────────────────────────────────────────────┐ │
│  │  Selected: 10 of 14 scenarios                    [ Compare Selected ] │ │
│  └───────────────────────────────────────────────────────────────────────┘ │
│                                                                             │
│  Tip: Create unlimited custom scenarios. Use [ + New Scenario ] button.    │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

#### V3.8: Scenario Editor Modal
**Component:** `ScenarioEditor.tsx`
**Chart Type:** Modal form with sliders + text inputs

```
┌─────────────────────────────────────────────────────────────┐
│  Create New Scenario                                [ × ]   │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  Scenario Name:                                             │
│  [ Q3 2024 Economic Outlook                              ]  │
│                                                             │
│  Description (optional):                                    │
│  [ Based on Fed projections and employment data          ]  │
│                                                             │
│  ─────────────────────────────────────────────────────────  │
│                                                             │
│  Input Method:  (●) Explicit Values  ( ) Multipliers       │
│                                                             │
│  ─────────────────────────────────────────────────────────  │
│                                                             │
│  CDR (Default Rate)                              [ 11.5 ]%  │
│  ├────────────●───────────────────────────┤                 │
│  0%                                      30%                │
│                                                             │
│  CPR (Prepay Rate)                               [ 13.0 ]%  │
│  ├──────────────●─────────────────────────┤                 │
│  0%                                      40%                │
│                                                             │
│  Loss Severity                                   [ 72.0 ]%  │
│  ├───────────────────────●────────────────┤                 │
│  0%                                     100%                │
│                                                             │
│  Recovery Lag                                    [   6   ]  │
│  ├────────●───────────────────────────────┤      months     │
│  0                                       12                 │
│                                                             │
│  ─────────────────────────────────────────────────────────  │
│                                                             │
│  Chart Color: [  ●  ] [ #8b5cf6 ]  (click to change)       │
│               🔴🟠🟡🟢🔵🟣⚫                                │
│                                                             │
│  ─────────────────────────────────────────────────────────  │
│                                                             │
│  Preview (at 95% price, 2018Q1):                           │
│  ┌─────────────────────────────────────────────────────┐   │
│  │ Estimated IRR: 8.91%  │  vs Base: -1.32%            │   │
│  │ Total Cash Flows: $138.9M                           │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
│           [ Cancel ]  [ Save Scenario ]                     │
└─────────────────────────────────────────────────────────────┘
```

---

#### V3.9: Multiplier-Based Scenario Editor
**Component:** `MultiplierEditor.tsx`
**Chart Type:** Alternative input mode for derived scenarios

```
┌─────────────────────────────────────────────────────────────┐
│  Create Scenario from Multipliers                   [ × ]   │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  Base Case Values (from historical data):                   │
│  CDR: 8.0%  │  CPR: 12.0%  │  Severity: 70.0%              │
│                                                             │
│  ─────────────────────────────────────────────────────────  │
│                                                             │
│  Input Method:  ( ) Explicit Values  (●) Multipliers       │
│                                                             │
│  ─────────────────────────────────────────────────────────  │
│                                                             │
│  CDR Multiplier                                  [ 1.50 ]x  │
│  ├──────────────●─────────────────────────┤                 │
│  0.25x                                    4.0x              │
│  Result: 8.0% × 1.50 = 12.0%                               │
│                                                             │
│  CPR Multiplier                                  [ 0.75 ]x  │
│  ├────────●───────────────────────────────┤                 │
│  0.25x                                    2.0x              │
│  Result: 12.0% × 0.75 = 9.0%                               │
│                                                             │
│  Severity Adjustment                             [ +5.0 ]%  │
│  ├───────────────────●────────────────────┤                 │
│  -20%                                    +30%               │
│  Result: 70.0% + 5.0% = 75.0%                              │
│                                                             │
│  ─────────────────────────────────────────────────────────  │
│                                                             │
│  Resulting Assumptions:                                     │
│  ┌─────────────────────────────────────────────────────┐   │
│  │ CDR: 12.0%  │  CPR: 9.0%  │  Severity: 75.0%        │   │
│  │ Estimated IRR: 6.82%  │  vs Base: -3.41%            │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
│           [ Cancel ]  [ Save Scenario ]                     │
└─────────────────────────────────────────────────────────────┘
```

---

#### V3.10: Scenario Comparison Configuration
**Component:** `ComparisonConfig.tsx`
**Chart Type:** Global settings for running comparison

```
┌─────────────────────────────────────────────────────────────┐
│  Run Scenario Comparison                                    │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  Portfolio Selection:                                       │
│                                                             │
│  Vintage: [ 2018Q1 ▼]     UPB: $125,000,000                │
│                                                             │
│  Purchase Price                              [ 95.0 ]%      │
│  ├──────────────────●─────────────────┤                     │
│  50%                                110%                    │
│                                                             │
│  ─────────────────────────────────────────────────────────  │
│                                                             │
│  Selected Scenarios (5):                                    │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │ ● Base Case          ● Moderate Stress              │   │
│  │ ● Mild Upside        ● Q2 2024 Forecast             │   │
│  │ ● Management Case                                    │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
│  Options:                                                   │
│  [✓] Include monthly cash flow detail                      │
│  [✓] Calculate break-even CDR                              │
│  [ ] Export results to Excel                               │
│                                                             │
│                    [ Run Comparison ]                       │
└─────────────────────────────────────────────────────────────┘
```

**Input Features:**
- All numeric inputs support both slider drag AND direct text entry
- Text inputs and sliders stay synchronized
- Arrow keys increment/decrement values when text input is focused
- Enter key applies value, Tab moves to next field
- Invalid entries (out of range) show error and revert
- Real-time IRR preview as inputs change
- Color picker for custom scenario visualization

---

## API Summary

### Part 1: Portfolio Analytics Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/analytics/summary` | GET | All Part 1 metrics consolidated |
| `/api/analytics/stratifications` | GET | Pool stratification tables |
| `/api/analytics/credit-metrics` | GET | WAC, WAM, WALA, FICO, DTI |
| `/api/analytics/credit-risk` | GET | EL, PD, LGD, EAD metrics |
| `/api/analytics/concentration` | GET | HHI, geographic, purpose concentration |
| `/api/analytics/yield` | GET | Gross/net yield, spread analysis |
| `/api/analytics/performance` | GET | CDR, CPR, Loss Severity by vintage |
| `/api/analytics/delinquency` | GET | 30/60/90+ DPD rates, pipeline |
| `/api/analytics/prepayment` | GET | CPR by rate, grade, seasoning |
| `/api/analytics/roll-rates` | GET | Delinquency transition matrix |
| `/api/analytics/vintage-analysis` | GET | Vintage CDR/CPR curves |
| `/api/analytics/cashflow-metrics` | GET | WAL, duration, payback period |
| `/api/analytics/borrower-quality` | GET | Income, PTI, LTI, employment |
| `/api/analytics/quality-flags` | GET | Risk flags and warnings |
| `/api/analytics/insights` | GET | Auto-generated key findings |
| `/api/analytics/filtered` | POST | Recalculate metrics with filters |
| `/api/analytics/compare` | POST | Side-by-side cohort comparison |
| `/api/analytics/data-quality` | GET | Data quality report |
| `/api/analytics/trends` | GET | Time series trend analysis |
| `/api/analytics/correlations` | GET | Variable correlation analysis |
| `/api/analytics/loss-timing` | GET | Loss emergence pattern |
| `/api/analytics/distributions` | GET | Statistical distributions |
| `/api/analytics/loans` | GET | Loan-level data with pagination |
| `/api/analytics/loans/{id}` | GET | Single loan detail |
| `/api/analytics/custom-strat` | POST | Custom stratification builder |
| `/api/analytics/export/excel` | GET | Export to Excel workbook |
| `/api/analytics/export/csv` | GET | Export to CSV |
| `/api/analytics/export/pdf` | GET | Export PDF report |

### Part 2: Cash Flow Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/cashflow/project` | POST | Project cash flows, calculate IRR |
| `/api/cashflow/solve-price` | POST | Solve price for target IRR |

### Part 3: Scenario Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/scenarios` | GET | List all scenarios (templates + custom) |
| `/api/scenarios` | POST | Create new custom scenario |
| `/api/scenarios/{id}` | GET | Get scenario by ID |
| `/api/scenarios/{id}` | PUT | Update custom scenario |
| `/api/scenarios/{id}` | DELETE | Delete custom scenario |
| `/api/scenarios/templates` | GET | List pre-defined scenario templates |
| `/api/scenarios/compare` | POST | Run comparison across selected scenarios |
| `/api/scenarios/breakeven` | POST | Calculate break-even CDR for given price |
| `/api/scenarios/export` | POST | Export scenario comparison to Excel |

### Utility Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/vintages` | GET | List available vintages |
| `/api/health` | GET | Health check |

---

## Frontend Routes

| Route | Component | Description |
|-------|-----------|-------------|
| `/` | `Dashboard` | Overview with key metrics and insights |
| `/analytics` | `PortfolioAnalytics` | Part 1: Full analytics dashboard |
| `/analytics/stratifications` | `StratificationView` | Detailed stratification tables |
| `/analytics/performance` | `PerformanceView` | Vintage performance curves |
| `/analytics/credit-risk` | `CreditRiskView` | EL, PD, LGD analysis |
| `/analytics/concentration` | `ConcentrationView` | Geographic & purpose concentration |
| `/analytics/delinquency` | `DelinquencyView` | Delinquency pipeline & roll rates |
| `/analytics/borrowers` | `BorrowerQualityView` | Borrower characteristics |
| `/analytics/trends` | `TrendAnalysisView` | Time series trends |
| `/analytics/data-quality` | `DataQualityView` | Data quality report |
| `/analytics/compare` | `CohortCompareView` | Cohort comparison tool |
| `/analytics/loans` | `LoanExplorer` | Loan-level drill-down |
| `/analytics/custom` | `CustomStratBuilder` | Custom stratification builder |
| `/cashflow` | `CashFlowProjection` | Part 2: IRR calculator |
| `/scenarios` | `ScenarioAnalysis` | Part 3: Scenario comparison |
| `/scenarios/manage` | `ScenarioManager` | Create/edit/delete scenarios |
| `/scenarios/compare` | `ScenarioComparison` | Run and view comparison results |
| `/export` | `ExportCenter` | Export & reporting |

---

## Implementation Phases

### Phase 1: Data Infrastructure (Days 1-2)
1. Set up project structure (backend + frontend)
2. Implement data loader with comprehensive cleaning
3. Data quality report generation
4. Unit tests for data parsing and validation

### Phase 2: Core Analytics (Days 3-4)
1. Basic metrics: stratifications, WAC, WAM, WALA, FICO, DTI
2. Performance metrics: CDR, CPR, loss severity by vintage
3. Credit risk metrics: EL, PD, LGD, EAD
4. Roll rates / transition matrix
5. Unit tests for all calculations

### Phase 3: Advanced Analytics (Days 5-6)
1. Concentration risk: HHI, geographic, purpose analysis
2. Yield analysis: gross/net yield, spreads
3. Delinquency pipeline: 30/60/90+ DPD, cure rates
4. Prepayment analysis: CPR by rate/grade/seasoning
5. Borrower quality: PTI, LTI, income analysis
6. Quality flags and warnings
7. Unit tests

### Phase 4: Insights & Analysis Tools (Days 7-8)
1. Automated insights engine
2. Dynamic filtering and segmentation
3. Cohort comparison tool
4. Time series trend analysis
5. Correlation analysis
6. Loss timing analysis
7. Custom stratification builder
8. Loan-level drill-down

### Phase 5: Cash Flow & Scenarios (Days 9-10)
1. Cash flow projection model
2. IRR calculation
3. Price solver (inverse IRR)
4. Scenario definitions (6 templates + unlimited custom)
5. Scenario CRUD operations (create, update, delete)
6. N-scenario comparison engine
7. Unit tests with known outputs

### Phase 6: API Layer (Day 11)
1. FastAPI endpoints for all Part 1-3 services
2. Request/response validation (Pydantic)
3. Filtering middleware
4. Export endpoints (Excel, CSV, PDF)
5. Error handling
6. API documentation (auto-generated OpenAPI)

### Phase 7: Frontend - Core Pages (Days 12-14)
1. React project setup with Vite + Tailwind
2. Dashboard with key metrics and insights
3. Portfolio Analytics main page
4. Stratification tables and charts
5. Performance visualization (vintage curves)
6. Credit risk and concentration dashboards

### Phase 8: Frontend - Advanced Features (Days 15-17)
1. Dynamic filter panel
2. Cohort comparison view
3. Data quality dashboard
4. Trend analysis charts
5. Loan explorer / drill-down
6. Custom stratification builder
7. Export center

### Phase 9: Frontend - Parts 2 & 3 (Days 18-19)
1. Cash Flow Projection page with input form
2. Cash flow waterfall chart and IRR gauge
3. Scenario Analysis page
4. Scenario comparison charts
5. Sensitivity heatmaps

### Phase 10: Integration & Polish (Days 20-21)
1. End-to-end testing
2. Performance optimization (data caching, lazy loading)
3. Responsive design polish
4. Documentation writeup
5. Presentation preparation

### Phase 11: Containerization (Day 22)
1. Multi-stage Dockerfile
2. Static file serving configuration
3. docker-compose setup
4. Health checks and environment config

---

## Verification Checklist

### Part 1: Portfolio Analytics

**Basic Metrics:**
- [ ] Stratifications sum to 100% of pool
- [ ] WAC matches manual calculation on sample
- [ ] WAM + WALA = original term (approximately)
- [ ] CDR + CPR + Current % ≈ 100% for mature vintages
- [ ] Loss severity in reasonable range (50-80%)

**Credit Risk Metrics:**
- [ ] Expected Loss = PD × LGD × EAD (verify formula)
- [ ] PD by grade increases A→G (lower grades = higher default)
- [ ] LGD in reasonable range (60-80% for unsecured consumer)
- [ ] EL rate typically 2-5% for consumer loan pools

**Concentration Metrics:**
- [ ] HHI calculation correct (sum of squared market shares × 10000)
- [ ] Top 10 state exposure sums correctly
- [ ] HHI < 1500 = diversified, 1500-2500 = moderate, > 2500 = concentrated

**Yield Metrics:**
- [ ] Net Yield = Gross Yield - Expected Loss Rate
- [ ] Spread to Treasury = WAC - Benchmark Rate
- [ ] Yield by grade increases A→G (risk premium)
- [ ] Excess Spread = WAC - Loss - Servicing > 0 (positive carry)

**Delinquency Metrics:**
- [ ] 30+ DPD > 60+ DPD > 90+ DPD (monotonic decrease)
- [ ] Delinquency pipeline $ < Total UPB
- [ ] Roll rates sum to 100% per row (transition matrix)

**Prepayment Metrics:**
- [ ] CPR by rate: higher rates = faster prepay (refinance incentive)
- [ ] CPR by grade: lower grades = slower prepay (less access to credit)
- [ ] Seasoning ramp: CPR increases with loan age then plateaus

**Borrower Quality:**
- [ ] Avg PTI typically 10-20% for consumer loans
- [ ] Avg LTI typically 0.2-0.5x for unsecured
- [ ] Employment length, homeowner rate in plausible ranges

**Quality Flags:**
- [ ] High DTI threshold (>35%) flagged correctly
- [ ] Low FICO threshold (<660) flagged correctly
- [ ] Flags trigger warnings when thresholds exceeded

### Part 2: Cash Flow Projection
- [ ] Cash flows amortize to zero at maturity (no defaults/prepays)
- [ ] IRR = WAC when price = 100% and no defaults/prepays
- [ ] Higher CDR → lower IRR
- [ ] Higher CPR → lower IRR (for above-par loans)
- [ ] Price solver inverts correctly: solve(project(price)) = price

### Part 3: Scenario Analysis
- [ ] N-scenario comparison works (test with 2, 5, 10+ scenarios)
- [ ] Stress scenarios have lower IRR than base (higher CDR → lower IRR)
- [ ] Upside scenarios have higher IRR than base (lower CDR → higher IRR)
- [ ] Derived multipliers apply correctly to base rates
- [ ] Custom scenarios with explicit CDR/CPR/severity work correctly
- [ ] Scenario CRUD operations work (create, read, update, delete)
- [ ] Break-even CDR is realistic (10-30% range)
- [ ] All scenarios visible in comparison table and charts

---

## Data Quality Notes

**Expected Issues in Lending Club Data:**
1. **Interest rate format**: "10.99%" string → parse to 0.1099 float
2. **Term format**: "36 months" string → parse to 36 integer
3. **Missing values**: Loans with null FICO, DTI → exclude from weighted averages
4. **Date parsing**: Various date formats → standardize to datetime
5. **Status normalization**: Multiple status values → map to standard categories
6. **Loan size outliers**: Some very small/large loans → consider capping

**Handling Strategy:**
- Log all dropped/modified records with reasons
- Provide data quality summary in UI
- Document assumptions in writeup

---

## Single Container Deployment

### Architecture

The application deploys as a **single container** that serves both the React frontend and FastAPI backend:

```
┌─────────────────────────────────────────────────────────────┐
│                    Single Container                         │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │                   FastAPI (uvicorn)                  │   │
│  │                      Port 8000                       │   │
│  │                                                      │   │
│  │  /api/*  →  Backend API routes                      │   │
│  │  /*      →  Static files (React build)              │   │
│  │                                                      │   │
│  │  ┌────────────────────────────────────────────────┐ │   │
│  │  │  backend/app/static/  ← React production build │ │   │
│  │  │  (index.html, assets/*)                        │ │   │
│  │  └────────────────────────────────────────────────┘ │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
│  Data Volume: /app/data  ← Lending Club CSV                │
└─────────────────────────────────────────────────────────────┘
```

### Project Structure (Updated for Single Container)

```
lending-prototype/
├── backend/
│   ├── app/
│   │   ├── __init__.py
│   │   ├── main.py              # FastAPI + static file serving
│   │   ├── routers/
│   │   │   ├── analytics.py
│   │   │   ├── cashflow.py
│   │   │   └── scenarios.py
│   │   ├── services/
│   │   │   ├── data_loader.py
│   │   │   ├── metrics.py
│   │   │   ├── cashflow.py
│   │   │   └── solver.py
│   │   ├── models/
│   │   │   └── schemas.py
│   │   └── static/              # React build output (gitignored)
│   ├── requirements.txt
│   └── tests/
├── frontend/
│   ├── src/
│   │   ├── App.tsx
│   │   ├── components/
│   │   │   ├── PortfolioAnalytics.tsx
│   │   │   ├── CashFlowProjection.tsx
│   │   │   ├── ScenarioAnalysis.tsx
│   │   │   └── charts/
│   │   │       ├── PoolCompositionCharts.tsx
│   │   │       ├── GeographicHeatmap.tsx
│   │   │       ├── VintagePerformanceChart.tsx
│   │   │       ├── CreditDistributionCharts.tsx
│   │   │       ├── RollRateHeatmap.tsx
│   │   │       ├── CashFlowWaterfall.tsx
│   │   │       ├── IRRGauge.tsx
│   │   │       ├── BalanceRunoffChart.tsx
│   │   │       ├── ScenarioComparisonChart.tsx
│   │   │       ├── ScenarioRadarChart.tsx
│   │   │       └── IRRSensitivityHeatmap.tsx
│   │   ├── hooks/
│   │   └── types/
│   ├── package.json
│   └── vite.config.ts
├── data/
│   └── lending-club-loan.csv
├── Dockerfile
├── docker-compose.yml
├── docs/
└── README.md
```

### FastAPI Static File Serving

**File:** `backend/app/main.py`

```python
from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pathlib import Path

app = FastAPI(title="Lending Portfolio Analyzer")

# Include API routers
app.include_router(analytics_router, prefix="/api/analytics")
app.include_router(cashflow_router, prefix="/api/cashflow")
app.include_router(scenarios_router, prefix="/api/scenarios")

# Serve React static files
static_path = Path(__file__).parent / "static"
if static_path.exists():
    app.mount("/assets", StaticFiles(directory=static_path / "assets"), name="assets")

    @app.get("/{full_path:path}")
    async def serve_spa(full_path: str):
        """Serve React SPA for all non-API routes"""
        file_path = static_path / full_path
        if file_path.exists() and file_path.is_file():
            return FileResponse(file_path)
        return FileResponse(static_path / "index.html")
```

### Dockerfile

```dockerfile
# Stage 1: Build React frontend
FROM node:20-alpine AS frontend-builder
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# Stage 2: Python runtime with frontend
FROM python:3.12-slim
WORKDIR /app

# Install Python dependencies
COPY backend/requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt

# Copy backend code
COPY backend/ ./backend/

# Copy frontend build to static directory
COPY --from=frontend-builder /app/frontend/dist ./backend/app/static/

# Create data directory
RUN mkdir -p /app/data

# Expose port
EXPOSE 8000

# Run with uvicorn
CMD ["uvicorn", "backend.app.main:app", "--host", "0.0.0.0", "--port", "8000"]
```

### Vite Configuration for SPA

**File:** `frontend/vite.config.ts`

```typescript
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
  },
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
    },
  },
})
```

---

## Kubernetes Deployment (apexalgo-iad)

### Deployment Target

- **Cluster:** apexalgo-iad
- **Namespace:** `lending-prototype`
- **Manifests Path:** `/home/coder/ardenone-cluster/cluster-configuration/apexalgo-iad/lending-prototype/`
- **Container Registry:** Docker Hub (ronaldraygun)
- **Public URL:** https://lending.jedarden.com
- **Ingress Controller:** Traefik (IngressRoute)
- **TLS:** cert-manager with Let's Encrypt
- **DNS:** external-dns with Cloudflare

### Deployment Workflow

See [Testing & Deployment Philosophy](#testing--deployment-philosophy) for the full deployment cycle.

**Key Points:**
1. GitHub Actions builds container on push to `main`
2. Container is tagged with auto-incremented semver (e.g., `0.1.5`)
3. **Manual step:** Update `deployment.yaml` with new image tag
4. ArgoCD syncs manifests automatically
5. **All testing happens against the deployed container at https://lending.jedarden.com**

### Semantic Versioning

**Version File:** `VERSION`
```
0.1.0
```

The version follows semver format: `MAJOR.MINOR.PATCH`
- **MAJOR**: Breaking changes (manual update required)
- **MINOR**: New features, backward compatible (manual update required)
- **PATCH**: **Automatically incremented on every build**

#### Automatic Version Increment Behavior

**The workflow automatically increments the PATCH version ONLY if the commit does NOT include a VERSION file change.**

| Scenario | Commit Includes VERSION Change? | Result |
|----------|--------------------------------|--------|
| Normal code commit | No | VERSION auto-incremented (0.1.0 → 0.1.1) |
| Manual minor bump | Yes (developer set 0.2.0) | VERSION used as-is (0.2.0) |
| Manual major bump | Yes (developer set 1.0.0) | VERSION used as-is (1.0.0) |
| Bug fix commit | No | VERSION auto-incremented (0.2.0 → 0.2.1) |

**How it works:**
1. Workflow checks if `VERSION` was modified in the triggering commit
2. **If VERSION was manually changed:** Use that version as-is (no auto-increment)
3. **If VERSION was NOT changed:** Auto-increment PATCH version
4. Update `VERSION` file (if auto-incremented)
5. Create git tag `v{VERSION}`
6. Build and push container with version tag

**For MAJOR or MINOR bumps:**
```bash
# Manually update VERSION in your commit
echo "0.2.0" > VERSION
git add VERSION
git commit -m "feat: new feature - bump to 0.2.0"
git push
# Workflow detects VERSION change, uses 0.2.0 exactly (no auto-increment)
```

**For normal code changes (auto-increment):**
```bash
# Just commit your code changes without touching VERSION
git add .
git commit -m "fix: resolve bug in analytics"
git push
# Workflow auto-increments: 0.2.0 → 0.2.1
```

### GitHub Actions Workflow

**File:** `.github/workflows/build-container.yml`

```yaml
name: Build Container

on:
  push:
    branches: [main]

env:
  DOCKERHUB_USERNAME: ronaldraygun
  IMAGE_NAME: lending-prototype
  CLUSTER_CONFIG_REPO: ardenone/ardenone-cluster
  DEPLOYMENT_PATH: cluster-configuration/apexalgo-iad/lending-prototype

jobs:
  build-and-deploy:
    runs-on: apexalgo-iad-runners
    permissions:
      contents: write

    steps:
      - name: Checkout repository
        uses: actions/checkout@v4
        with:
          fetch-depth: 2  # Need history to check if VERSION was changed
          token: ${{ secrets.GITHUB_TOKEN }}

      - name: Check if VERSION was manually updated
        id: version_check
        run: |
          # Check if VERSION file was modified in this commit
          if git diff --name-only HEAD~1 HEAD | grep -q "^VERSION$"; then
            echo "VERSION was manually updated in this commit"
            echo "manual_update=true" >> $GITHUB_OUTPUT
          else
            echo "VERSION was NOT updated - will auto-increment"
            echo "manual_update=false" >> $GITHUB_OUTPUT
          fi

      - name: Get current version
        id: version
        run: |
          if [ -f VERSION ]; then
            CURRENT_VERSION=$(cat VERSION)
          else
            CURRENT_VERSION="0.1.0"
          fi
          echo "current=$CURRENT_VERSION" >> $GITHUB_OUTPUT

      - name: Determine new version
        id: increment
        run: |
          CURRENT="${{ steps.version.outputs.current }}"
          MANUAL="${{ steps.version_check.outputs.manual_update }}"

          if [ "$MANUAL" = "true" ]; then
            # VERSION was manually updated - use it as-is
            NEW_VERSION="$CURRENT"
            echo "Using manually set version: $NEW_VERSION"
          else
            # Auto-increment PATCH version
            MAJOR=$(echo $CURRENT | cut -d. -f1)
            MINOR=$(echo $CURRENT | cut -d. -f2)
            PATCH=$(echo $CURRENT | cut -d. -f3)
            NEW_PATCH=$((PATCH + 1))
            NEW_VERSION="${MAJOR}.${MINOR}.${NEW_PATCH}"
            echo "Auto-incrementing to: $NEW_VERSION"
          fi

          echo "new_version=$NEW_VERSION" >> $GITHUB_OUTPUT

      - name: Update VERSION file (if auto-incremented)
        if: steps.version_check.outputs.manual_update == 'false'
        run: |
          echo "${{ steps.increment.outputs.new_version }}" > VERSION
          git config user.name "github-actions[bot]"
          git config user.email "github-actions[bot]@users.noreply.github.com"
          git add VERSION
          git commit -m "chore: bump version to ${{ steps.increment.outputs.new_version }}"
          git push

      - name: Create git tag
        run: |
          git tag "v${{ steps.increment.outputs.new_version }}"
          git push origin "v${{ steps.increment.outputs.new_version }}"

      - name: Set up Docker Buildx
        uses: docker/setup-buildx-action@v3

      - name: Log in to Docker Hub
        uses: docker/login-action@v3
        with:
          username: ${{ env.DOCKERHUB_USERNAME }}
          password: ${{ secrets.DOCKERHUB_TOKEN }}

      - name: Build and push
        uses: docker/build-push-action@v5
        with:
          context: .
          push: true
          tags: |
            ${{ env.DOCKERHUB_USERNAME }}/${{ env.IMAGE_NAME }}:${{ steps.increment.outputs.new_version }}
            ${{ env.DOCKERHUB_USERNAME }}/${{ env.IMAGE_NAME }}:latest
          labels: |
            org.opencontainers.image.version=${{ steps.increment.outputs.new_version }}
            org.opencontainers.image.source=${{ github.server_url }}/${{ github.repository }}
          cache-from: type=gha
          cache-to: type=gha,mode=max

      - name: Checkout cluster config repository
        uses: actions/checkout@v4
        with:
          repository: ${{ env.CLUSTER_CONFIG_REPO }}
          token: ${{ secrets.CLUSTER_CONFIG_TOKEN }}
          path: cluster-config

      - name: Update deployment manifest
        run: |
          cd cluster-config/${{ env.DEPLOYMENT_PATH }}

          # Update deployment.yaml with new image tag (ArgoCD deploys directly)
          sed -i "s|image: ronaldraygun/lending-prototype:.*|image: ronaldraygun/lending-prototype:${{ steps.increment.outputs.new_version }}|" deployment.yaml

          # Commit and push
          git config user.name "github-actions[bot]"
          git config user.email "github-actions[bot]@users.noreply.github.com"
          git add deployment.yaml
          git commit -m "deploy: lending-prototype v${{ steps.increment.outputs.new_version }}"
          git push

    outputs:
      version: ${{ steps.increment.outputs.new_version }}
```

**Required Secrets:**
| Secret | Description |
|--------|-------------|
| `DOCKERHUB_TOKEN` | Docker Hub access token for `ronaldraygun` account |
| `CLUSTER_CONFIG_TOKEN` | GitHub PAT with write access to `ardenone/ardenone-cluster` repo |

### Version Bump Types

For **minor** or **major** version bumps, manually edit the `VERSION` file:

```bash
# For new features (minor bump)
echo "0.2.0" > VERSION
git add VERSION
git commit -m "chore: bump minor version to 0.2.0"
git push

# For breaking changes (major bump)
echo "1.0.0" > VERSION
git add VERSION
git commit -m "chore: bump major version to 1.0.0"
git push
```

The workflow will then auto-increment the patch version from there (e.g., 0.2.0 → 0.2.1 → 0.2.2).

### Kubernetes Manifests (ArgoCD)

**Directory Structure:**
```
/home/coder/ardenone-cluster/cluster-configuration/apexalgo-iad/
└── lending-prototype/
    ├── namespace.yaml
    ├── deployment.yaml
    ├── service.yaml
    ├── configmap.yaml
    └── pvc.yaml
```

ArgoCD deploys these manifests directly (no Kustomize required).

**File:** `namespace.yaml`
```yaml
apiVersion: v1
kind: Namespace
metadata:
  name: lending-prototype
  labels:
    app.kubernetes.io/name: lending-prototype
    app.kubernetes.io/part-of: lending-analyzer
```

**File:** `deployment.yaml`
```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: lending-analyzer
  namespace: lending-prototype
  labels:
    app: lending-analyzer
spec:
  replicas: 1
  selector:
    matchLabels:
      app: lending-analyzer
  template:
    metadata:
      labels:
        app: lending-analyzer
    spec:
      containers:
        - name: lending-analyzer
          image: ronaldraygun/lending-prototype:0.1.0  # Updated by CI/CD
          ports:
            - containerPort: 8000
          env:
            - name: DATA_PATH
              value: /app/data/lending-club-loan.csv
          volumeMounts:
            - name: data-volume
              mountPath: /app/data
              readOnly: true
          resources:
            requests:
              memory: "512Mi"
              cpu: "250m"
            limits:
              memory: "2Gi"
              cpu: "1000m"
          livenessProbe:
            httpGet:
              path: /api/health
              port: 8000
            initialDelaySeconds: 30
            periodSeconds: 30
          readinessProbe:
            httpGet:
              path: /api/health
              port: 8000
            initialDelaySeconds: 10
            periodSeconds: 10
      volumes:
        - name: data-volume
          persistentVolumeClaim:
            claimName: lending-data-pvc
```

**File:** `service.yaml`
```yaml
apiVersion: v1
kind: Service
metadata:
  name: lending-analyzer
  namespace: lending-prototype
spec:
  selector:
    app: lending-analyzer
  ports:
    - port: 80
      targetPort: 8000
  type: ClusterIP
```

**File:** `pvc.yaml`
```yaml
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: lending-data-pvc
  namespace: lending-prototype
spec:
  accessModes:
    - ReadOnlyMany
  resources:
    requests:
      storage: 1Gi
  storageClassName: standard
```

**File:** `configmap.yaml`
```yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: lending-analyzer-config
  namespace: lending-prototype
data:
  DATA_PATH: /app/data/lending-club-loan.csv
  LOG_LEVEL: INFO
```

### IngressRoute (Traefik)

**File:** `ingressroute.yaml`
```yaml
apiVersion: traefik.io/v1alpha1
kind: IngressRoute
metadata:
  name: lending-analyzer
  namespace: lending-prototype
  annotations:
    external-dns.alpha.kubernetes.io/hostname: lending.jedarden.com
spec:
  entryPoints:
    - websecure
  routes:
    - match: Host(`lending.jedarden.com`)
      kind: Rule
      services:
        - name: lending-analyzer
          port: 80
  tls:
    certResolver: letsencrypt
```

### Certificate (cert-manager)

**File:** `certificate.yaml`
```yaml
apiVersion: cert-manager.io/v1
kind: Certificate
metadata:
  name: lending-jedarden-com
  namespace: lending-prototype
spec:
  secretName: lending-jedarden-com-tls
  issuerRef:
    name: letsencrypt-prod
    kind: ClusterIssuer
  dnsNames:
    - lending.jedarden.com
```

---

## Commands Reference

### Full Deployment Cycle

**All testing is performed against the deployed container. There is no local testing.**

```bash
# ═══════════════════════════════════════════════════════════════════
# STEP 1: Make code changes
# ═══════════════════════════════════════════════════════════════════
cd /home/coder/lending-prototype
# ... edit files ...

# ═══════════════════════════════════════════════════════════════════
# STEP 2: Push to GitHub (triggers container build)
# ═══════════════════════════════════════════════════════════════════
git add .
git commit -m "feat: description of change"
git push

# ═══════════════════════════════════════════════════════════════════
# STEP 3: Monitor GitHub Actions
# ═══════════════════════════════════════════════════════════════════
# Go to: https://github.com/ardenone/lending-prototype/actions
# Wait for build to complete
# Note the new version number (e.g., 0.1.5)

# ═══════════════════════════════════════════════════════════════════
# STEP 4: Update deployment manifest with new image tag
# ═══════════════════════════════════════════════════════════════════
cd /home/coder/ardenone-cluster/cluster-configuration/apexalgo-iad/lending-prototype

# Replace VERSION with actual version from GitHub Actions
sed -i 's|image: ronaldraygun/lending-prototype:.*|image: ronaldraygun/lending-prototype:VERSION|' deployment.yaml

# ═══════════════════════════════════════════════════════════════════
# STEP 5: Push manifest changes (triggers ArgoCD sync)
# ═══════════════════════════════════════════════════════════════════
git add deployment.yaml
git commit -m "deploy: lending-prototype vVERSION"
git push

# ═══════════════════════════════════════════════════════════════════
# STEP 6: Monitor ArgoCD
# ═══════════════════════════════════════════════════════════════════
# Check ArgoCD UI for sync status
# Or use CLI:
export KUBECONFIG=/home/coder/.kube/apexalgo-iad.kubeconfig
kubectl get pods -n lending-prototype -w

# ═══════════════════════════════════════════════════════════════════
# STEP 7: Monitor pod logs for startup errors
# ═══════════════════════════════════════════════════════════════════
kubectl logs -f deployment/lending-analyzer -n lending-prototype

# ═══════════════════════════════════════════════════════════════════
# STEP 8: Test against deployed implementation
# ═══════════════════════════════════════════════════════════════════
# Health check
curl https://lending.jedarden.com/api/health

# API tests
curl https://lending.jedarden.com/api/analytics/summary
curl https://lending.jedarden.com/api/analytics/stratifications?type=grade

# UI testing
# Open https://lending.jedarden.com in browser
```

### Monitoring Commands

```bash
export KUBECONFIG=/home/coder/.kube/apexalgo-iad.kubeconfig

# Pod status
kubectl get pods -n lending-prototype

# Pod logs (follow)
kubectl logs -f deployment/lending-analyzer -n lending-prototype

# Describe pod (for troubleshooting)
kubectl describe pod -n lending-prototype -l app=lending-analyzer

# Check service
kubectl get svc -n lending-prototype

# Check ingress
kubectl get ingressroute -n lending-prototype
```

### Quick Health Checks

```bash
# API health
curl -s https://lending.jedarden.com/api/health | jq .

# Check response time
curl -w "\nTime: %{time_total}s\n" -o /dev/null -s https://lending.jedarden.com/api/health
```

### Build Frontend Only

```bash
cd frontend
npm run build
# Output in frontend/dist/ - copy to backend/app/static/ for local testing
cp -r dist/* ../backend/app/static/
```

---

## Troubleshooting & Testing Tools

Three primary tools are available for troubleshooting and testing the deployed application from the devpod environment.

### 1. Playwright (UI Testing)

Use Playwright to run automated browser tests against the deployed container at `https://lending.jedarden.com`. This ensures the user interface works as expected in the production environment.

**Installation:**
```bash
cd /home/coder/lending-prototype
npm install -D @playwright/test
npx playwright install chromium
```

**Example Test:**
```typescript
// tests/ui.spec.ts
import { test, expect } from '@playwright/test';

test('homepage loads correctly', async ({ page }) => {
  await page.goto('https://lending.jedarden.com');
  await expect(page).toHaveTitle(/Lending/);
});

test('health endpoint returns OK', async ({ request }) => {
  const response = await request.get('https://lending.jedarden.com/api/health');
  expect(response.ok()).toBeTruthy();
});

test('analytics summary loads', async ({ page }) => {
  await page.goto('https://lending.jedarden.com');
  // Wait for data to load
  await expect(page.locator('[data-testid="summary-panel"]')).toBeVisible();
});
```

**Running Tests:**
```bash
# Run all Playwright tests
npx playwright test

# Run with headed browser (visible)
npx playwright test --headed

# Run specific test file
npx playwright test tests/ui.spec.ts

# Generate HTML report
npx playwright test --reporter=html
```

### 2. VictoriaLogs (Log Querying)

VictoriaLogs provides centralized log aggregation for querying pod logs. Use it to search and analyze application logs without direct kubectl access.

**Query Interface:**
- **URL:** Access via VictoriaLogs UI or API endpoint (cluster-specific)

**Common Queries:**
```bash
# Query logs for lending-prototype namespace
# Filter by namespace
{namespace="lending-prototype"}

# Filter by pod name pattern
{namespace="lending-prototype", pod=~"lending-analyzer.*"}

# Search for errors
{namespace="lending-prototype"} |= "ERROR"

# Search for specific endpoint access
{namespace="lending-prototype"} |= "/api/analytics/summary"

# Time-bounded query (last 1 hour)
{namespace="lending-prototype"} | _time > now() - 1h
```

**API Query Example:**
```bash
# Query via curl (adjust endpoint as needed)
curl -G 'http://victorialogs:9428/select/logsql/query' \
  --data-urlencode 'query={namespace="lending-prototype"} |= "ERROR"' \
  --data-urlencode 'limit=100'
```

### 3. kubectl via Proxy (apexalgo-iad Cluster Access)

kubectl commands against the apexalgo-iad cluster are available via a pre-configured proxy from this devpod environment.

**Setup:**
```bash
# Use the mounted kubeconfig
export KUBECONFIG=/home/coder/.kube/apexalgo-iad.kubeconfig
```

**Common Commands:**
```bash
# Check pod status
kubectl get pods -n lending-prototype

# View pod logs
kubectl logs -f deployment/lending-analyzer -n lending-prototype

# Describe pod for troubleshooting
kubectl describe pod -l app=lending-analyzer -n lending-prototype

# Check service endpoints
kubectl get svc -n lending-prototype

# Check events for issues
kubectl get events -n lending-prototype --sort-by='.lastTimestamp'

# Check resource usage
kubectl top pods -n lending-prototype
```

**Direct Proxy Access (Alternative):**
```bash
# Use cluster DNS directly
kubectl --server=http://kubectl-apexalgo-iad.devpod.svc.cluster.local:8001 \
  get pods -n lending-prototype

# Health check
curl http://kubectl-apexalgo-iad.devpod.svc.cluster.local:8001/healthz
```

**Troubleshooting Workflow:**
```bash
# 1. Set kubeconfig
export KUBECONFIG=/home/coder/.kube/apexalgo-iad.kubeconfig

# 2. Check if pods are running
kubectl get pods -n lending-prototype

# 3. If pod is in CrashLoopBackOff, check logs
kubectl logs deployment/lending-analyzer -n lending-prototype --previous

# 4. Check pod events
kubectl describe pod -l app=lending-analyzer -n lending-prototype | grep -A 20 Events

# 5. Check if service is routing correctly
kubectl get endpoints -n lending-prototype
```

**Note:** The kubectl proxy uses the `devpod-observer` ServiceAccount with read-only access. Write operations (create, delete, patch) are not permitted.
