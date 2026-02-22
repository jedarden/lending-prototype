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
- **Visualization:** Recharts + react-simple-maps (geographic)
- **Deployment:** Cloudflare Pages via GitHub Actions
- **ETL:** Python (one-time data processing)

**Additional Dependencies:**
```json
{
  "dependencies": {
    "react-simple-maps": "^3.0.0",
    "d3-scale": "^4.0.2",
    "d3-scale-chromatic": "^3.0.0",
    "recharts": "^2.10.0",
    "react-router-dom": "^6.20.0"
  },
  "devDependencies": {
    "vitest": "^1.0.0",
    "@testing-library/react": "^14.1.0",
    "agentation": "^1.0.0"
  }
}
```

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

### Version Display

The application displays the current version in the UI footer so users can identify which version they're reporting bugs against.

**Implementation:**

1. **Inject version at build time** via Vite's `define` option:

```typescript
// vite.config.ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  define: {
    __APP_VERSION__: JSON.stringify(process.env.npm_package_version || 'dev'),
    __BUILD_TIME__: JSON.stringify(new Date().toISOString()),
    __COMMIT_SHA__: JSON.stringify(process.env.CF_PAGES_COMMIT_SHA || 'local'),
  },
});
```

**tsconfig.json path mapping** (required for TypeScript to understand `@/` imports):

```json
{
  "compilerOptions": {
    "baseUrl": ".",
    "paths": {
      "@/*": ["src/*"]
    }
  }
}
```

2. **Declare types** for TypeScript:

```typescript
// src/vite-env.d.ts
declare const __APP_VERSION__: string;
declare const __BUILD_TIME__: string;
declare const __COMMIT_SHA__: string;
```

3. **Display in footer component:**

```tsx
// src/components/layout/Footer.tsx
export function Footer() {
  return (
    <footer className="text-xs text-gray-500 p-2 text-center">
      v{__APP_VERSION__} • {__COMMIT_SHA__.slice(0, 7)} • {new Date(__BUILD_TIME__).toLocaleDateString()}
    </footer>
  );
}
```

4. **Update package.json version** on releases:

```json
{
  "version": "0.1.0"
}
```

**Cloudflare Pages Environment Variables:**
- `CF_PAGES_COMMIT_SHA` - Automatically provided by Cloudflare Pages
- `CF_PAGES_BRANCH` - Current branch name

### User Feedback with Agentation

[Agentation](https://github.com/benjitaylor/agentation) is an agent-agnostic visual feedback tool. Users click elements on the page, add notes, and copy structured output that helps AI coding agents find the exact code being referenced.

**Installation:**

```bash
cd frontend
npm install agentation -D
```

**Integration:**

```tsx
// src/App.tsx
import { Agentation } from 'agentation';

function App() {
  return (
    <>
      <Router>
        {/* ... your app routes ... */}
      </Router>
      {import.meta.env.DEV && <Agentation />}  {/* Dev only */}
      {/* Or always show for feedback: <Agentation /> */}
    </>
  );
}
```

**Features:**
- **Click to annotate** – Click any element with automatic selector identification
- **Text selection** – Select text to annotate specific content
- **Multi-select** – Drag to select multiple elements at once
- **Area selection** – Drag to annotate any region, even empty space
- **Animation pause** – Freeze all animations to capture specific states
- **Structured output** – Copy markdown with selectors, positions, and context

**How it helps AI agents:**

Instead of vague feedback like "the blue button is misaligned," users generate output like:

```
Element: .sidebar > button.primary
Position: (245, 380)
Note: Button text is cut off on mobile viewport
```

AI agents can then `grep` for `.sidebar > button.primary` to find the exact component.

**Recommended:** Enable in production during beta/testing phases to collect actionable feedback, then disable or gate behind a feature flag for general availability.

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
│   │   │   ├── ui/                  # Shared UI components
│   │   │   │   ├── InfoTooltip.tsx
│   │   │   │   └── SliderTextInput.tsx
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

## UI Layout & Navigation

### Sidebar Navigation

The application uses a persistent sidebar for navigation between the three main modules:

```
┌──────────────────────────────────────────────────────────────────────┐
│  Lending Portfolio Analysis Tool                    v0.1.0 • abc1234 │
├────────────┬─────────────────────────────────────────────────────────┤
│            │                                                          │
│  SIDEBAR   │  MAIN CONTENT AREA                                       │
│            │                                                          │
│  ┌──────┐  │  Displays the currently selected module:                │
│  │ 📊   │  │                                                          │
│  │ Port │  │  • Portfolio Analytics (Part 1)                         │
│  │ folio│  │    - Summary KPIs                                       │
│  └──────┘  │    - Stratification tables                              │
│            │    - Vintage performance charts                         │
│  ┌──────┐  │    - Geographic heatmap / table (toggleable)           │
│  │ 💰   │  │    - Credit metrics                                     │
│  │ Cash │  │    - Insights panel                                     │
│  │ Flow │  │                                                          │
│  └──────┘  │  • Cash Flow Projection (Part 2)                        │
│            │    - Input controls (price, CDR, CPR, severity)         │
│  ┌──────┐  │    - Cash flow chart                                    │
│  │ 📈   │  │    - Cash flow table                                    │
│  │ Scen │  │    - IRR gauge                                          │
│  │ arios│  │                                                          │
│  └──────┘  │  • Scenario Analysis (Part 3)                           │
│            │    - Scenario templates & custom editor                 │
│            │    - Comparison table                                    │
│            │    - Sensitivity heatmap                                 │
│            │                                                          │
├────────────┴─────────────────────────────────────────────────────────┤
│  Footer: v0.1.0 • abc1234 • 2024-01-15                               │
└──────────────────────────────────────────────────────────────────────┘
```

### Layout Component

**File:** `src/components/layout/Layout.tsx`

```tsx
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { Footer } from './Footer';

export function Layout() {
  return (
    <div className="flex h-screen bg-gray-50">
      <Sidebar />
      <div className="flex flex-col flex-1 overflow-hidden">
        <Header />
        <main className="flex-1 overflow-y-auto p-6">
          <Outlet />
        </main>
        <Footer />
      </div>
    </div>
  );
}
```

### Routing Configuration

**File:** `src/App.tsx`

```tsx
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Layout } from './components/layout/Layout';
import { PortfolioAnalytics } from './pages/PortfolioAnalytics';
import { CashFlowProjection } from './pages/CashFlowProjection';
import { ScenarioAnalysis } from './pages/ScenarioAnalysis';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Navigate to="/analytics" replace />} />
          <Route path="analytics" element={<PortfolioAnalytics />} />
          <Route path="cashflow" element={<CashFlowProjection />} />
          <Route path="scenarios" element={<ScenarioAnalysis />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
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

### ETL Dependencies

**File:** `etl/requirements.txt`

```
pandas>=2.0.0
numpy>=1.24.0
```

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

# Paths relative to etl/ directory (where this script runs from)
RAW_PATH = Path("../data/accepted_2007_to_2018Q4.csv")
OUTPUT_DIR = Path("../frontend/src/data")

def load_and_clean():
    """Load raw CSV and apply normalizations."""
    print(f"Loading {RAW_PATH}...")
    df = pd.read_csv(RAW_PATH, low_memory=False)
    print(f"Loaded {len(df):,} rows")

    # === NORMALIZATIONS ===
    # Interest rate: handle both string ("13.99%") and numeric (13.99) formats
    if df['int_rate'].dtype == 'object':
        df['int_rate_decimal'] = (
            df['int_rate']
            .str.replace('%', '', regex=False)
            .astype(float) / 100
        )
    else:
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
    """
    Compute delinquency status distribution (approximated from current snapshot).

    LIMITATION: This dataset is a point-in-time snapshot, NOT a time series.
    It lacks monthly payment history needed for true transition matrices.
    True roll rates (e.g., P(30DPD -> 60DPD)) require month-over-month status
    tracking which is not available in the Lending Club accepted loans file.

    This function provides the current status distribution as a proxy.
    """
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
        "methodology": "snapshot_approximation",
        "limitation": "Dataset lacks monthly payment history. Shows current status distribution, not true transition probabilities. True roll rates require time-series data with month-over-month status tracking."
    }

def lifetime_to_annual_rate(lifetime_rate: float, avg_term_years: float) -> float:
    """
    Convert cumulative lifetime rate to annualized rate.

    The Lending Club data provides lifetime cumulative rates (e.g., 15% of loans
    defaulted over their entire life). The cash flow model needs annual rates
    to convert to monthly rates for projection.

    Formula: annual_rate = 1 - (1 - lifetime_rate)^(1/years)
    """
    if avg_term_years <= 0 or lifetime_rate <= 0:
        return 0.0
    if lifetime_rate >= 1:
        return 1.0
    return 1 - (1 - lifetime_rate) ** (1 / avg_term_years)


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
    pool_cdr_lifetime = df[df['is_default']]['funded_amnt'].sum() / total_upb
    pool_cpr_lifetime = df[df['is_prepaid']]['funded_amnt'].sum() / total_upb

    # Average term in years for annualization
    avg_term_years = df['term_months'].mean() / 12

    # Convert lifetime rates to annual rates for cash flow model
    pool_cdr_annual = lifetime_to_annual_rate(pool_cdr_lifetime, avg_term_years)
    pool_cpr_annual = lifetime_to_annual_rate(pool_cpr_lifetime, avg_term_years)

    # Loss severity (approximated from recoveries)
    defaults = df[df['is_default']]
    if len(defaults) > 0 and defaults['recoveries'].notna().any():
        loss_severity = 1 - (defaults['recoveries'].sum() / defaults['funded_amnt'].sum())
        loss_severity = max(0.40, min(0.95, loss_severity))  # Clamp to reasonable range
    else:
        loss_severity = 0.70  # Industry default for unsecured consumer loans

    return {
        # Lifetime cumulative rates (for display/reference)
        "pool_cdr_lifetime": float(pool_cdr_lifetime),
        "pool_cpr_lifetime": float(pool_cpr_lifetime),
        # Annualized rates (for cash flow model)
        "pool_cdr_annual": float(pool_cdr_annual),
        "pool_cpr_annual": float(pool_cpr_annual),
        # Legacy fields (use annual rates)
        "pool_cdr": float(pool_cdr_annual),
        "pool_cpr": float(pool_cpr_annual),
        "loss_severity": float(loss_severity),
        "wac": float((df['int_rate_decimal'] * df['funded_amnt']).sum() / total_upb),
        "wam": float(df['term_months'].mean()),
        "avg_term_years": float(avg_term_years),
        "by_vintage": [
            {
                "vintage": row['vintage'],
                "upb": float(row['funded_amnt']),
                "cdr_lifetime": float(row['is_default']),
                "cpr_lifetime": float(row['is_prepaid']),
                "cdr_annual": float(lifetime_to_annual_rate(row['is_default'], row['term_months']/12)),
                "cpr_annual": float(lifetime_to_annual_rate(row['is_prepaid'], row['term_months']/12)),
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

### Interface Mockup

```
┌─────────────────────────────────────────────────────────────────────────────────────┐
│  PORTFOLIO ANALYTICS                                                                 │
├─────────────────────────────────────────────────────────────────────────────────────┤
│                                                                                      │
│  ┌─────────────────┐ ┌─────────────────┐ ┌─────────────────┐ ┌─────────────────┐    │
│  │  TOTAL UPB  ⓘ  │ │  LOAN COUNT  ⓘ │ │ AVG LOAN SIZE ⓘ │ │   DATE RANGE    │    │
│  │   $24.87B       │ │   2.26M         │ │   $14,553       │ │  2007-01 to     │    │
│  │                 │ │                 │ │                 │ │  2018-12        │    │
│  └─────────────────┘ └─────────────────┘ └─────────────────┘ └─────────────────┘    │
│                                                                                      │
│  ┌───────────────────────────────────────────────────────────────────────────────┐  │
│  │  POOL STRATIFICATION  ⓘ                                 [By Grade ▼]          │  │
│  ├───────────────────────────────────────────────────────────────────────────────┤  │
│  │  Segment │ UPB        │ Distribution      │ Count   │ % Pool │ Rate ⓘ│ CDR ⓘ│  │
│  ├──────────┼────────────┼───────────────────┼─────────┼────────┼───────┼──────┤  │
│  │  B       │ $6.21B     │ ████████████████░ │ 612,301 │ 24.9%  │ 12.4% │ 8.2% │  │
│  │  C       │ $5.89B     │ ███████████████░░ │ 587,234 │ 23.7%  │ 14.1% │ 12.1%│  │
│  │  A       │ $4.12B     │ ██████████░░░░░░░ │ 423,891 │ 16.6%  │ 7.2%  │ 3.4% │  │
│  │  D       │ $4.01B     │ ██████████░░░░░░░ │ 398,123 │ 16.1%  │ 17.8% │ 18.3%│  │
│  │  E       │ $2.34B     │ █████░░░░░░░░░░░░ │ 198,456 │ 9.4%   │ 21.2% │ 24.1%│  │
│  │  F       │ $1.45B     │ ███░░░░░░░░░░░░░░ │ 112,234 │ 5.8%   │ 25.1% │ 31.2%│  │
│  │  G       │ $0.85B     │ ██░░░░░░░░░░░░░░░ │ 67,891  │ 3.4%   │ 28.3% │ 38.7%│  │
│  └───────────────────────────────────────────────────────────────────────────────┘  │
│                                                                                      │
│  ┌────────────────────────────────────────┐ ┌────────────────────────────────────┐  │
│  │  VINTAGE PERFORMANCE  ⓘ                │ │  CREDIT METRICS                    │  │
│  ├────────────────────────────────────────┤ ├────────────────────────────────────┤  │
│  │     ▲                                  │ │  ┌────────┐ ┌────────┐ ┌────────┐ │  │
│  │  60%│          █                       │ │  │ 13.24% │ │ 38.2mo │ │ 24.1mo │ │  │
│  │     │        █ █ █   CDR (red)         │ │  │ WAC ⓘ │ │ WAM ⓘ │ │ WALA ⓘ│ │  │
│  │  40%│      █ █ █ █ █                   │ │  └────────┘ └────────┘ └────────┘ │  │
│  │     │    █ █ █ █ █ █ █   CPR (green)   │ │  ┌────────┐ ┌────────┐ ┌────────┐ │  │
│  │  20%│  ░ ░ ░ ░ ░ ░ ░ ░ ░               │ │  │  697   │ │ 17.8%  │ │ $14.5K │ │  │
│  │     │  █ █ █ █ █ █ █ █ █               │ │  │ FICO ⓘ│ │ DTI ⓘ │ │ Avg Sz │ │  │
│  │   0%└──────────────────────────────▶   │ │  └────────┘ └────────┘ └────────┘ │  │
│  │      Q1 Q2 Q3 Q4 Q1 Q2 Q3 Q4 Q1        │ │                                    │  │
│  │      '16        '17        '18         │ │                                    │  │
│  └────────────────────────────────────────┘ └────────────────────────────────────┘  │
│                                                                                      │
│  ┌────────────────────────────────────────┐ ┌────────────────────────────────────┐  │
│  │  CUMULATIVE CURVES  ⓘ       [CDR ▼]    │ │  LOAN STATUS DISTRIBUTION  ⓘ       │  │
│  ├────────────────────────────────────────┤ ├────────────────────────────────────┤  │
│  │     ▲                     ── 2017Q1    │ │                                    │  │
│  │  25%│            ╭────── ── 2017Q2     │ │  ████████████████████░░░░░░░░░░░░ │  │
│  │     │         ╭──╯       ── 2017Q3     │ │  │ Current  │ Paid │ CO │ Late │  │  │
│  │  15%│      ╭──╯          ── 2017Q4     │ │  │  38.8%   │47.6% │11.9%│ 1.5% │  │  │
│  │     │   ╭──╯             ── 2018Q1     │ │                                    │  │
│  │   5%│╭──╯                ── 2018Q2     │ │  ⚠ Approximation from snapshot     │  │
│  │   0%└──────────────────────────────▶   │ │                                    │  │
│  │      0  6  12  18  24  30  36  42      │ │                                    │  │
│  │              Loan Age (Months)         │ │                                    │  │
│  └────────────────────────────────────────┘ └────────────────────────────────────┘  │
│                                                                                      │
│  ┌────────────────────────────────────────┐ ┌────────────────────────────────────┐  │
│  │  GEOGRAPHIC DISTRIBUTION   [Map│Table] │ │  INSIGHTS  ⓘ                       │  │
│  ├────────────────────────────────────────┤ ├────────────────────────────────────┤  │
│  │                                        │ │  ⚠️ CA represents 16.2% of pool    │  │
│  │       ┌───┐                            │ │     Single state > 15% threshold   │  │
│  │    ┌──┤WA ├──┐    ┌──┐                 │ │     → Consider diversification     │  │
│  │    │MT│  │ND│MN├──┤ME│                 │ │  ────────────────────────────────  │  │
│  │ ┌──┤  ├──┼──┤  │WI│  │                 │ │  ⚠️ Debt consolidation is 58.2%    │  │
│  │ │ID├──┤SD│  ├──┼──┤NY│                 │ │     Purpose concentration > 50%    │  │
│  │ ├──┤WY├──┤IA│IL│IN│PA│NJ               │ │     → Monitor sector risks         │  │
│  │ │NV│  │NE├──┼──┼──┼──┤                 │ │  ────────────────────────────────  │  │
│  │ ├──┤CO├──┤MO│  │OH│  │                 │ │  🚨 CDR increasing in recent Qs    │  │
│  │ │CA│  │KS├──┤KY├──┤VA│                 │ │     +1.2% per quarter trend        │  │
│  │ └──┴──┴──┤OK│TN│NC├──┘                 │ │     → Review underwriting          │  │
│  │       │TX│AR│  │SC│                    │ │                                    │  │
│  │       └──┴──┴──┴──┘                    │ │                                    │  │
│  │       Legend: ░ Low ▒ Med █ High       │ │                                    │  │
│  └────────────────────────────────────────┘ └────────────────────────────────────┘  │
│                                                                                      │
└─────────────────────────────────────────────────────────────────────────────────────┘
```

**Info Icon Tooltips (Part 1):**

| Icon Location | Tooltip Content |
|---------------|-----------------|
| Total UPB | "Unpaid Principal Balance - Total outstanding loan principal in the portfolio" |
| Loan Count | "Total number of individual loans in the portfolio" |
| Avg Loan Size | "Average loan principal = Total UPB ÷ Loan Count" |
| Pool Stratification | "Breakdown of the portfolio by different characteristics" |
| Rate | "Weighted average interest rate for loans in this segment" |
| CDR | "Cumulative Default Rate - Percentage of loans that have charged off" |
| Vintage Performance | "Performance metrics grouped by loan origination quarter" |
| WAC | "Weighted Average Coupon - UPB-weighted average interest rate" |
| WAM | "Weighted Average Maturity - Average remaining term in months" |
| WALA | "Weighted Average Loan Age - Average months since origination" |
| FICO | "UPB-weighted average FICO credit score at origination" |
| DTI | "Debt-to-Income ratio - Borrower's monthly debt payments ÷ income" |
| Cumulative Curves | "Shows how defaults/prepayments accumulate over loan age" |
| Loan Status Distribution | "Current status breakdown (approximated from snapshot data)" |
| Insights | "AI-generated observations about portfolio risks and concentrations" |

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

### Components Overview

| Component | Data Source | Visualization Type |
|-----------|-------------|-------------------|
| `PortfolioSummary.tsx` | `summary.json` | KPI cards with large numbers |
| `StratificationTable.tsx` | `stratifications/*.json` | Sortable data table with bar sparklines |
| `VintagePerformanceChart.tsx` | `vintage-curves.json` | Grouped bar chart (CDR/CPR by vintage) |
| `CumulativeCurvesChart.tsx` | `cumulative-curves.json` | Multi-line chart (cumulative rates over time) |
| `CreditMetricsCard.tsx` | `credit-metrics.json` | Metric cards with labels |
| `RollRateMatrix.tsx` | `roll-rates.json` | Horizontal stacked bar / status distribution |
| `GeographicAnalysis.tsx` | `stratifications/by-state.json` | Choropleth map + table toggle |
| `InsightsPanel.tsx` | `insights.json` | Alert cards with severity icons |

---

### Portfolio Summary (KPI Cards)

**File:** `src/components/analytics/PortfolioSummary.tsx`

```tsx
import { data } from '@/lib/data/loader';

function formatCurrency(value: number): string {
  if (value >= 1e9) return `$${(value / 1e9).toFixed(2)}B`;
  if (value >= 1e6) return `$${(value / 1e6).toFixed(1)}M`;
  return `$${value.toLocaleString()}`;
}

function formatNumber(value: number): string {
  if (value >= 1e6) return `${(value / 1e6).toFixed(2)}M`;
  if (value >= 1e3) return `${(value / 1e3).toFixed(1)}K`;
  return value.toLocaleString();
}

export function PortfolioSummary() {
  const { summary } = data;

  const kpis = [
    { label: 'Total UPB', value: formatCurrency(summary.total_upb), color: 'blue' },
    { label: 'Loan Count', value: formatNumber(summary.loan_count), color: 'green' },
    { label: 'Avg Loan Size', value: formatCurrency(summary.avg_loan_size), color: 'purple' },
    { label: 'Date Range', value: `${summary.date_range.start.slice(0, 7)} to ${summary.date_range.end.slice(0, 7)}`, color: 'gray' },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      {kpis.map((kpi) => (
        <div key={kpi.label} className="bg-white rounded-lg shadow p-4">
          <p className="text-sm text-gray-500">{kpi.label}</p>
          <p className={`text-2xl font-bold text-${kpi.color}-600`}>{kpi.value}</p>
        </div>
      ))}
    </div>
  );
}
```

---

### Stratification Table (Sortable with Sparklines)

**File:** `src/components/analytics/StratificationTable.tsx`

```tsx
import { useState, useMemo } from 'react';
import { data } from '@/lib/data/loader';
import type { Stratification } from '@/lib/types';

type StratType = 'grade' | 'term' | 'purpose' | 'state' | 'vintage';
type SortKey = keyof Stratification;

export function StratificationTable() {
  const [stratType, setStratType] = useState<StratType>('grade');
  const [sortKey, setSortKey] = useState<SortKey>('upb');
  const [sortAsc, setSortAsc] = useState(false);

  const stratData = data.stratifications[stratType] as Stratification[];
  const maxUpb = Math.max(...stratData.map(s => s.upb));

  const sorted = useMemo(() => {
    return [...stratData].sort((a, b) => {
      const aVal = a[sortKey];
      const bVal = b[sortKey];
      const cmp = typeof aVal === 'number' ? aVal - (bVal as number) : String(aVal).localeCompare(String(bVal));
      return sortAsc ? cmp : -cmp;
    });
  }, [stratData, sortKey, sortAsc]);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) setSortAsc(!sortAsc);
    else { setSortKey(key); setSortAsc(false); }
  };

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-lg font-semibold">Pool Stratification</h2>
        <select
          value={stratType}
          onChange={(e) => setStratType(e.target.value as StratType)}
          className="rounded border px-3 py-1"
        >
          <option value="grade">By Grade</option>
          <option value="term">By Term</option>
          <option value="purpose">By Purpose</option>
          <option value="state">By State</option>
          <option value="vintage">By Vintage</option>
        </select>
      </div>

      <table className="w-full text-sm">
        <thead>
          <tr className="border-b text-left">
            <th className="py-2 cursor-pointer" onClick={() => handleSort('segment')}>Segment</th>
            <th className="py-2 cursor-pointer text-right" onClick={() => handleSort('upb')}>UPB</th>
            <th className="py-2 w-32">Distribution</th>
            <th className="py-2 cursor-pointer text-right" onClick={() => handleSort('count')}>Count</th>
            <th className="py-2 cursor-pointer text-right" onClick={() => handleSort('pct_of_pool')}>% Pool</th>
            <th className="py-2 cursor-pointer text-right" onClick={() => handleSort('avg_rate')}>Avg Rate</th>
            <th className="py-2 cursor-pointer text-right" onClick={() => handleSort('cdr')}>CDR</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((row) => (
            <tr key={row.segment} className="border-b hover:bg-gray-50">
              <td className="py-2 font-medium">{row.segment}</td>
              <td className="py-2 text-right">${(row.upb / 1e9).toFixed(2)}B</td>
              <td className="py-2">
                {/* Inline bar sparkline */}
                <div className="h-3 bg-gray-100 rounded overflow-hidden">
                  <div
                    className="h-full bg-blue-500"
                    style={{ width: `${(row.upb / maxUpb) * 100}%` }}
                  />
                </div>
              </td>
              <td className="py-2 text-right">{row.count.toLocaleString()}</td>
              <td className="py-2 text-right">{(row.pct_of_pool * 100).toFixed(1)}%</td>
              <td className="py-2 text-right">{(row.avg_rate * 100).toFixed(2)}%</td>
              <td className="py-2 text-right">{(row.cdr * 100).toFixed(2)}%</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
```

---

### Vintage Performance Chart (Grouped Bar)

**File:** `src/components/analytics/VintagePerformanceChart.tsx`

```tsx
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { data } from '@/lib/data/loader';

export function VintagePerformanceChart() {
  const vintageData = Object.entries(data.performance.vintageCurves)
    .map(([vintage, metrics]) => ({
      vintage,
      cdr: metrics.cdr * 100,
      cpr: metrics.cpr * 100,
      loanCount: metrics.loan_count,
    }))
    .sort((a, b) => a.vintage.localeCompare(b.vintage))
    .slice(-20); // Last 20 vintages

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <h2 className="text-lg font-semibold mb-4">Vintage Performance (CDR vs CPR)</h2>
      <ResponsiveContainer width="100%" height={400}>
        <BarChart data={vintageData} margin={{ top: 20, right: 30, left: 20, bottom: 60 }}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis
            dataKey="vintage"
            angle={-45}
            textAnchor="end"
            interval={0}
            tick={{ fontSize: 11 }}
          />
          <YAxis
            tickFormatter={(v) => `${v}%`}
            label={{ value: 'Rate (%)', angle: -90, position: 'insideLeft' }}
          />
          <Tooltip
            formatter={(value: number, name: string) => [`${value.toFixed(2)}%`, name.toUpperCase()]}
            labelFormatter={(label) => `Vintage: ${label}`}
          />
          <Legend />
          <Bar dataKey="cdr" name="CDR (Default)" fill="#ef4444" />
          <Bar dataKey="cpr" name="CPR (Prepay)" fill="#22c55e" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
```

---

### Cumulative Curves Chart (Multi-Line)

**File:** `src/components/analytics/CumulativeCurvesChart.tsx`

```tsx
import { useState, useMemo } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { data } from '@/lib/data/loader';

const COLORS = ['#6366f1', '#22c55e', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'];

export function CumulativeCurvesChart() {
  const [metric, setMetric] = useState<'cumulative_cdr' | 'cumulative_cpr'>('cumulative_cdr');

  // Get last 6 vintages with sufficient data
  const vintages = useMemo(() => {
    return Object.entries(data.performance.cumulativeCurves)
      .filter(([_, v]) => v.max_age_months >= 12)
      .sort((a, b) => b[0].localeCompare(a[0]))
      .slice(0, 6)
      .reverse();
  }, []);

  // Transform to chart format: [{month: 1, '2017Q1': 0.01, '2017Q2': 0.02, ...}]
  const chartData = useMemo(() => {
    const maxMonth = Math.max(...vintages.map(([_, v]) => v.max_age_months));
    const months: Record<string, any>[] = [];

    for (let m = 1; m <= maxMonth; m++) {
      const point: Record<string, any> = { month: m };
      vintages.forEach(([vintage, vintageData]) => {
        const monthData = vintageData.monthly_curves.find(c => c.month === m);
        if (monthData) {
          point[vintage] = monthData[metric] * 100;
        }
      });
      months.push(point);
    }
    return months;
  }, [vintages, metric]);

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-lg font-semibold">Cumulative {metric === 'cumulative_cdr' ? 'Default' : 'Prepayment'} Curves</h2>
        <select
          value={metric}
          onChange={(e) => setMetric(e.target.value as any)}
          className="rounded border px-3 py-1"
        >
          <option value="cumulative_cdr">Default Rate (CDR)</option>
          <option value="cumulative_cpr">Prepayment Rate (CPR)</option>
        </select>
      </div>

      <ResponsiveContainer width="100%" height={400}>
        <LineChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis
            dataKey="month"
            label={{ value: 'Loan Age (Months)', position: 'insideBottom', offset: -10 }}
          />
          <YAxis
            tickFormatter={(v) => `${v.toFixed(0)}%`}
            label={{ value: 'Cumulative Rate (%)', angle: -90, position: 'insideLeft' }}
          />
          <Tooltip formatter={(value: number) => `${value.toFixed(2)}%`} />
          <Legend />
          {vintages.map(([vintage], i) => (
            <Line
              key={vintage}
              type="monotone"
              dataKey={vintage}
              stroke={COLORS[i % COLORS.length]}
              strokeWidth={2}
              dot={false}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
```

---

### Credit Metrics Card

**File:** `src/components/analytics/CreditMetricsCard.tsx`

```tsx
import { data } from '@/lib/data/loader';

export function CreditMetricsCard() {
  const { creditMetrics } = data;

  const metrics = [
    { label: 'WAC', value: `${(creditMetrics.wac * 100).toFixed(2)}%`, description: 'Weighted Avg Coupon' },
    { label: 'WAM', value: `${creditMetrics.wam.toFixed(1)} mo`, description: 'Weighted Avg Maturity' },
    { label: 'WALA', value: `${creditMetrics.wala.toFixed(1)} mo`, description: 'Weighted Avg Loan Age' },
    { label: 'Avg FICO', value: creditMetrics.avg_fico.toFixed(0), description: 'Weighted Avg FICO' },
    { label: 'Avg DTI', value: `${creditMetrics.avg_dti.toFixed(1)}%`, description: 'Weighted Avg DTI' },
    { label: 'Avg Size', value: `$${(creditMetrics.avg_loan_size / 1000).toFixed(1)}K`, description: 'Average Loan Size' },
  ];

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <h2 className="text-lg font-semibold mb-4">Credit Metrics</h2>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {metrics.map((m) => (
          <div key={m.label} className="text-center p-3 bg-gray-50 rounded">
            <p className="text-2xl font-bold text-gray-800">{m.value}</p>
            <p className="text-sm font-medium text-gray-600">{m.label}</p>
            <p className="text-xs text-gray-400">{m.description}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
```

---

### Roll Rate / Status Distribution

**File:** `src/components/analytics/RollRateMatrix.tsx`

```tsx
import { data } from '@/lib/data/loader';

const STATUS_COLORS: Record<string, string> = {
  current: '#22c55e',      // Green
  '30dpd': '#fbbf24',      // Yellow
  '60dpd': '#f97316',      // Orange
  '90dpd': '#ef4444',      // Red
  charged_off: '#7f1d1d',  // Dark red
  paid_off: '#6366f1',     // Indigo
  other: '#9ca3af',        // Gray
};

const STATUS_LABELS: Record<string, string> = {
  current: 'Current',
  '30dpd': '30 DPD',
  '60dpd': '60 DPD',
  '90dpd': '90+ DPD',
  charged_off: 'Charged Off',
  paid_off: 'Paid Off',
  other: 'Other',
};

export function RollRateMatrix() {
  const { distribution, limitation } = data.performance.rollRates;

  const sortedEntries = Object.entries(distribution)
    .sort((a, b) => b[1] - a[1]);

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <h2 className="text-lg font-semibold mb-2">Loan Status Distribution</h2>
      <p className="text-xs text-gray-500 mb-4">{limitation}</p>

      {/* Stacked horizontal bar */}
      <div className="h-8 flex rounded overflow-hidden mb-4">
        {sortedEntries.map(([status, pct]) => (
          <div
            key={status}
            style={{
              width: `${pct * 100}%`,
              backgroundColor: STATUS_COLORS[status] || '#9ca3af',
            }}
            title={`${STATUS_LABELS[status] || status}: ${(pct * 100).toFixed(1)}%`}
          />
        ))}
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-4 text-sm">
        {sortedEntries.map(([status, pct]) => (
          <div key={status} className="flex items-center gap-2">
            <div
              className="w-3 h-3 rounded"
              style={{ backgroundColor: STATUS_COLORS[status] || '#9ca3af' }}
            />
            <span>{STATUS_LABELS[status] || status}: {(pct * 100).toFixed(1)}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}
```

---

### Insights Panel (Alert Cards)

**File:** `src/components/analytics/InsightsPanel.tsx`

```tsx
import { data } from '@/lib/data/loader';

const SEVERITY_STYLES = {
  info: { bg: 'bg-blue-50', border: 'border-blue-200', icon: 'ℹ️', text: 'text-blue-800' },
  warning: { bg: 'bg-yellow-50', border: 'border-yellow-200', icon: '⚠️', text: 'text-yellow-800' },
  critical: { bg: 'bg-red-50', border: 'border-red-200', icon: '🚨', text: 'text-red-800' },
};

export function InsightsPanel() {
  const { insights } = data.insights;

  if (insights.length === 0) {
    return (
      <div className="bg-green-50 border border-green-200 rounded-lg p-4">
        <p className="text-green-800">✓ No significant issues detected in this portfolio.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold">Portfolio Insights</h2>
      {insights.map((insight, i) => {
        const style = SEVERITY_STYLES[insight.severity] || SEVERITY_STYLES.info;
        return (
          <div
            key={i}
            className={`${style.bg} border ${style.border} rounded-lg p-4`}
          >
            <div className="flex items-start gap-3">
              <span className="text-xl">{style.icon}</span>
              <div className="flex-1">
                <h3 className={`font-semibold ${style.text}`}>{insight.title}</h3>
                <p className="text-sm text-gray-600 mt-1">{insight.description}</p>
                <p className="text-sm font-medium mt-2">
                  Recommendation: {insight.recommendation}
                </p>
              </div>
              <span className="text-xs text-gray-400 uppercase">{insight.category}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
```

---

### Geographic Visualization (Map + Table Toggle)

The geographic analysis component provides both a choropleth map and a sortable table view, allowing users to toggle between visual and tabular representations.

**File:** `src/components/analytics/GeographicAnalysis.tsx`

```tsx
import { useState } from 'react';
import { ComposableMap, Geographies, Geography } from 'react-simple-maps';
import { scaleQuantile } from 'd3-scale';
import { schemeBlues } from 'd3-scale-chromatic';
import { data } from '@/lib/data/loader';

const GEO_URL = '/states-10m.json';  // Download from us-atlas package

type ViewMode = 'map' | 'table';
type Metric = 'upb' | 'count' | 'cdr' | 'avg_rate';

export function GeographicAnalysis() {
  const [view, setView] = useState<ViewMode>('map');
  const [metric, setMetric] = useState<Metric>('upb');

  const stateData = data.stratifications.state;

  // Create FIPS lookup for map
  const dataByState = new Map(
    stateData.map(s => [s.segment, s])
  );

  const colorScale = scaleQuantile<string>()
    .domain(stateData.map(s => s[metric]))
    .range(schemeBlues[9]);

  const formatMetric = (value: number, m: Metric) => {
    switch (m) {
      case 'upb': return `$${(value / 1e9).toFixed(2)}B`;
      case 'count': return value.toLocaleString();
      case 'cdr': return `${(value * 100).toFixed(2)}%`;
      case 'avg_rate': return `${(value * 100).toFixed(2)}%`;
    }
  };

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-lg font-semibold">Geographic Distribution</h2>
        <div className="flex gap-2">
          <select
            value={metric}
            onChange={(e) => setMetric(e.target.value as Metric)}
            className="rounded border px-2 py-1"
          >
            <option value="upb">UPB</option>
            <option value="count">Loan Count</option>
            <option value="cdr">Default Rate</option>
            <option value="avg_rate">Avg Interest Rate</option>
          </select>
          <div className="flex rounded border overflow-hidden">
            <button
              onClick={() => setView('map')}
              className={`px-3 py-1 ${view === 'map' ? 'bg-blue-500 text-white' : 'bg-white'}`}
            >
              Map
            </button>
            <button
              onClick={() => setView('table')}
              className={`px-3 py-1 ${view === 'table' ? 'bg-blue-500 text-white' : 'bg-white'}`}
            >
              Table
            </button>
          </div>
        </div>
      </div>

      {view === 'map' ? (
        <ComposableMap projection="geoAlbersUsa" className="w-full h-96">
          <Geographies geography={GEO_URL}>
            {({ geographies }) =>
              geographies.map((geo) => {
                const state = dataByState.get(geo.properties.name);
                return (
                  <Geography
                    key={geo.rsmKey}
                    geography={geo}
                    fill={state ? colorScale(state[metric]) : '#EEE'}
                    stroke="#FFF"
                    strokeWidth={0.5}
                  />
                );
              })
            }
          </Geographies>
        </ComposableMap>
      ) : (
        <table className="w-full">
          <thead>
            <tr className="border-b">
              <th className="text-left py-2">State</th>
              <th className="text-right py-2">UPB</th>
              <th className="text-right py-2">Count</th>
              <th className="text-right py-2">% Pool</th>
              <th className="text-right py-2">CDR</th>
            </tr>
          </thead>
          <tbody>
            {stateData
              .sort((a, b) => b.upb - a.upb)
              .map((state) => (
                <tr key={state.segment} className="border-b">
                  <td className="py-2">{state.segment}</td>
                  <td className="text-right">{formatMetric(state.upb, 'upb')}</td>
                  <td className="text-right">{state.count.toLocaleString()}</td>
                  <td className="text-right">{(state.pct_of_pool * 100).toFixed(1)}%</td>
                  <td className="text-right">{(state.cdr * 100).toFixed(2)}%</td>
                </tr>
              ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
```

**Required Setup:**
1. Download TopoJSON: `curl -o public/states-10m.json https://cdn.jsdelivr.net/npm/us-atlas@3/states-10m.json`
2. The map uses state abbreviations (e.g., "CA", "TX") which must match `addr_state` from the ETL

---

## Part 2: Cash Flow Projection (Browser Calculation)

Cash flow projection runs entirely in TypeScript. No backend needed.

### Interface Mockup

```
┌─────────────────────────────────────────────────────────────────────────────────────┐
│  CASH FLOW PROJECTION                                                                │
├─────────────────────────────────────────────────────────────────────────────────────┤
│                                                                                      │
│  ┌────────────────────────────────────┐  ┌─────────────────────────────────────────┐  │
│  │  PROJECTION ASSUMPTIONS            │  │              IRR GAUGE  ⓘ               │  │
│  ├────────────────────────────────────┤  ├─────────────────────────────────────────┤  │
│  │                                    │  │                                         │  │
│  │  Vintage: [2018Q1 ▼]          ⓘ   │  │              ╭─────────╮                │  │
│  │                                    │  │           ╭──╯    │    ╰──╮             │  │
│  │  Purchase Price  ⓘ     [95.0 ]%   │  │         ╭─╯       │       ╰─╮           │  │
│  │  ├──────────────────●────────┤     │  │        ╱    ╱─────┴─────╲    ╲          │  │
│  │  50%                      110%     │  │       ╱    ╱  ▲          ╲    ╲         │  │
│  │   (slider + text input synced)     │  │      │    ╱   │Target     ╲    │        │  │
│  │                                    │  │      ╰───╱────┼───────────╲───╯         │  │
│  │  Annual CDR  ⓘ         [5.20 ]%   │  │              │                          │  │
│  │  ├────────●──────────────────┤     │  │          12.4%                          │  │
│  │  1%                        30%     │  │        ABOVE TARGET                     │  │
│  │                                    │  │       (Target: 10.0%)                   │  │
│  │  Annual CPR  ⓘ         [18.0 ]%   │  │                                         │  │
│  │  ├────────────────●──────────┤     │  │                                         │  │
│  │  5%                        40%     │  └─────────────────────────────────────────┘  │
│  │                                    │                                               │
│  │  Loss Severity  ⓘ      [70   ]%   │  ┌─────────────────────────────────────────┐  │
│  │  ├──────────────●────────────┤     │  │  SOLVE FOR PRICE  ⓘ                     │  │
│  │  30%                       95%     │  ├─────────────────────────────────────────┤  │
│  │                                    │  │  Target IRR: [10.0     ]%               │  │
│  │  Recovery Lag  ⓘ       [6    ]mo  │  │                                         │  │
│  │  ├──────────●────────────────┤     │  │  [Calculate Price]                      │  │
│  │  0mo                       18mo    │  │                                         │  │
│  │                                    │  │  → Price for 10% IRR: 92.3%             │  │
│  └────────────────────────────────────┘  └─────────────────────────────────────────┘  │
│                                                                                      │
│  ┌───────────────────────────────────────────────────────────────────────────────┐  │
│  │  PROJECTED CASH FLOWS (Stacked Area)                                          │  │
│  ├───────────────────────────────────────────────────────────────────────────────┤  │
│  │                                                                               │  │
│  │  $3M ▲                                                                        │  │
│  │      │  ████████                                                              │  │
│  │      │ █████████████                              ░░░░ Principal              │  │
│  │  $2M │██████████████████                          ▒▒▒▒ Interest               │  │
│  │      │█████████████████████████                   ████ Prepayment             │  │
│  │      │████████████████████████████████            ▓▓▓▓ Recovery               │  │
│  │  $1M │███████████████████████████████████████████                             │  │
│  │      │█████████████████████████████████████████████████████                   │  │
│  │      │███████████████████████████████████████████████████████████████         │  │
│  │   $0 └────────────────────────────────────────────────────────────────▶       │  │
│  │       1    6    12    18    24    30    36    42    48    54    60            │  │
│  │                              Month                                            │  │
│  │                                                                               │  │
│  │  Defaults shown below axis (red area)                                         │  │
│  └───────────────────────────────────────────────────────────────────────────────┘  │
│                                                                                      │
│  ┌───────────────────────────────────────────────────────────────────────────────┐  │
│  │  CASH FLOW DETAIL                                          [Show All Months]  │  │
│  ├───────────────────────────────────────────────────────────────────────────────┤  │
│  │  Month │ Beg Balance │ Principal │ Interest │ Prepay  │Defaults │Recov │ Net │  │
│  ├────────┼─────────────┼───────────┼──────────┼─────────┼─────────┼──────┼─────┤  │
│  │    1   │  $100.00M   │  $1.23M   │  $1.10M  │ $1.48M  │ $0.41M  │  $0  │$3.81│  │
│  │    2   │   $96.88M   │  $1.21M   │  $1.07M  │ $1.43M  │ $0.39M  │  $0  │$3.71│  │
│  │    3   │   $93.85M   │  $1.19M   │  $1.03M  │ $1.39M  │ $0.38M  │  $0  │$3.61│  │
│  │    4   │   $90.89M   │  $1.17M   │  $1.00M  │ $1.35M  │ $0.37M  │  $0  │$3.52│  │
│  │    5   │   $88.00M   │  $1.15M   │  $0.97M  │ $1.31M  │ $0.36M  │  $0  │$3.42│  │
│  │    6   │   $85.18M   │  $1.13M   │  $0.94M  │ $1.27M  │ $0.35M  │$0.12M│$3.46│  │
│  │   ...  │     ...     │    ...    │   ...    │   ...   │   ...   │ ...  │ ... │  │
│  ├────────┼─────────────┼───────────┼──────────┼─────────┼─────────┼──────┼─────┤  │
│  │ TOTAL  │      -      │  $48.2M   │  $32.1M  │ $42.8M  │ $8.7M   │$2.6M │$122M│  │
│  └────────┴─────────────┴───────────┴──────────┴─────────┴─────────┴──────┴─────┘  │
│                                                                                      │
│  Showing first 12 of 60 months                                                       │
│                                                                                      │
└─────────────────────────────────────────────────────────────────────────────────────┘
```

**Info Icon Tooltips (Part 2):**

| Icon Location | Tooltip Content |
|---------------|-----------------|
| Vintage | "Select which loan origination quarter to analyze" |
| Purchase Price | "Price paid as % of UPB. 95% means paying $0.95 per $1.00 of loan balance" |
| Annual CDR | "Constant Default Rate - Annual rate at which loans default (charge off)" |
| Annual CPR | "Constant Prepayment Rate - Annual rate at which loans prepay in full" |
| Loss Severity | "% of defaulted principal lost after recovery. 70% severity = 30% recovery" |
| Recovery Lag | "Months between default and receiving recovery proceeds (typically 6-12 months)" |
| IRR Gauge | "Internal Rate of Return - Annualized return on your investment" |
| Solve for Price | "Calculate the purchase price needed to achieve your target IRR" |

### Key Concepts

#### Recovery Lag

**Recovery lag** is the number of months between when a loan **defaults** and when **recovery proceeds** are received by the investor.

```
Timeline for a defaulted loan:
───────────────────────────────────────────────────────────
Month 0    │ Loan defaults (borrower stops paying)
Month 1-3  │ Collection attempts, demand letters
Month 4-5  │ Charge-off decision, sold to debt buyer or liquidated
Month 6    │ Recovery cash received by investor
───────────────────────────────────────────────────────────
           │← Recovery Lag (typically 6 months) →│
```

**Industry standard for unsecured consumer loans:** 6-12 months

The cash flow model queues defaulted principal and releases recoveries after the lag period:
- `recoveryLag: 6` means a loan defaulting in month 3 generates recovery in month 9
- Recovery amount = `defaultPrincipal * (1 - lossSeverity)`

**Default:** 6 months (configurable in UI, range 0-18)

#### Lifetime vs Annual Rates

The ETL computes **lifetime cumulative rates** (total defaults over loan life / original balance), but the cash flow model requires **annual rates** for monthly projection.

| Rate Type | Definition | Example |
|-----------|------------|---------|
| Lifetime CDR | Total defaults / Original UPB | 15% over 5 years |
| Annual CDR | Annualized default rate | ~3.2% per year |

The ETL automatically converts lifetime to annual rates using:
```
annual_rate = 1 - (1 - lifetime_rate)^(1/years)
```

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

### Cash Flow Visualizations

#### Cash Flow Chart (Stacked Area)

**File:** `src/components/cashflow/CashFlowChart.tsx`

```tsx
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import type { MonthlyCashFlow } from '@/lib/types';

interface Props {
  cashFlows: MonthlyCashFlow[];
}

export function CashFlowChart({ cashFlows }: Props) {
  const chartData = cashFlows.map(cf => ({
    month: cf.month,
    principal: cf.scheduledPrincipal / 1e6,
    interest: cf.scheduledInterest / 1e6,
    prepayment: cf.prepayment / 1e6,
    recovery: cf.recovery / 1e6,
    default: -cf.defaultPrincipal / 1e6, // Negative for visual clarity
  }));

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <h2 className="text-lg font-semibold mb-4">Projected Cash Flows</h2>
      <ResponsiveContainer width="100%" height={350}>
        <AreaChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis
            dataKey="month"
            label={{ value: 'Month', position: 'insideBottom', offset: -5 }}
          />
          <YAxis
            tickFormatter={(v) => `$${v.toFixed(0)}M`}
            label={{ value: 'Cash Flow ($M)', angle: -90, position: 'insideLeft' }}
          />
          <Tooltip
            formatter={(value: number, name: string) => [`$${value.toFixed(2)}M`, name]}
            labelFormatter={(label) => `Month ${label}`}
          />
          <Legend />
          <Area type="monotone" dataKey="principal" stackId="1" stroke="#3b82f6" fill="#93c5fd" name="Principal" />
          <Area type="monotone" dataKey="interest" stackId="1" stroke="#22c55e" fill="#86efac" name="Interest" />
          <Area type="monotone" dataKey="prepayment" stackId="1" stroke="#8b5cf6" fill="#c4b5fd" name="Prepayment" />
          <Area type="monotone" dataKey="recovery" stackId="1" stroke="#f59e0b" fill="#fcd34d" name="Recovery" />
          <Area type="monotone" dataKey="default" stroke="#ef4444" fill="#fca5a5" name="Defaults" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
```

#### IRR Gauge

**File:** `src/components/cashflow/IRRGauge.tsx`

```tsx
interface Props {
  irr: number;
  targetIrr?: number;
}

export function IRRGauge({ irr, targetIrr = 0.10 }: Props) {
  const irrPct = irr * 100;
  const targetPct = targetIrr * 100;

  // Color based on relation to target
  const getColor = () => {
    if (irr >= targetIrr * 1.2) return 'text-emerald-600';  // 20%+ above target
    if (irr >= targetIrr) return 'text-green-600';          // At or above target
    if (irr >= targetIrr * 0.8) return 'text-yellow-600';   // Within 20% of target
    return 'text-red-600';                                   // Below 80% of target
  };

  const getStatus = () => {
    if (irr >= targetIrr) return 'Above Target';
    if (irr >= 0) return 'Below Target';
    return 'Negative Return';
  };

  // SVG arc for gauge
  const radius = 80;
  const circumference = Math.PI * radius;
  const minIrr = -0.10;
  const maxIrr = 0.30;
  const normalizedIrr = Math.min(Math.max(irr, minIrr), maxIrr);
  const progress = (normalizedIrr - minIrr) / (maxIrr - minIrr);
  const strokeDashoffset = circumference * (1 - progress);

  return (
    <div className="bg-white rounded-lg shadow p-6 text-center">
      <h2 className="text-lg font-semibold mb-4">IRR</h2>

      <div className="relative inline-block">
        <svg width="200" height="120" viewBox="0 0 200 120">
          {/* Background arc */}
          <path
            d="M 20 100 A 80 80 0 0 1 180 100"
            fill="none"
            stroke="#e5e7eb"
            strokeWidth="12"
            strokeLinecap="round"
          />
          {/* Progress arc */}
          <path
            d="M 20 100 A 80 80 0 0 1 180 100"
            fill="none"
            stroke={irr >= targetIrr ? '#22c55e' : irr >= 0 ? '#fbbf24' : '#ef4444'}
            strokeWidth="12"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
          />
          {/* Target marker */}
          <circle
            cx={100 + radius * Math.cos(Math.PI * (1 - (targetIrr - minIrr) / (maxIrr - minIrr)))}
            cy={100 - radius * Math.sin(Math.PI * (targetIrr - minIrr) / (maxIrr - minIrr))}
            r="4"
            fill="#6366f1"
          />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-end pb-2">
          <span className={`text-4xl font-bold ${getColor()}`}>
            {irrPct.toFixed(1)}%
          </span>
        </div>
      </div>

      <p className="text-sm text-gray-500 mt-2">
        {getStatus()} (Target: {targetPct.toFixed(0)}%)
      </p>
    </div>
  );
}
```

#### Info Tooltip Component

Reusable tooltip component for displaying contextual help on hover. Uses CSS-only positioning for simplicity.

**File:** `src/components/ui/InfoTooltip.tsx`

```tsx
import { useState } from 'react';

interface InfoTooltipProps {
  content: string;
  position?: 'top' | 'bottom' | 'left' | 'right';
}

export function InfoTooltip({ content, position = 'top' }: InfoTooltipProps) {
  const [isVisible, setIsVisible] = useState(false);

  const positionClasses = {
    top: 'bottom-full left-1/2 -translate-x-1/2 mb-2',
    bottom: 'top-full left-1/2 -translate-x-1/2 mt-2',
    left: 'right-full top-1/2 -translate-y-1/2 mr-2',
    right: 'left-full top-1/2 -translate-y-1/2 ml-2',
  };

  const arrowClasses = {
    top: 'top-full left-1/2 -translate-x-1/2 border-t-gray-800 border-x-transparent border-b-transparent',
    bottom: 'bottom-full left-1/2 -translate-x-1/2 border-b-gray-800 border-x-transparent border-t-transparent',
    left: 'left-full top-1/2 -translate-y-1/2 border-l-gray-800 border-y-transparent border-r-transparent',
    right: 'right-full top-1/2 -translate-y-1/2 border-r-gray-800 border-y-transparent border-l-transparent',
  };

  return (
    <span
      className="relative inline-flex items-center cursor-help"
      onMouseEnter={() => setIsVisible(true)}
      onMouseLeave={() => setIsVisible(false)}
      onFocus={() => setIsVisible(true)}
      onBlur={() => setIsVisible(false)}
      tabIndex={0}
      role="button"
      aria-label="More information"
    >
      {/* Info icon */}
      <svg
        className="w-4 h-4 text-gray-400 hover:text-gray-600 transition-colors"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <circle cx="12" cy="12" r="10" strokeWidth="2" />
        <path strokeWidth="2" d="M12 16v-4m0-4h.01" />
      </svg>

      {/* Tooltip */}
      {isVisible && (
        <div
          className={`absolute z-50 ${positionClasses[position]} pointer-events-none`}
          role="tooltip"
        >
          <div className="bg-gray-800 text-white text-xs rounded-lg py-2 px-3 max-w-xs shadow-lg">
            {content}
          </div>
          {/* Arrow */}
          <div
            className={`absolute w-0 h-0 border-4 ${arrowClasses[position]}`}
          />
        </div>
      )}
    </span>
  );
}
```

**Usage Example:**

```tsx
import { InfoTooltip } from '@/components/ui/InfoTooltip';

// In any component
<div className="flex items-center gap-1">
  <span className="font-medium">WAC</span>
  <InfoTooltip content="Weighted Average Coupon - UPB-weighted average interest rate across all loans" />
</div>

// With different positions
<InfoTooltip content="Tooltip above" position="top" />
<InfoTooltip content="Tooltip below" position="bottom" />
<InfoTooltip content="Tooltip left" position="left" />
<InfoTooltip content="Tooltip right" position="right" />
```

**Accessibility Features:**
- Keyboard accessible (focusable with tabIndex)
- ARIA role and label for screen readers
- Visible on both hover and focus

#### Projection Inputs (Slider + Text Input)

Each input provides both a slider for quick adjustment and a text field for precise entry. Values are synchronized bidirectionally.

**File:** `src/components/cashflow/ProjectionInputs.tsx`

```tsx
import { useState, useEffect } from 'react';

interface InputProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit: string;           // e.g., '%', 'mo'
  multiplier?: number;    // e.g., 100 for percentage display
  precision?: number;     // decimal places for text input
  onChange: (v: number) => void;
}

function SliderTextInput({
  label,
  value,
  min,
  max,
  step,
  unit,
  multiplier = 1,
  precision = 1,
  onChange,
}: InputProps) {
  // Local state for text input to allow intermediate invalid states
  const [textValue, setTextValue] = useState((value * multiplier).toFixed(precision));

  // Sync text when value changes externally (e.g., from slider)
  useEffect(() => {
    setTextValue((value * multiplier).toFixed(precision));
  }, [value, multiplier, precision]);

  const handleSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = parseFloat(e.target.value);
    onChange(newValue);
  };

  const handleTextChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setTextValue(e.target.value);
  };

  const handleTextBlur = () => {
    const parsed = parseFloat(textValue);
    if (!isNaN(parsed)) {
      const clamped = Math.max(min * multiplier, Math.min(max * multiplier, parsed));
      onChange(clamped / multiplier);
    } else {
      // Reset to current value if invalid
      setTextValue((value * multiplier).toFixed(precision));
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleTextBlur();
    }
  };

  return (
    <div className="mb-4">
      <div className="flex justify-between items-center mb-1">
        <label className="text-sm font-medium text-gray-700">{label}</label>
        <div className="flex items-center gap-1">
          <input
            type="text"
            value={textValue}
            onChange={handleTextChange}
            onBlur={handleTextBlur}
            onKeyDown={handleKeyDown}
            className="w-16 px-2 py-1 text-sm font-mono text-right border rounded focus:ring-2 focus:ring-blue-500"
          />
          <span className="text-sm text-gray-500">{unit}</span>
        </div>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={handleSliderChange}
        className="w-full h-2 bg-gray-200 rounded-lg cursor-pointer accent-blue-600"
      />
      <div className="flex justify-between text-xs text-gray-400">
        <span>{(min * multiplier).toFixed(precision)}{unit}</span>
        <span>{(max * multiplier).toFixed(precision)}{unit}</span>
      </div>
    </div>
  );
}

interface Props {
  price: number;
  cdr: number;
  cpr: number;
  lossSeverity: number;
  recoveryLag: number;
  onPriceChange: (v: number) => void;
  onCdrChange: (v: number) => void;
  onCprChange: (v: number) => void;
  onSeverityChange: (v: number) => void;
  onRecoveryLagChange: (v: number) => void;
}

export function ProjectionInputs(props: Props) {
  return (
    <div className="bg-white rounded-lg shadow p-6">
      <h2 className="text-lg font-semibold mb-4">Projection Assumptions</h2>

      <SliderTextInput
        label="Purchase Price"
        value={props.price}
        min={0.50}
        max={1.10}
        step={0.01}
        unit="%"
        multiplier={100}
        precision={1}
        onChange={props.onPriceChange}
      />

      <SliderTextInput
        label="Annual CDR (Default Rate)"
        value={props.cdr}
        min={0.01}
        max={0.30}
        step={0.005}
        unit="%"
        multiplier={100}
        precision={2}
        onChange={props.onCdrChange}
      />

      <SliderTextInput
        label="Annual CPR (Prepayment Rate)"
        value={props.cpr}
        min={0.05}
        max={0.40}
        step={0.01}
        unit="%"
        multiplier={100}
        precision={1}
        onChange={props.onCprChange}
      />

      <SliderTextInput
        label="Loss Severity"
        value={props.lossSeverity}
        min={0.30}
        max={0.95}
        step={0.05}
        unit="%"
        multiplier={100}
        precision={0}
        onChange={props.onSeverityChange}
      />

      <SliderTextInput
        label="Recovery Lag"
        value={props.recoveryLag}
        min={0}
        max={18}
        step={1}
        unit="mo"
        multiplier={1}
        precision={0}
        onChange={props.onRecoveryLagChange}
      />
    </div>
  );
}
```

#### Cash Flow Table

**File:** `src/components/cashflow/CashFlowTable.tsx`

```tsx
import type { MonthlyCashFlow } from '@/lib/types';

interface Props {
  cashFlows: MonthlyCashFlow[];
  showAll?: boolean;
}

const formatCurrency = (v: number) => {
  if (Math.abs(v) >= 1e6) return `$${(v / 1e6).toFixed(2)}M`;
  if (Math.abs(v) >= 1e3) return `$${(v / 1e3).toFixed(0)}K`;
  return `$${v.toFixed(0)}`;
};

export function CashFlowTable({ cashFlows, showAll = false }: Props) {
  const displayData = showAll ? cashFlows : cashFlows.slice(0, 12);

  const totals = cashFlows.reduce(
    (acc, cf) => ({
      principal: acc.principal + cf.scheduledPrincipal,
      interest: acc.interest + cf.scheduledInterest,
      prepayment: acc.prepayment + cf.prepayment,
      defaults: acc.defaults + cf.defaultPrincipal,
      recovery: acc.recovery + cf.recovery,
      netCashFlow: acc.netCashFlow + cf.netCashFlow,
    }),
    { principal: 0, interest: 0, prepayment: 0, defaults: 0, recovery: 0, netCashFlow: 0 }
  );

  return (
    <div className="bg-white rounded-lg shadow p-6 overflow-x-auto">
      <h2 className="text-lg font-semibold mb-4">Cash Flow Detail</h2>
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b text-left">
            <th className="py-2 px-2">Month</th>
            <th className="py-2 px-2 text-right">Beginning Bal</th>
            <th className="py-2 px-2 text-right">Principal</th>
            <th className="py-2 px-2 text-right">Interest</th>
            <th className="py-2 px-2 text-right">Prepay</th>
            <th className="py-2 px-2 text-right">Defaults</th>
            <th className="py-2 px-2 text-right">Recovery</th>
            <th className="py-2 px-2 text-right font-semibold">Net CF</th>
          </tr>
        </thead>
        <tbody>
          {displayData.map((cf) => (
            <tr key={cf.month} className="border-b hover:bg-gray-50">
              <td className="py-2 px-2">{cf.month}</td>
              <td className="py-2 px-2 text-right">{formatCurrency(cf.beginningBalance)}</td>
              <td className="py-2 px-2 text-right">{formatCurrency(cf.scheduledPrincipal)}</td>
              <td className="py-2 px-2 text-right">{formatCurrency(cf.scheduledInterest)}</td>
              <td className="py-2 px-2 text-right">{formatCurrency(cf.prepayment)}</td>
              <td className="py-2 px-2 text-right text-red-600">{formatCurrency(cf.defaultPrincipal)}</td>
              <td className="py-2 px-2 text-right text-green-600">{formatCurrency(cf.recovery)}</td>
              <td className="py-2 px-2 text-right font-semibold">{formatCurrency(cf.netCashFlow)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="border-t-2 font-semibold bg-gray-50">
            <td className="py-2 px-2">TOTAL</td>
            <td className="py-2 px-2"></td>
            <td className="py-2 px-2 text-right">{formatCurrency(totals.principal)}</td>
            <td className="py-2 px-2 text-right">{formatCurrency(totals.interest)}</td>
            <td className="py-2 px-2 text-right">{formatCurrency(totals.prepayment)}</td>
            <td className="py-2 px-2 text-right text-red-600">{formatCurrency(totals.defaults)}</td>
            <td className="py-2 px-2 text-right text-green-600">{formatCurrency(totals.recovery)}</td>
            <td className="py-2 px-2 text-right">{formatCurrency(totals.netCashFlow)}</td>
          </tr>
        </tfoot>
      </table>
      {!showAll && cashFlows.length > 12 && (
        <p className="text-sm text-gray-500 mt-2 text-center">
          Showing first 12 of {cashFlows.length} months
        </p>
      )}
    </div>
  );
}
```

---

## Part 3: Scenario Analysis (Browser Calculation)

Scenarios are defined in the browser and run the cash flow model multiple times.

### Interface Mockup

```
┌─────────────────────────────────────────────────────────────────────────────────────┐
│  SCENARIO ANALYSIS                                                                   │
├─────────────────────────────────────────────────────────────────────────────────────┤
│                                                                                      │
│  ┌─────────────────────────────┐ ┌───────────────────────────────────────────────┐  │
│  │  SCENARIO MANAGER  ⓘ       │ │  SCENARIO COMPARISON  ⓘ    Price: [95.0]%  │  │
│  ├─────────────────────────────┤ ├───────────────────────────────────────────────┤  │
│  │                             │ │                                               │  │
│  │  TEMPLATES  ⓘ              │ │ ┌──────────────┬───────┬───────┬──────┬──────┐│  │
│  │  ┌─────────────────────┐    │ │ │  Scenario    │CDR ⓘ│CPR ⓘ│Sev.ⓘ│ IRR  ││  │
│  │  │ [✓] ● Base Case     │    │ │ ├──────────────┼───────┼───────┼──────┼──────┤│  │
│  │  │     Historical avg  │    │ │ │ ● Base Case  │ 5.2%  │ 18.0% │ 70%  │12.4% ││  │
│  │  └─────────────────────┘    │ │ │ ● Mod Stress │ 7.8%  │ 13.5% │ 74%  │ 8.1% ││  │
│  │  ┌─────────────────────┐    │ │ │ ● Recession  │ 9.5%  │ 10.0% │ 78%  │ 5.2% ││  │
│  │  │ [✓] ● Mod. Stress   │    │ │ │ ● GFC Redux  │15.0%  │  6.0% │ 85%  │-2.1% ││  │
│  │  │     1.5x defaults   │    │ │ │ ● Recovery   │ 3.0%  │ 25.0% │ 60%  │18.2% ││  │
│  │  └─────────────────────┘    │ │ │ ● My Custom  │ 8.5%  │ 12.0% │ 75%  │ 7.8% ││  │
│  │  ┌─────────────────────┐    │ │ └──────────────┴───────┴───────┴──────┴──────┘│  │
│  │  │ [ ] ○ Severe Stress │    │ │                                               │  │
│  │  │     2x defaults     │    │ │  6 scenarios active                           │  │
│  │  └─────────────────────┘    │ │                                               │  │
│  │  ┌─────────────────────┐    │ └───────────────────────────────────────────────┘  │
│  │  │ [ ] ○ Upside        │    │                                                    │
│  │  │     0.5x defaults   │    │                                                    │
│  │  └─────────────────────┘    │                                                    │
│  │                             │                                                    │
│  │  CUSTOM SCENARIOS  ⓘ       │                                                    │
│  │  ┌─────────────────────┐    │                                                    │
│  │  │ [✓] ● Recession     │ ✏️ │                                                    │
│  │  │     CDR 9.5%        │ 🗑️ │                                                    │
│  │  └─────────────────────┘    │                                                    │
│  │  ┌─────────────────────┐    │                                                    │
│  │  │ [✓] ● GFC Redux     │ ✏️ │                                                    │
│  │  │     CDR 15%         │ 🗑️ │                                                    │
│  │  └─────────────────────┘    │                                                    │
│  │  ┌─────────────────────┐    │                                                    │
│  │  │ [✓] ● Recovery      │ ✏️ │                                                    │
│  │  │     CPR 25%         │ 🗑️ │                                                    │
│  │  └─────────────────────┘    │                                                    │
│  │  ┌─────────────────────┐    │                                                    │
│  │  │ [✓] ● My Custom     │ ✏️ │                                                    │
│  │  │     CDR 8.5%        │ 🗑️ │                                                    │
│  │  └─────────────────────┘    │                                                    │
│  │                             │                                                    │
│  │  [+ New Custom Scenario]    │                                                    │
│  │                             │                                                    │
│  │  ─────────────────────────  │                                                    │
│  │  [Import JSON] [Export All] │                                                    │
│  │                             │                                                    │
│  └─────────────────────────────┘                                                    │
│                                                                                      │
│  ┌────────────────────────────────────────┐ ┌────────────────────────────────────┐  │
│  │  IRR BY SCENARIO  ⓘ                   │ │  CUMULATIVE CASH FLOWS  ⓘ          │  │
│  ├────────────────────────────────────────┤ ├────────────────────────────────────┤  │
│  │                                        │ │                                    │  │
│  │       ████████████████ 16.8%  Upside   │ │  $130M ▲   ╭────── Upside          │  │
│  │                                        │ │        │ ╭─╯                       │  │
│  │       ████████████ 12.4%  Base Case    │ │  $120M │╭╯╭────── Base             │  │
│  │                                        │ │        │╯ │                        │  │
│  │       ████████ 8.1%  Mod. Stress       │ │  $110M ├──╯ ╭──── Mod Stress       │  │
│  │                                        │ │        │  ╭─╯                      │  │
│  │       ███ 3.2%  Severe Stress          │ │  $100M │╭─╯╭────── Severe          │  │
│  │       ┊                                │ │        ├╯ ╭╯                       │  │
│  │  ─────┼─────── 10% Target              │ │   $95M ├──╯ (Purchase Price)       │  │
│  │       0%      10%      20%             │ │        └──────────────────────▶    │  │
│  │                                        │ │        0   12   24   36   48  60   │  │
│  └────────────────────────────────────────┘ └────────────────────────────────────┘  │
│                                                                                      │
│  ┌───────────────────────────────────────────────────────────────────────────────┐  │
│  │  IRR SENSITIVITY HEATMAP  ⓘ  (CDR vs CPR)                    Target IRR: 10% │  │
│  ├───────────────────────────────────────────────────────────────────────────────┤  │
│  │                                                                               │  │
│  │  CPR ▼  │  2%   │  5%   │  8%   │  11%  │  14%  │  17%  │  20%  │  CDR →     │  │
│  │  ───────┼───────┼───────┼───────┼───────┼───────┼───────┼───────┤            │  │
│  │    5%   │ 18.2% │ 16.1% │ 14.0% │ 11.9% │  9.8% │  7.7% │  5.6% │            │  │
│  │         │ █████ │ █████ │ █████ │ ████░ │ ▒▒▒▒▒ │ ▒▒▒▒▒ │ ░░░░░ │            │  │
│  │  ───────┼───────┼───────┼───────┼───────┼───────┼───────┼───────┤            │  │
│  │   10%   │ 17.4% │ 15.3% │ 13.2% │ 11.1% │  9.0% │  6.9% │  4.8% │            │  │
│  │         │ █████ │ █████ │ █████ │ ████░ │ ▒▒▒▒▒ │ ░░░░░ │ ░░░░░ │            │  │
│  │  ───────┼───────┼───────┼───────┼───────┼───────┼───────┼───────┤            │  │
│  │   15%   │ 16.5% │ 14.4% │ 12.3% │ 10.2% │  8.1% │  6.0% │  3.9% │            │  │
│  │         │ █████ │ █████ │ ████░ │ ███░░ │ ▒▒▒▒▒ │ ░░░░░ │ ░░░░░ │            │  │
│  │  ───────┼───────┼───────┼───────┼───────┼───────┼───────┼───────┤            │  │
│  │   20%   │ 15.6% │ 13.5% │ 11.4% │  9.3% │  7.2% │  5.1% │  3.0% │            │  │
│  │         │ █████ │ █████ │ ████░ │ ▒▒▒▒▒ │ ░░░░░ │ ░░░░░ │ ░░░░░ │            │  │
│  │  ───────┼───────┼───────┼───────┼───────┼───────┼───────┼───────┤            │  │
│  │   25%   │ 14.7% │ 12.6% │ 10.5% │  8.4% │  6.3% │  4.2% │  2.1% │            │  │
│  │         │ █████ │ ████░ │ ███░░ │ ▒▒▒▒▒ │ ░░░░░ │ ░░░░░ │ ░░░░░ │            │  │
│  │                                                                               │  │
│  │  Legend:  █████ Above target (>10%)   ▒▒▒▒▒ Near target (8-10%)              │  │
│  │           ░░░░░ Below target (<8%)     ▓▓▓▓▓ Negative IRR                    │  │
│  │                                                                               │  │
│  └───────────────────────────────────────────────────────────────────────────────┘  │
│                                                                                      │
│  ┌───────────────────────────────────────────────────────────────────────────────┐  │
│  │  CUSTOM SCENARIO EDITOR  ⓘ                                                   │  │
│  ├───────────────────────────────────────────────────────────────────────────────┤  │
│  │                                                                               │  │
│  │  Name: [My Custom Scenario          ]    Color: [●] Purple                    │  │
│  │                                                                               │  │
│  │  CDR ⓘ: [8.5  ]%  ├────●─────────┤    CPR ⓘ: [12.0 ]%  ├──────●───────┤     │  │
│  │         1%                     30%          5%                      40%      │  │
│  │                                                                               │  │
│  │  Severity ⓘ: [75  ]%  ├────────●────┤   Recovery Lag ⓘ: [6   ]mo             │  │
│  │              30%                 95%                     0    18             │  │
│  │                                                                               │  │
│  │  Description:                                                                 │  │
│  │  ┌─────────────────────────────────────────────────────────────────────────┐ │  │
│  │  │ Moderate recession scenario with elevated unemployment and reduced     │ │  │
│  │  │ consumer spending. Assumes 18-month recession duration.                 │ │  │
│  │  └─────────────────────────────────────────────────────────────────────────┘ │  │
│  │                                                                               │  │
│  │  Color: [●] Red  [○] Orange  [○] Yellow  [○] Green  [○] Blue  [○] Purple     │  │
│  │                                                                               │  │
│  │                         [Cancel]  [Delete]  [Save Scenario]                   │  │
│  │                                                                               │  │
│  └───────────────────────────────────────────────────────────────────────────────┘  │
│                                                                                      │
│  ┌───────────────────────────────────────────────────────────────────────────────┐  │
│  │  IMPORT / EXPORT                                                              │  │
│  ├───────────────────────────────────────────────────────────────────────────────┤  │
│  │                                                                               │  │
│  │  [Import Scenarios from JSON...]     [Export All Scenarios to JSON]          │  │
│  │                                                                               │  │
│  │  Custom scenarios are saved to browser localStorage and persist across       │  │
│  │  sessions. Use export to backup or share scenarios with colleagues.          │  │
│  │                                                                               │  │
│  └───────────────────────────────────────────────────────────────────────────────┘  │
│                                                                                      │
└─────────────────────────────────────────────────────────────────────────────────────┘
```

**Key Features:**
- **Unlimited custom scenarios** - Users can create as many custom scenarios as needed
- **Template scenarios** - 4 built-in templates derived from portfolio data (data-driven)
- **Edit/Delete** - Custom scenarios can be modified or removed
- **Import/Export** - JSON import/export for sharing and backup
- **localStorage persistence** - Custom scenarios persist across browser sessions
- **Synchronized inputs** - Sliders and text fields update together

**Info Icon Tooltips (Part 3):**

| Icon Location | Tooltip Content |
|---------------|-----------------|
| Scenario Manager | "Select scenarios to compare. Check multiple scenarios to see them side-by-side" |
| Templates | "Pre-built scenarios derived from portfolio historical data. Cannot be modified" |
| Custom Scenarios | "Your custom scenarios. Click ✏️ to edit or 🗑️ to delete" |
| Scenario Comparison | "Side-by-side comparison of selected scenarios at the given purchase price" |
| CDR (column) | "Annual default rate assumption for each scenario" |
| CPR (column) | "Annual prepayment rate assumption for each scenario" |
| Sev. (column) | "Loss severity - % of principal lost on defaulted loans after recovery" |
| IRR by Scenario | "Horizontal bar chart comparing IRR across scenarios. Dashed line = target" |
| Cumulative Cash Flows | "Total cash received over time for each scenario" |
| IRR Sensitivity Heatmap | "Shows how IRR changes as CDR and CPR vary. Find break-even points" |
| Custom Scenario Editor | "Create or modify a scenario with your own assumptions" |
| CDR (editor) | "Annual default rate - Higher = more defaults = lower returns" |
| CPR (editor) | "Annual prepay rate - Higher = faster payoff = less interest income" |
| Severity (editor) | "Loss on defaults. 70% severity means recovering 30% of defaulted principal" |
| Recovery Lag (editor) | "Months until recovery proceeds are received after default" |

### TypeScript Type Definitions

**File:** `src/lib/types/index.ts`

Comprehensive types for all JSON data structures:

```typescript
// ============================================
// Summary JSON Types
// ============================================
export interface Summary {
  total_upb: number;
  loan_count: number;
  avg_loan_size: number;
  date_range: {
    start: string;  // ISO date
    end: string;
  };
  generated_at: string;
}

// ============================================
// Stratification JSON Types
// ============================================
export interface Stratification {
  segment: string;
  upb: number;
  count: number;
  pct_of_pool: number;
  avg_rate: number;
  avg_fico: number;
  cdr: number;
}

// ============================================
// Credit Metrics JSON Types
// ============================================
export interface CreditMetrics {
  wac: number;       // Weighted Average Coupon
  wam: number;       // Weighted Average Maturity (months)
  wala: number;      // Weighted Average Loan Age (months)
  avg_fico: number;
  avg_dti: number;
  avg_loan_size: number;
}

// ============================================
// Performance JSON Types
// ============================================
export interface VintagePerformance {
  [vintage: string]: {
    originated: number;
    cdr: number;
    cpr: number;
    loan_count: number;
  };
}

export interface CumulativeCurvePoint {
  month: number;
  cumulative_cdr: number;
  cumulative_cpr: number;
  remaining_factor: number;
}

export interface CumulativeCurves {
  [vintage: string]: {
    originated_upb: number;
    loan_count: number;
    max_age_months: number;
    monthly_curves: CumulativeCurvePoint[];
  };
}

export interface RollRates {
  distribution: Record<string, number>;
  methodology: string;
  limitation: string;
}

// ============================================
// Base Assumptions JSON Types
// ============================================
export interface VintageAssumption {
  vintage: string;
  upb: number;
  cdr_lifetime: number;
  cpr_lifetime: number;
  cdr_annual: number;
  cpr_annual: number;
  wac: number;
  wam: number;
}

export interface BaseAssumptions {
  pool_cdr_lifetime: number;
  pool_cpr_lifetime: number;
  pool_cdr_annual: number;
  pool_cpr_annual: number;
  pool_cdr: number;        // Alias for annual
  pool_cpr: number;        // Alias for annual
  loss_severity: number;
  wac: number;
  wam: number;
  avg_term_years: number;
  by_vintage: VintageAssumption[];
}

// ============================================
// Insights JSON Types
// ============================================
export interface Insight {
  severity: 'info' | 'warning' | 'critical';
  category: string;
  title: string;
  description: string;
  recommendation: string;
}

export interface Insights {
  generated_at: string;
  count: number;
  insights: Insight[];
}

// ============================================
// Scenario Types
// ============================================
export interface Scenario {
  id: string;
  name: string;
  description: string;
  type: 'template' | 'custom';
  cdr: number;           // Annual CDR
  cpr: number;           // Annual CPR
  lossSeverity: number;  // 0-1
  color: string;
}
```

### Data-Driven Scenario Templates

Scenario templates derive values from `base-assumptions.json` rather than hardcoding. This ensures scenarios reflect the actual portfolio characteristics.

**File:** `src/lib/scenarios/templates.ts`

```typescript
import { data } from '@/lib/data/loader';
import type { Scenario } from '@/lib/types';

/**
 * Generate scenario templates from portfolio data.
 * Base case uses historical averages; stress/upside apply multipliers.
 */
export function getScenarioTemplates(): Scenario[] {
  const {
    pool_cdr_annual,
    pool_cpr_annual,
    loss_severity
  } = data.baseAssumptions;

  return [
    {
      id: 'base',
      name: 'Base Case',
      description: 'Historical averages from portfolio data',
      type: 'template',
      cdr: pool_cdr_annual,
      cpr: pool_cpr_annual,
      lossSeverity: loss_severity,
      color: '#6366f1',  // Indigo
    },
    {
      id: 'moderate_stress',
      name: 'Moderate Stress',
      description: '1.5x defaults, 0.75x prepays, +5% severity',
      type: 'template',
      cdr: pool_cdr_annual * 1.5,
      cpr: pool_cpr_annual * 0.75,
      lossSeverity: Math.min(loss_severity * 1.05, 0.95),
      color: '#f59e0b',  // Amber
    },
    {
      id: 'severe_stress',
      name: 'Severe Stress',
      description: '2x defaults, 0.5x prepays, +15% severity',
      type: 'template',
      cdr: pool_cdr_annual * 2.0,
      cpr: pool_cpr_annual * 0.5,
      lossSeverity: Math.min(loss_severity * 1.15, 0.95),
      color: '#ef4444',  // Red
    },
    {
      id: 'upside',
      name: 'Upside',
      description: '0.5x defaults, 1.5x prepays, -10% severity',
      type: 'template',
      cdr: pool_cdr_annual * 0.5,
      cpr: pool_cpr_annual * 1.5,
      lossSeverity: Math.max(loss_severity * 0.90, 0.40),
      color: '#10b981',  // Emerald
    },
  ];
}

// For use in components
export const SCENARIO_TEMPLATES = getScenarioTemplates();
```

**Benefits of data-driven templates:**
1. Base case reflects actual portfolio performance, not guesses
2. Stress multipliers are applied to real values
3. Templates automatically update if ETL is re-run with new data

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

### Sensitivity Heatmap

The sensitivity heatmap shows how IRR varies across different CDR and CPR assumptions, helping identify risk thresholds and breakeven points.

**Configuration:**

| Parameter | Value | Description |
|-----------|-------|-------------|
| X-axis | CDR | Annual default rate (7 steps: 2% to 20%) |
| Y-axis | CPR | Annual prepayment rate (7 steps: 5% to 25%) |
| Cell value | IRR | Resulting annual IRR |
| Grid size | 7 × 7 | 49 scenarios computed |
| Color scale | Diverging | Red (< target) → White (target) → Green (> target) |

**File:** `src/components/scenarios/SensitivityHeatmap.tsx`

```tsx
import { useMemo } from 'react';
import { projectCashFlows } from '@/lib/calculations/cashflow';
import { calculateIRR } from '@/lib/calculations/irr';
import { data } from '@/lib/data/loader';

interface SensitivityConfig {
  cdrRange: { min: number; max: number; steps: number };
  cprRange: { min: number; max: number; steps: number };
  price: number;
  targetIRR: number;
}

const DEFAULT_CONFIG: SensitivityConfig = {
  cdrRange: { min: 0.02, max: 0.20, steps: 7 },
  cprRange: { min: 0.05, max: 0.25, steps: 7 },
  price: 0.95,
  targetIRR: 0.10,
};

function generateRange(min: number, max: number, steps: number): number[] {
  const step = (max - min) / (steps - 1);
  return Array.from({ length: steps }, (_, i) => min + i * step);
}

function getColor(irr: number, target: number): string {
  const diff = irr - target;
  if (diff < -0.05) return '#ef4444';      // Red: IRR much below target
  if (diff < -0.02) return '#f97316';      // Orange
  if (diff < 0) return '#fbbf24';          // Yellow
  if (diff < 0.02) return '#a3e635';       // Light green
  if (diff < 0.05) return '#22c55e';       // Green
  return '#10b981';                         // Emerald: IRR much above target
}

export function SensitivityHeatmap({ config = DEFAULT_CONFIG }) {
  const { cdrRange, cprRange, price, targetIRR } = config;

  const cdrValues = generateRange(cdrRange.min, cdrRange.max, cdrRange.steps);
  const cprValues = generateRange(cprRange.min, cprRange.max, cprRange.steps);

  const matrix = useMemo(() => {
    return cprValues.map(cpr =>
      cdrValues.map(cdr => {
        const cashFlows = projectCashFlows({
          upb: data.summary.total_upb,
          wac: data.creditMetrics.wac,
          wam: data.creditMetrics.wam,
          cdr,
          cpr,
          lossSeverity: data.baseAssumptions.loss_severity,
          recoveryLag: 6,
        });
        const purchasePrice = price * data.summary.total_upb;
        return calculateIRR(purchasePrice, cashFlows.map(cf => cf.netCashFlow));
      })
    );
  }, [cdrValues, cprValues, price]);

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <h2 className="text-lg font-semibold mb-4">IRR Sensitivity (CDR vs CPR)</h2>
      <div className="overflow-x-auto">
        <table className="border-collapse">
          <thead>
            <tr>
              <th className="p-2 text-sm">CPR \ CDR</th>
              {cdrValues.map(cdr => (
                <th key={cdr} className="p-2 text-sm text-center">
                  {(cdr * 100).toFixed(0)}%
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {cprValues.map((cpr, i) => (
              <tr key={cpr}>
                <td className="p-2 text-sm font-medium">{(cpr * 100).toFixed(0)}%</td>
                {matrix[i].map((irr, j) => (
                  <td
                    key={j}
                    className="p-2 text-center text-sm font-mono"
                    style={{ backgroundColor: getColor(irr, targetIRR) }}
                    title={`CDR: ${(cdrValues[j] * 100).toFixed(0)}%, CPR: ${(cpr * 100).toFixed(0)}%`}
                  >
                    {(irr * 100).toFixed(1)}%
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-4 flex items-center gap-4 text-sm text-gray-600">
        <span>Target IRR: {(targetIRR * 100).toFixed(0)}%</span>
        <span>Price: {(price * 100).toFixed(0)}%</span>
        <div className="flex gap-1">
          <span className="w-4 h-4 bg-red-500 rounded"></span>
          <span>Below target</span>
          <span className="w-4 h-4 bg-emerald-500 rounded ml-2"></span>
          <span>Above target</span>
        </div>
      </div>
    </div>
  );
}
```

**Use Cases:**
1. **Risk identification** - See which CDR/CPR combinations break your target return
2. **Pricing decisions** - Find the price at which all reasonable scenarios are profitable
3. **Stress testing** - Identify the "cliff" where small changes cause large IRR drops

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
