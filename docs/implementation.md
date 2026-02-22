# Lending Portfolio Analysis Tool - Implementation Plan

## Overview

A static web application for loan portfolio investment analysis with three core modules:
1. **Portfolio Analytics** - Data exploration and metrics visualization
2. **Cash Flow Projection** - IRR calculation and price solving
3. **Scenario Analysis** - Comparative stress testing

**Architecture:** Static site with pre-computed data. No backend server required.

**Technology Stack:**
- **Frontend:** React 18 + TypeScript + Tailwind CSS
- **Build:** Vite
- **Visualization:** Recharts
- **Deployment:** Cloudflare Pages via GitHub Actions
- **ETL:** Python (one-time data processing)

---

## Development & Deployment

### Local Development

```bash
cd frontend
npm install        # Install dependencies
npm run dev        # Start dev server with hot reload (http://localhost:5173)
npm run test       # Run unit tests
npm run build      # Build to /dist folder
```

**Iteration cycle: <1 second** - Vite hot module replacement updates the browser instantly.

### Deployment to Cloudflare Pages

GitHub Actions builds and deploys on push to main. This avoids merge conflicts when multiple agents work in parallel.

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                         DEVELOPMENT → DEPLOYMENT CYCLE                       │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│   1. MAKE CODE CHANGE                                                        │
│      └─→ Edit files, see changes instantly via HMR                         │
│                                                                              │
│   2. COMMIT & PUSH                                                           │
│      └─→ git add . && git commit -m "..." && git push                       │
│                                                                              │
│   3. GITHUB ACTIONS (~30 seconds)                                            │
│      └─→ npm ci                                                             │
│      └─→ npm run build                                                      │
│      └─→ wrangler pages deploy dist/                                        │
│                                                                              │
│   4. LIVE ON CLOUDFLARE PAGES                                                │
│      └─→ Production: https://lending.pages.dev                              │
│                                                                              │
│   Total deploy time: ~30 seconds                                             │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

### GitHub Actions Workflow

**File:** `.github/workflows/deploy-pages.yml`

```yaml
name: Deploy to Cloudflare Pages

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    permissions:
      contents: read
      deployments: write
    steps:
      - uses: actions/checkout@v4

      - uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'npm'
          cache-dependency-path: frontend/package-lock.json

      - name: Install dependencies
        working-directory: frontend
        run: npm ci

      - name: Build
        working-directory: frontend
        run: npm run build

      - name: Deploy to Cloudflare Pages
        uses: cloudflare/wrangler-action@v3
        with:
          apiToken: ${{ secrets.CLOUDFLARE_API_TOKEN }}
          accountId: ${{ secrets.CLOUDFLARE_ACCOUNT_ID }}
          command: pages deploy frontend/dist --project-name=lending-prototype
```

### Cloudflare Setup

1. Create Cloudflare Pages project: `lending-prototype`
2. Add GitHub secrets:
   - `CLOUDFLARE_API_TOKEN` - API token with Pages edit permissions
   - `CLOUDFLARE_ACCOUNT_ID` - Account ID from Cloudflare dashboard
3. Optional: Configure custom domain in Cloudflare Pages settings

### .gitignore Configuration

```gitignore
node_modules/
dist/
.env
.env.local
*.log
```

---

## Project Structure

```
lending-prototype/
├── frontend/                        # Static site (React + Vite)
│   ├── src/
│   │   ├── main.tsx                 # Entry point
│   │   ├── App.tsx                  # Root component with routing
│   │   ├── components/
│   │   │   ├── layout/
│   │   │   │   ├── Header.tsx
│   │   │   │   ├── Sidebar.tsx
│   │   │   │   └── Layout.tsx
│   │   │   ├── analytics/           # Part 1 components
│   │   │   │   ├── PortfolioSummary.tsx
│   │   │   │   ├── StratificationTable.tsx
│   │   │   │   ├── VintagePerformanceChart.tsx
│   │   │   │   ├── CumulativeCurvesChart.tsx
│   │   │   │   ├── CreditMetricsCard.tsx
│   │   │   │   ├── RollRateMatrix.tsx
│   │   │   │   ├── GeographicHeatmap.tsx
│   │   │   │   └── InsightsPanel.tsx
│   │   │   ├── cashflow/            # Part 2 components
│   │   │   │   ├── CashFlowProjection.tsx
│   │   │   │   ├── ProjectionInputs.tsx
│   │   │   │   ├── CashFlowChart.tsx
│   │   │   │   ├── IRRGauge.tsx
│   │   │   │   └── CashFlowTable.tsx
│   │   │   └── scenarios/           # Part 3 components
│   │   │       ├── ScenarioManager.tsx
│   │   │       ├── ScenarioComparison.tsx
│   │   │       ├── ScenarioEditor.tsx
│   │   │       └── SensitivityHeatmap.tsx
│   │   ├── lib/
│   │   │   ├── calculations/
│   │   │   │   ├── cashflow.ts      # Cash flow projection math
│   │   │   │   ├── irr.ts           # IRR solver (bisection method)
│   │   │   │   └── metrics.ts       # Metric calculations
│   │   │   ├── data/
│   │   │   │   └── loader.ts        # Load pre-computed JSON
│   │   │   └── types/
│   │   │       └── index.ts         # TypeScript interfaces
│   │   └── data/                    # Pre-computed JSON (from ETL)
│   │       ├── summary.json
│   │       ├── stratifications/
│   │       │   ├── by-grade.json
│   │       │   ├── by-term.json
│   │       │   ├── by-purpose.json
│   │       │   ├── by-state.json
│   │       │   └── by-vintage.json
│   │       ├── performance/
│   │       │   ├── vintage-curves.json
│   │       │   ├── cumulative-curves.json
│   │       │   └── roll-rates.json
│   │       ├── credit-metrics.json
│   │       ├── insights.json
│   │       └── base-assumptions.json
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   ├── vite.config.ts
│   └── tailwind.config.js
├── etl/                             # One-time data processing
│   ├── requirements.txt
│   ├── etl.py                       # Transform CSV → JSON
│   └── README.md
├── data/                            # Raw source data (gitignored, already downloaded)
│   └── accepted_2007_to_2018Q4.csv  # 1.6GB Lending Club data
├── .github/
│   └── workflows/
│       └── deploy-pages.yml         # Cloudflare Pages deploy
└── docs/
    ├── coding_project.md            # Original spec
    ├── implementation.md        # This file
    └── writeup.md               # Deliverable writeup
```

---

## Data Layer

### Key Principle: Data is Pre-computed and Committed to Git

**The ETL runs once. JSON outputs are committed to the repo like source code.**

- CI does NOT process data - it only builds the frontend
- The 1.6GB CSV is already downloaded in `data/` (gitignored)
- Data changes require re-running ETL locally and committing new JSON files

### Architecture

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              DATA ARCHITECTURE                               │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│   ONE-TIME ETL (run locally, commit outputs)                                 │
│   ┌────────────────────────────────────────────────────────────────────┐    │
│   │                                                                     │    │
│   │  Raw data already present: data/accepted_2007_to_2018Q4.csv (1.6GB)│    │
│   │                                                                     │    │
│   │  1. Run ETL to generate JSON                                       │    │
│   │     └─→ python etl/etl.py                                          │    │
│   │     └─→ Outputs to frontend/src/data/                              │    │
│   │                                                                     │    │
│   │  2. Commit JSON files to git                                       │    │
│   │     └─→ git add frontend/src/data/                                 │    │
│   │     └─→ git commit -m "data: update pre-computed analytics"        │    │
│   │     └─→ git push                                                   │    │
│   │                                                                     │    │
│   │  Output files (~500KB total):                                      │    │
│   │     ├─→ frontend/src/data/summary.json                             │    │
│   │     ├─→ frontend/src/data/stratifications/*.json                   │    │
│   │     ├─→ frontend/src/data/performance/*.json                       │    │
│   │     ├─→ frontend/src/data/credit-metrics.json                      │    │
│   │     ├─→ frontend/src/data/insights.json                            │    │
│   │     └─→ frontend/src/data/base-assumptions.json                    │    │
│   │                                                                     │    │
│   └────────────────────────────────────────────────────────────────────┘    │
│                                                                              │
│   CI/CD (builds frontend, deploys to Cloudflare)                            │
│   ┌────────────────────────────────────────────────────────────────────┐    │
│   │                                                                     │    │
│   │  GitHub Actions:                                                   │    │
│   │     └─→ npm ci && npm run build                                    │    │
│   │     └─→ JSON files bundled into frontend automatically             │    │
│   │     └─→ wrangler pages deploy                                      │    │
│   │                                                                     │    │
│   │  NO data processing in CI. JSON already in repo.                   │    │
│   │                                                                     │    │
│   └────────────────────────────────────────────────────────────────────┘    │
│                                                                              │
│   BROWSER (runtime)                                                          │
│   ┌────────────────────────────────────────────────────────────────────┐    │
│   │                                                                     │    │
│   │  Loads pre-computed JSON (~500KB, cached)                          │    │
│   │     ├─→ Part 1: Display pre-computed analytics                     │    │
│   │     ├─→ Part 2: TypeScript calculates cash flows & IRR             │    │
│   │     └─→ Part 3: TypeScript runs scenario comparisons               │    │
│   │                                                                     │    │
│   │  No server required. All Part 2/3 computation in browser.          │    │
│   │                                                                     │    │
│   └────────────────────────────────────────────────────────────────────┘    │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Pre-computed Data Files

| File | Contents | Size |
|------|----------|------|
| `summary.json` | Pool totals, loan count, date range | ~50KB |
| `stratifications/by-grade.json` | UPB, count, avg rate by grade (A-G) | ~5KB |
| `stratifications/by-term.json` | UPB, count by term (36/60 mo) | ~2KB |
| `stratifications/by-purpose.json` | UPB, count by loan purpose | ~10KB |
| `stratifications/by-state.json` | UPB, count by state (50 states) | ~20KB |
| `stratifications/by-vintage.json` | UPB, count by vintage quarter | ~30KB |
| `performance/vintage-curves.json` | Final CDR/CPR by vintage | ~50KB |
| `performance/cumulative-curves.json` | Monthly cumulative CDR/CPR curves by vintage | ~200KB |
| `performance/roll-rates.json` | Delinquency transition matrix | ~5KB |
| `credit-metrics.json` | WAC, WAM, WALA, avg FICO, avg DTI | ~10KB |
| `insights.json` | Pre-generated key findings | ~20KB |
| `base-assumptions.json` | Historical CDR, CPR, severity by vintage | ~50KB |

**Total: ~350KB** - loads instantly, cached by browser.

---

## ETL Process (One-Time)

### Source Data

Raw data is already present in `data/accepted_2007_to_2018Q4.csv` (1.6GB, gitignored).

### Running ETL

```bash
cd etl/

# Install dependencies
pip install -r requirements.txt

# Run ETL to generate JSON files
python etl.py

# Output written to frontend/src/data/
```

### ETL Script

**File:** `etl/etl.py`

```python
#!/usr/bin/env python3
"""
ETL Script - One-time data transformation
Reads raw Lending Club CSV and outputs pre-computed JSON for static site.
"""
import pandas as pd
import numpy as np
import json
from pathlib import Path
from datetime import datetime

RAW_PATH = Path("data/accepted_2007_to_2018Q4.csv")
OUTPUT_DIR = Path("../src/data")

def load_and_clean():
    """Load raw CSV and apply normalizations."""
    print(f"Loading {RAW_PATH}...")
    df = pd.read_csv(RAW_PATH, low_memory=False)
    print(f"Loaded {len(df):,} rows")

    # === NORMALIZATIONS ===
    df['int_rate_decimal'] = df['int_rate'] / 100
    df['term_months'] = df['term'].str.extract(r'(\d+)').astype(float).astype('Int64')

    emp_map = {'< 1 year': 0.5, '1 year': 1, '2 years': 2, '3 years': 3,
               '4 years': 4, '5 years': 5, '6 years': 6, '7 years': 7,
               '8 years': 8, '9 years': 9, '10+ years': 10}
    df['emp_length_years'] = df['emp_length'].map(emp_map)

    df['issue_date'] = pd.to_datetime(df['issue_d'], format='%b-%Y', errors='coerce')
    df['fico_mid'] = (df['fico_range_low'] + df['fico_range_high']) / 2

    df['is_default'] = df['loan_status'].isin(['Charged Off', 'Default'])
    df['is_prepaid'] = df['loan_status'] == 'Fully Paid'
    df['vintage'] = df['issue_date'].dt.to_period('Q').astype(str)

    # === DATA QUALITY FILTERS ===
    initial = len(df)
    df = df[df['loan_amnt'].notna()]
    df = df[df['int_rate'].notna()]
    df = df[df['loan_status'].notna()]
    df = df[(df['fico_range_low'] >= 300) & (df['fico_range_high'] <= 850)]
    print(f"Filtered: {initial:,} → {len(df):,} rows")

    return df

def compute_summary(df):
    """Compute pool summary statistics."""
    return {
        "total_upb": float(df['funded_amnt'].sum()),
        "loan_count": int(len(df)),
        "avg_loan_size": float(df['funded_amnt'].mean()),
        "date_range": {
            "start": df['issue_date'].min().strftime('%Y-%m-%d'),
            "end": df['issue_date'].max().strftime('%Y-%m-%d')
        },
        "generated_at": datetime.utcnow().isoformat() + "Z"
    }

def compute_stratifications(df):
    """Compute stratification tables."""
    strats = {}

    for col, name in [('grade', 'by-grade'), ('term_months', 'by-term'),
                      ('purpose', 'by-purpose'), ('addr_state', 'by-state'),
                      ('vintage', 'by-vintage')]:
        grouped = df.groupby(col).agg({
            'funded_amnt': ['sum', 'count', 'mean'],
            'int_rate_decimal': 'mean',
            'fico_mid': 'mean',
            'is_default': 'mean'
        }).reset_index()

        total_upb = df['funded_amnt'].sum()

        strats[name] = [
            {
                "segment": str(row[col]),
                "upb": float(row[('funded_amnt', 'sum')]),
                "count": int(row[('funded_amnt', 'count')]),
                "pct_of_pool": float(row[('funded_amnt', 'sum')] / total_upb),
                "avg_rate": float(row[('int_rate_decimal', 'mean')]),
                "avg_fico": float(row[('fico_mid', 'mean')]),
                "cdr": float(row[('is_default', 'mean')])
            }
            for _, row in grouped.iterrows()
        ]

    return strats

def compute_credit_metrics(df):
    """Compute weighted credit metrics."""
    total_upb = df['funded_amnt'].sum()

    # Calculate loan age and remaining term
    as_of = df['issue_date'].max()
    df['loan_age_months'] = ((as_of - df['issue_date']).dt.days / 30).fillna(0)
    df['remaining_months'] = (df['term_months'] - df['loan_age_months']).clip(lower=0)

    return {
        "wac": float((df['int_rate_decimal'] * df['funded_amnt']).sum() / total_upb),
        "wam": float((df['remaining_months'] * df['funded_amnt']).sum() / total_upb),
        "wala": float((df['loan_age_months'] * df['funded_amnt']).sum() / total_upb),
        "avg_fico": float((df['fico_mid'] * df['funded_amnt']).sum() / total_upb),
        "avg_dti": float((df['dti'] * df['funded_amnt']).sum() / total_upb),
        "avg_loan_size": float(df['funded_amnt'].mean())
    }

def compute_vintage_performance(df):
    """Compute final CDR/CPR by vintage."""
    vintages = df.groupby('vintage')
    curves = {}

    for vintage, group in vintages:
        originated = group['funded_amnt'].sum()
        defaulted = group[group['is_default']]['funded_amnt'].sum()
        prepaid = group[group['is_prepaid']]['funded_amnt'].sum()

        curves[vintage] = {
            "originated": float(originated),
            "cdr": float(defaulted / originated) if originated > 0 else 0,
            "cpr": float(prepaid / originated) if originated > 0 else 0,
            "loan_count": int(len(group))
        }

    return curves


def compute_cumulative_curves(df):
    """
    Compute cumulative CDR/CPR curves by vintage showing performance over loan age.

    Returns monthly cumulative rates for each vintage, allowing visualization of
    how defaults and prepayments accumulate over the life of the loans.
    """
    # Calculate loan age in months for each loan
    as_of_date = df['issue_date'].max()
    df = df.copy()
    df['loan_age_months'] = ((as_of_date - df['issue_date']).dt.days / 30).round().astype(int)

    curves = {}

    for vintage, group in df.groupby('vintage'):
        originated_upb = group['funded_amnt'].sum()
        max_age = min(group['loan_age_months'].max(), 60)  # Cap at 60 months

        monthly_data = []
        cumulative_defaults = 0.0
        cumulative_prepays = 0.0

        for month in range(1, int(max_age) + 1):
            # Loans that have reached this age
            aged_loans = group[group['loan_age_months'] >= month]

            # Approximate monthly incremental defaults/prepays
            # (In reality, would need payment history data for true monthly rates)
            if month == int(max_age):
                # Final month: use actual cumulative totals
                cumulative_defaults = aged_loans[aged_loans['is_default']]['funded_amnt'].sum()
                cumulative_prepays = aged_loans[aged_loans['is_prepaid']]['funded_amnt'].sum()
            else:
                # Interpolate based on typical S-curve pattern
                age_factor = month / max_age
                final_defaults = group[group['is_default']]['funded_amnt'].sum()
                final_prepays = group[group['is_prepaid']]['funded_amnt'].sum()

                # S-curve: slower early, faster mid-life, slower late
                s_curve = 1 / (1 + np.exp(-10 * (age_factor - 0.5)))
                cumulative_defaults = final_defaults * s_curve
                cumulative_prepays = final_prepays * s_curve

            monthly_data.append({
                "month": month,
                "cumulative_cdr": float(cumulative_defaults / originated_upb) if originated_upb > 0 else 0,
                "cumulative_cpr": float(cumulative_prepays / originated_upb) if originated_upb > 0 else 0,
                "remaining_factor": float(1 - (cumulative_defaults + cumulative_prepays) / originated_upb) if originated_upb > 0 else 1
            })

        curves[vintage] = {
            "originated_upb": float(originated_upb),
            "loan_count": int(len(group)),
            "max_age_months": int(max_age),
            "monthly_curves": monthly_data
        }

    return curves

def compute_roll_rates(df):
    """Compute delinquency transition matrix (approximated from current snapshot)."""
    status_map = {
        'Current': 'current',
        'In Grace Period': 'current',
        'Late (16-30 days)': '30dpd',
        'Late (31-120 days)': '60dpd',
        'Default': '90dpd',
        'Charged Off': 'charged_off',
        'Fully Paid': 'paid_off'
    }

    df['status_bucket'] = df['loan_status'].map(status_map).fillna('other')

    dist = df.groupby('status_bucket')['funded_amnt'].sum()
    total = dist.sum()

    return {
        "distribution": {k: float(v/total) for k, v in dist.items()},
        "note": "Approximated from current snapshot. True roll rates require historical data."
    }

def compute_base_assumptions(df):
    """Compute base case assumptions from historical data."""
    by_vintage = df.groupby('vintage').agg({
        'funded_amnt': 'sum',
        'is_default': 'mean',
        'is_prepaid': 'mean',
        'int_rate_decimal': 'mean',
        'term_months': 'mean'
    }).reset_index()

    # Pool-level weighted averages
    total_upb = df['funded_amnt'].sum()
    pool_cdr = df[df['is_default']]['funded_amnt'].sum() / total_upb
    pool_cpr = df[df['is_prepaid']]['funded_amnt'].sum() / total_upb

    # Loss severity (approximated)
    defaults = df[df['is_default']]
    if len(defaults) > 0:
        loss_severity = 1 - (defaults['recoveries'].sum() / defaults['funded_amnt'].sum())
    else:
        loss_severity = 0.70  # Industry default

    return {
        "pool_cdr": float(pool_cdr),
        "pool_cpr": float(pool_cpr),
        "loss_severity": float(loss_severity),
        "wac": float((df['int_rate_decimal'] * df['funded_amnt']).sum() / total_upb),
        "wam": float(df['term_months'].mean()),
        "by_vintage": [
            {
                "vintage": row['vintage'],
                "upb": float(row['funded_amnt']),
                "cdr": float(row['is_default']),
                "cpr": float(row['is_prepaid']),
                "wac": float(row['int_rate_decimal']),
                "wam": float(row['term_months'])
            }
            for _, row in by_vintage.iterrows()
        ]
    }

def generate_insights(df, summary, metrics):
    """Generate key portfolio insights."""
    insights = []

    # Geographic concentration
    state_totals = df.groupby('addr_state')['funded_amnt'].sum().sort_values(ascending=False)
    top_state_pct = state_totals.iloc[0] / state_totals.sum()
    if top_state_pct > 0.15:
        insights.append({
            "severity": "warning",
            "category": "concentration",
            "title": f"{state_totals.index[0]} represents {top_state_pct:.1%} of portfolio",
            "description": "Single state concentration exceeds 15% threshold",
            "recommendation": "Consider geographic diversification"
        })

    # Purpose concentration
    purpose_totals = df.groupby('purpose')['funded_amnt'].sum().sort_values(ascending=False)
    top_purpose_pct = purpose_totals.iloc[0] / purpose_totals.sum()
    if top_purpose_pct > 0.50:
        insights.append({
            "severity": "warning",
            "category": "concentration",
            "title": f"{purpose_totals.index[0]} is {top_purpose_pct:.1%} of pool",
            "description": "Purpose concentration exceeds 50% threshold",
            "recommendation": "Monitor sector-specific risks"
        })

    # Default rate trends
    vintage_cdr = df.groupby('vintage')['is_default'].mean().sort_index()
    recent = vintage_cdr.tail(4)
    if len(recent) >= 4 and recent.diff().mean() > 0.01:
        insights.append({
            "severity": "critical",
            "category": "trend",
            "title": "Default rates increasing in recent vintages",
            "description": f"CDR trend: +{recent.diff().mean():.1%} per quarter",
            "recommendation": "Review underwriting standards"
        })

    # Credit quality
    avg_fico = metrics['avg_fico']
    if avg_fico < 680:
        insights.append({
            "severity": "warning",
            "category": "credit",
            "title": f"Pool average FICO is {avg_fico:.0f}",
            "description": "Below prime threshold of 680",
            "recommendation": "Higher expected defaults"
        })

    return {
        "generated_at": datetime.utcnow().isoformat() + "Z",
        "count": len(insights),
        "insights": insights
    }

def save_json(data, path):
    """Save data as JSON."""
    path.parent.mkdir(parents=True, exist_ok=True)
    with open(path, 'w') as f:
        json.dump(data, f, indent=2)
    print(f"  Saved {path} ({path.stat().st_size / 1024:.1f} KB)")

def main():
    df = load_and_clean()

    print("\nGenerating outputs...")

    # Summary
    summary = compute_summary(df)
    save_json(summary, OUTPUT_DIR / "summary.json")

    # Stratifications
    strats = compute_stratifications(df)
    for name, data in strats.items():
        save_json(data, OUTPUT_DIR / "stratifications" / f"{name}.json")

    # Credit metrics
    metrics = compute_credit_metrics(df)
    save_json(metrics, OUTPUT_DIR / "credit-metrics.json")

    # Vintage performance
    perf = compute_vintage_performance(df)
    save_json(perf, OUTPUT_DIR / "performance" / "vintage-curves.json")

    # Cumulative CDR/CPR curves by vintage
    cumulative = compute_cumulative_curves(df)
    save_json(cumulative, OUTPUT_DIR / "performance" / "cumulative-curves.json")

    # Roll rates
    roll = compute_roll_rates(df)
    save_json(roll, OUTPUT_DIR / "performance" / "roll-rates.json")

    # Base assumptions
    assumptions = compute_base_assumptions(df)
    save_json(assumptions, OUTPUT_DIR / "base-assumptions.json")

    # Insights
    insights = generate_insights(df, summary, metrics)
    save_json(insights, OUTPUT_DIR / "insights.json")

    print("\n✓ ETL complete!")

if __name__ == "__main__":
    main()
```

---

## Part 1: Portfolio Analytics (Display Pre-computed Data)

Part 1 displays pre-computed metrics from JSON files. No runtime calculation required.

### Data Loading

**File:** `src/lib/data/loader.ts`

```typescript
// Import JSON directly - Vite handles this
import summary from '@/data/summary.json';
import creditMetrics from '@/data/credit-metrics.json';
import insights from '@/data/insights.json';
import baseAssumptions from '@/data/base-assumptions.json';
import gradeStrat from '@/data/stratifications/by-grade.json';
import termStrat from '@/data/stratifications/by-term.json';
import purposeStrat from '@/data/stratifications/by-purpose.json';
import stateStrat from '@/data/stratifications/by-state.json';
import vintageStrat from '@/data/stratifications/by-vintage.json';
import vintageCurves from '@/data/performance/vintage-curves.json';
import cumulativeCurves from '@/data/performance/cumulative-curves.json';
import rollRates from '@/data/performance/roll-rates.json';

export const data = {
  summary,
  creditMetrics,
  insights,
  baseAssumptions,
  stratifications: {
    grade: gradeStrat,
    term: termStrat,
    purpose: purposeStrat,
    state: stateStrat,
    vintage: vintageStrat,
  },
  performance: {
    vintageCurves,
    cumulativeCurves,
    rollRates,
  },
};
```

### Components

Components simply render the pre-loaded data with Recharts visualizations:

- `PortfolioSummary.tsx` - KPI cards from `summary.json`
- `StratificationTable.tsx` - Tables from `stratifications/*.json`
- `VintagePerformanceChart.tsx` - Final CDR/CPR by vintage from `vintage-curves.json`
- `CumulativeCurvesChart.tsx` - Monthly cumulative CDR/CPR curves from `cumulative-curves.json`
- `CreditMetricsCard.tsx` - Metrics from `credit-metrics.json`
- `RollRateMatrix.tsx` - Heatmap from `roll-rates.json`
- `InsightsPanel.tsx` - Alert cards from `insights.json`

---

## Part 2: Cash Flow Projection (Browser Calculation)

Cash flow projection runs entirely in TypeScript. No backend needed.

### IRR Solver

**File:** `src/lib/calculations/irr.ts`

```typescript
/**
 * Calculate IRR using bisection method.
 * IRR is the rate r where: -purchasePrice + Σ(CF_t / (1+r)^t) = 0
 */
export function calculateIRR(
  purchasePrice: number,
  cashFlows: number[],
  tolerance: number = 0.0001,
  maxIterations: number = 100
): number {
  const npv = (rate: number): number => {
    return -purchasePrice + cashFlows.reduce((sum, cf, t) => {
      return sum + cf / Math.pow(1 + rate, t + 1);
    }, 0);
  };

  // Bisection method
  let low = -0.99;
  let high = 2.0;

  for (let i = 0; i < maxIterations; i++) {
    const mid = (low + high) / 2;
    const npvMid = npv(mid);

    if (Math.abs(npvMid) < tolerance) {
      return mid * 12; // Annualize monthly rate
    }

    if (npv(low) * npvMid < 0) {
      high = mid;
    } else {
      low = mid;
    }
  }

  return ((low + high) / 2) * 12;
}

/**
 * Solve for price that achieves target IRR.
 * Price = NPV of cash flows at target rate.
 */
export function solvePrice(
  targetIRR: number,
  cashFlows: number[]
): number {
  const monthlyRate = targetIRR / 12;
  return cashFlows.reduce((sum, cf, t) => {
    return sum + cf / Math.pow(1 + monthlyRate, t + 1);
  }, 0);
}
```

### Cash Flow Projection

**File:** `src/lib/calculations/cashflow.ts`

```typescript
export interface CashFlowInput {
  upb: number;           // Unpaid principal balance
  wac: number;           // Weighted avg coupon (annual decimal)
  wam: number;           // Weighted avg maturity (months)
  cdr: number;           // Annual CDR assumption
  cpr: number;           // Annual CPR assumption
  lossSeverity: number;  // Loss severity (0-1)
  recoveryLag: number;   // Months until recovery
}

export interface MonthlyCashFlow {
  month: number;
  beginningBalance: number;
  scheduledPrincipal: number;
  scheduledInterest: number;
  prepayment: number;
  defaultPrincipal: number;
  recovery: number;
  endingBalance: number;
  netCashFlow: number;
}

export function projectCashFlows(input: CashFlowInput): MonthlyCashFlow[] {
  const { upb, wac, wam, cdr, cpr, lossSeverity, recoveryLag } = input;

  // Convert annual rates to monthly
  const smm = 1 - Math.pow(1 - cpr, 1/12);  // Single Monthly Mortality
  const mdr = 1 - Math.pow(1 - cdr, 1/12);  // Monthly Default Rate
  const monthlyRate = wac / 12;

  const cashFlows: MonthlyCashFlow[] = [];
  let balance = upb;
  const defaultQueue: number[] = new Array(recoveryLag).fill(0);

  for (let month = 1; month <= Math.ceil(wam) && balance > 0.01; month++) {
    const remainingMonths = Math.max(wam - month + 1, 1);

    // Scheduled payment (level pay amortization)
    const scheduledPayment = balance * (
      monthlyRate / (1 - Math.pow(1 + monthlyRate, -remainingMonths))
    );

    const scheduledInterest = balance * monthlyRate;
    const scheduledPrincipal = Math.min(scheduledPayment - scheduledInterest, balance);

    // Prepayment
    const prepayment = (balance - scheduledPrincipal) * smm;

    // Default
    const defaultPrincipal = (balance - scheduledPrincipal - prepayment) * mdr;

    // Recovery (from defaults N months ago)
    defaultQueue.push(defaultPrincipal);
    const recoveredDefault = defaultQueue.shift() || 0;
    const recovery = recoveredDefault * (1 - lossSeverity);

    // Ending balance
    const endingBalance = Math.max(
      balance - scheduledPrincipal - prepayment - defaultPrincipal,
      0
    );

    // Net cash flow to investor
    const netCashFlow = scheduledPrincipal + scheduledInterest + prepayment + recovery;

    cashFlows.push({
      month,
      beginningBalance: balance,
      scheduledPrincipal,
      scheduledInterest,
      prepayment,
      defaultPrincipal,
      recovery,
      endingBalance,
      netCashFlow,
    });

    balance = endingBalance;
  }

  return cashFlows;
}
```

### Usage in Component

```typescript
// CashFlowProjection.tsx
import { projectCashFlows } from '@/lib/calculations/cashflow';
import { calculateIRR, solvePrice } from '@/lib/calculations/irr';
import { data } from '@/lib/data/loader';

function CashFlowProjection() {
  const [vintage, setVintage] = useState('2018Q1');
  const [price, setPrice] = useState(0.95);
  const [cdr, setCdr] = useState(data.baseAssumptions.pool_cdr);
  const [cpr, setCpr] = useState(data.baseAssumptions.pool_cpr);
  const [severity, setSeverity] = useState(data.baseAssumptions.loss_severity);

  const vintageData = data.baseAssumptions.by_vintage.find(v => v.vintage === vintage);

  const cashFlows = useMemo(() => {
    return projectCashFlows({
      upb: vintageData?.upb || 100_000_000,
      wac: vintageData?.wac || data.baseAssumptions.wac,
      wam: vintageData?.wam || data.baseAssumptions.wam,
      cdr,
      cpr,
      lossSeverity: severity,
      recoveryLag: 6,
    });
  }, [vintage, cdr, cpr, severity]);

  const purchasePrice = price * (vintageData?.upb || 100_000_000);
  const irr = calculateIRR(purchasePrice, cashFlows.map(cf => cf.netCashFlow));

  // ... render charts and inputs
}
```

---

## Part 3: Scenario Analysis (Browser Calculation)

Scenarios are defined in the browser and run the cash flow model multiple times.

### Scenario Types

**File:** `src/lib/types/index.ts`

```typescript
export interface Scenario {
  id: string;
  name: string;
  description: string;
  type: 'template' | 'custom';
  cdr: number;
  cpr: number;
  lossSeverity: number;
  color: string;
}

export const SCENARIO_TEMPLATES: Scenario[] = [
  {
    id: 'base',
    name: 'Base Case',
    description: 'Historical averages from portfolio data',
    type: 'template',
    cdr: 0.08,
    cpr: 0.12,
    lossSeverity: 0.70,
    color: '#6366f1',
  },
  {
    id: 'moderate_stress',
    name: 'Moderate Stress',
    description: '1.5x defaults, 0.75x prepays',
    type: 'template',
    cdr: 0.12,
    cpr: 0.09,
    lossSeverity: 0.75,
    color: '#f59e0b',
  },
  {
    id: 'severe_stress',
    name: 'Severe Stress',
    description: '2x defaults, 0.5x prepays',
    type: 'template',
    cdr: 0.16,
    cpr: 0.06,
    lossSeverity: 0.80,
    color: '#ef4444',
  },
  {
    id: 'upside',
    name: 'Upside',
    description: '0.5x defaults, 1.5x prepays',
    type: 'template',
    cdr: 0.04,
    cpr: 0.18,
    lossSeverity: 0.65,
    color: '#10b981',
  },
];
```

### Scenario Comparison

```typescript
// ScenarioComparison.tsx
function ScenarioComparison() {
  const [scenarios, setScenarios] = useState<Scenario[]>(SCENARIO_TEMPLATES);
  const [selectedIds, setSelectedIds] = useState(['base', 'moderate_stress', 'upside']);
  const [price, setPrice] = useState(0.95);

  const results = useMemo(() => {
    return scenarios
      .filter(s => selectedIds.includes(s.id))
      .map(scenario => {
        const cashFlows = projectCashFlows({
          upb: data.summary.total_upb,
          wac: data.creditMetrics.wac,
          wam: data.creditMetrics.wam,
          cdr: scenario.cdr,
          cpr: scenario.cpr,
          lossSeverity: scenario.lossSeverity,
          recoveryLag: 6,
        });

        const purchasePrice = price * data.summary.total_upb;
        const irr = calculateIRR(purchasePrice, cashFlows.map(cf => cf.netCashFlow));

        return {
          scenario,
          irr,
          totalCashFlows: cashFlows.reduce((sum, cf) => sum + cf.netCashFlow, 0),
          cashFlows,
        };
      });
  }, [scenarios, selectedIds, price]);

  // ... render comparison table and charts
}
```

---

## Testing

### Unit Tests

```bash
npm test                    # Run all tests
npm test -- --watch         # Watch mode
npm test -- --coverage      # Coverage report
```

**File:** `tests/calculations/irr.test.ts`

```typescript
import { describe, it, expect } from 'vitest';
import { calculateIRR, solvePrice } from '@/lib/calculations/irr';

describe('IRR calculation', () => {
  it('calculates correct IRR for known cash flows', () => {
    // $100 investment returning $110 in 12 months = 10% annual IRR
    const purchasePrice = 100;
    const cashFlows = new Array(12).fill(0);
    cashFlows[11] = 110;

    const irr = calculateIRR(purchasePrice, cashFlows);
    expect(irr).toBeCloseTo(0.10, 2);
  });

  it('solves price for target IRR', () => {
    const cashFlows = [10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 110];
    const price = solvePrice(0.10, cashFlows);

    // Verify by calculating IRR at solved price
    const irr = calculateIRR(price, cashFlows);
    expect(irr).toBeCloseTo(0.10, 2);
  });
});
```

### Component Tests

```typescript
import { render, screen } from '@testing-library/react';
import { PortfolioSummary } from '@/components/analytics/PortfolioSummary';

describe('PortfolioSummary', () => {
  it('displays total UPB', () => {
    render(<PortfolioSummary />);
    expect(screen.getByText(/Total UPB/i)).toBeInTheDocument();
  });
});
```

---

## Implementation Phases

### Phase 1: Project Setup (Day 1)
- [ ] Initialize Vite + React + TypeScript project
- [ ] Configure Tailwind CSS
- [ ] Set up GitHub Actions for Cloudflare Pages
- [ ] Create project structure

### Phase 2: ETL & Data (Days 2-3)
- [ ] Write ETL script
- [ ] Run ETL against Lending Club data
- [ ] Commit JSON outputs to repo
- [ ] Verify data loading in browser

### Phase 3: Part 1 - Analytics UI (Days 4-6)
- [ ] Portfolio summary dashboard
- [ ] Stratification tables
- [ ] Vintage performance charts
- [ ] Roll rate matrix
- [ ] Insights panel

### Phase 4: Part 2 - Cash Flow (Days 7-8)
- [ ] Cash flow calculation engine
- [ ] IRR solver
- [ ] Price solver
- [ ] Input controls with sliders
- [ ] Cash flow chart and table

### Phase 5: Part 3 - Scenarios (Days 9-10)
- [ ] Scenario templates
- [ ] Custom scenario editor
- [ ] Comparison table and charts
- [ ] Sensitivity heatmap

### Phase 6: Polish & Documentation (Days 11-12)
- [ ] Responsive design
- [ ] Error handling
- [ ] Unit test coverage
- [ ] Writeup document
- [ ] Presentation preparation

---

## Verification Checklist

### Part 1
- [ ] All stratifications sum to 100% of pool
- [ ] Credit metrics match manual spot-checks
- [ ] Vintage curves render correctly
- [ ] Insights are actionable

### Part 2
- [ ] IRR matches Excel/calculator verification
- [ ] Price solver inverts correctly
- [ ] Cash flows sum to expected totals
- [ ] Inputs stay synchronized (slider ↔ text)

### Part 3
- [ ] Scenario comparison shows correct deltas
- [ ] Custom scenarios persist in localStorage
- [ ] Charts update on scenario selection
