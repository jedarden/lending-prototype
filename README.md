# Lending Club Portfolio Analysis Tool

A web-based investment analysis platform for evaluating loan portfolio performance, cash flow projections, and scenario modeling. Built as a technical assessment for portfolio analytics in consumer lending.

![Version](https://img.shields.io/badge/version-0.1.76-blue)
![License](https://img.shields.io/badge/license-MIT-green)

## 🎯 Overview

This tool enables investors to analyze a $1.4B portfolio of Lending Club consumer loans (2007-2018) through interactive visualizations, cash flow modeling, and scenario analysis. It processes 2.2M loan records to provide actionable insights for portfolio acquisition decisions.

**Live Demo:** Deployed via Cloudflare Pages on every push to `main`

## ✨ Features

### 1. **Portfolio Analytics**
- **Interactive Visualizations**: Stratification by loan grade, term, purpose, geography, and vintage
- **Credit Metrics**: WAC (13.09%), WAM (42.9mo), WALA (48mo), FICO (699), DTI (18.9)
- **Performance Tracking**: Cumulative Default Rate (19.96%), Prepayment Rate (40.02%), Loss Severity (89%)
- **Geographic Heatmap**: State-level concentration analysis (built with react-simple-maps)
- **Vintage Analysis**: Historical performance trends from 2007-2018

### 2. **Cash Flow Projection & IRR Calculator**
- **Interactive Modeling**: Adjust purchase price, CDR, CPR, and loss severity assumptions
- **Real-time IRR Calculation**: Uses bisection method for accurate discount rate computation
- **Price Solver**: Find the purchase price needed to achieve a target IRR
- **Monthly Cash Flow**: Detailed breakdown of principal, interest, prepayments, defaults, and recoveries
- **Recovery Lag Modeling**: 3-month default recovery timing

### 3. **Scenario Analysis**
- **Three Scenario Framework**:
  - **Base Case**: 10% CDR, 12% CPR, 40% loss severity (historical average)
  - **Stress Case**: 18% CDR, 8% CPR, 50% loss severity (GFC-equivalent)
  - **Upside Case**: 6% CDR, 18% CPR, 35% loss severity (strong economy)
- **Side-by-side Comparison**: IRR, total returns, and cash flow projections
- **Historical Precedent**: Scenarios calibrated to 2008-2009 financial crisis outcomes

## 🚀 Technology Stack

### Frontend
- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite (instant hot module replacement, <1s rebuild)
- **Styling**: Tailwind CSS 4.0
- **Routing**: React Router v7
- **Charts**: Recharts (composable chart library)
- **Maps**: react-simple-maps + d3-geo
- **Testing**: Vitest + React Testing Library

### Data Processing (ETL)
- **Language**: Python 3.12
- **Data Source**: [Lending Club Dataset](https://www.kaggle.com/datasets/wordsforthewise/lending-club) (2.2M loans, 2007-2018)
- **Output**: Pre-computed JSON files embedded in the frontend

### Deployment
- **Platform**: Cloudflare Pages
- **CI/CD**: GitHub Actions (auto-deploy on push to `main`)
- **Build Time**: ~30 seconds from commit to live site

## 📦 Project Structure

```
lending-prototype/
├── frontend/               # React + Vite static site
│   ├── src/
│   │   ├── components/    # Reusable UI components
│   │   ├── pages/         # Route pages (Portfolio, CashFlow, Scenarios)
│   │   ├── data/          # Pre-computed JSON datasets
│   │   ├── lib/           # Core business logic (IRR, cash flow, metrics)
│   │   └── utils/         # Helpers (formatting, calculations)
│   ├── public/            # Static assets
│   ├── tests/             # Vitest unit tests
│   └── package.json       # Dependencies and scripts
│
├── etl/                   # Python data processing
│   ├── etl.py             # Main ETL pipeline (CSV → JSON)
│   ├── tests/             # Pytest unit tests
│   └── requirements.txt   # Python dependencies
│
├── data/                  # Raw CSV files (gitignored, download from Kaggle)
├── docs/                  # Project documentation
│   ├── writeup.md         # Methodology & insights (2-3 pages)
│   ├── implementation.md  # Technical implementation details
│   └── coding_project.md  # Original assessment requirements
│
├── .github/workflows/     # CI/CD automation
│   └── deploy-pages.yml   # Auto-deploy to Cloudflare Pages
│
└── README.md              # This file
```

## 🛠️ Local Development Setup

### Prerequisites
- **Node.js** 20+ and npm
- **Python** 3.12+ (for ETL only)
- **Git**

### Quick Start

1. **Clone the repository**
   ```bash
   git clone https://github.com/[your-username]/lending-prototype.git
   cd lending-prototype
   ```

2. **Install frontend dependencies**
   ```bash
   cd frontend
   npm install
   ```

3. **Start development server**
   ```bash
   npm run dev
   ```
   Opens at `http://localhost:5173` with hot reload enabled.

4. **Run tests**
   ```bash
   # Unit tests (Vitest)
   npm test              # Run unit tests in watch mode
   npm run test:ui       # Open Vitest UI
   npm run test:run      # Run once (CI mode)

   # E2E tests (Playwright)
   npm run test:e2e      # Run E2E tests (headless)
   npm run test:e2e:ui   # Open Playwright UI mode
   npm run test:e2e:headed   # Run with visible browser
   npm run test:e2e:debug    # Run in debug mode
   ```

5. **Build for production**
   ```bash
   npm run build         # Output to frontend/dist/
   npm run preview       # Preview production build locally
   ```

### ETL Pipeline (Optional)

The frontend includes pre-computed data, so you don't need to run the ETL unless you want to reprocess the raw dataset.

1. **Download Lending Club data** from [Kaggle](https://www.kaggle.com/datasets/wordsforthewise/lending-club)
2. **Extract CSV files** to `data/` directory
3. **Set up Python environment**
   ```bash
   cd etl
   python -m venv .venv
   source .venv/bin/activate  # On Windows: .venv\Scripts\activate
   pip install -r requirements.txt
   ```

4. **Run ETL**
   ```bash
   python etl.py
   ```
   Outputs JSON files to `frontend/src/data/`

## 🚢 Deployment

### Automatic Deployment (GitHub Actions)

Every push to `main` triggers an automatic deployment:

1. **Install**: Dependencies and Playwright browsers
2. **Unit Tests**: Runs Vitest suite (fails if tests fail)
3. **Build**: TypeScript compilation + Vite bundling
4. **E2E Tests**: Runs Playwright E2E tests (fails if tests fail)
5. **Version Bump**: Auto-increments patch version
6. **Deploy**: Uploads `frontend/dist/` to Cloudflare Pages
7. **Total Time**: ~60-90 seconds

### Manual Deployment

```bash
cd frontend
npm run build
npx wrangler pages deploy dist --project-name=lending-prototype
```

Requires `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` environment variables.

### GitHub Secrets Configuration

Add these secrets to your GitHub repository settings:
- `CLOUDFLARE_API_TOKEN` - API token with Pages edit permissions
- `CLOUDFLARE_ACCOUNT_ID` - Your Cloudflare account ID

## 📊 Key Insights & Findings

For detailed analysis, see [`docs/writeup.md`](docs/writeup.md). Highlights:

1. **Purpose Concentration Risk**: 60% of UPB in debt consolidation loans creates systemic exposure to macroeconomic stress

2. **Vintage Quality Improvement**: Recent vintages (2017-2018) show 2-10% lifetime CDR vs. 10-18% for 2007-2012 cohorts

3. **High Loss Severity**: 89% loss severity (vs. 40% industry standard) amplifies default risk impact

4. **Prepayment Optionality**: 15.3% annualized CPR indicates strong refinancing activity, creating adverse selection risk

**Recommended Stress Test**: 18% CDR scenario (1.4x GFC severity) to account for debt consolidation concentration and untested recent vintage performance.

## 📚 Documentation

- **[writeup.md](docs/writeup.md)** - Methodology, data quality issues, metric definitions, and investment recommendations
- **[implementation.md](docs/implementation.md)** - Technical architecture, component design, and deployment workflow
- **[coding_project.md](docs/coding_project.md)** - Original assessment requirements

## 🧪 Testing

The project uses a comprehensive testing strategy with both unit and E2E tests:

### Unit Tests (Vitest + React Testing Library)
```bash
npm test              # Watch mode
npm run test:ui       # Interactive UI
npm run test:run      # Single run (CI)
```

**Coverage**: Core business logic (IRR calculation, cash flow projection, metric aggregation) has 90%+ test coverage.

### E2E Tests (Playwright)
```bash
npm run test:e2e          # Run all E2E tests (headless)
npm run test:e2e:ui       # Open Playwright UI mode
npm run test:e2e:headed   # Run with visible browser
npm run test:e2e:debug    # Run in debug mode
```

**E2E Test Coverage**:
- **Portfolio Analytics**: Page navigation, chart interactions, metrics display
- **Cash Flow Projection**: IRR calculator, input changes, price solver
- **Scenario Analysis**: Scenario selection, comparison, sensitivity analysis

**CI/CD Integration**: Both unit and E2E tests run automatically on every push to `main` before deployment.

## 🔧 Development Workflow

1. **Make changes** - Edit files, see instant updates via Vite HMR (<1s)
2. **Commit** - Use conventional commits: `feat(cash-flow): add recovery lag parameter`
3. **Push to main** - Auto-deploys to Cloudflare Pages in ~30s
4. **Verify** - Check GitHub Actions workflow status

**Note**: The project auto-bumps version on every push. No manual version management needed.

## 📝 Technical Highlights

### Cash Flow Model
- **Amortization**: Level-pay schedule with UPB tracking
- **Prepayments**: CPR → SMM conversion using `1 - (1 - CPR)^(1/12)`
- **Defaults**: CDR → MDR with configurable loss severity
- **Recovery Lag**: Models 3-month delay for collection proceeds
- **IRR**: Bisection method for accurate NPV = 0 solving

### Performance Optimizations
- **Pre-computed Data**: ETL processes 2.2M records offline, frontend loads ~500KB JSON
- **React Memoization**: Strategic use of `useMemo` for expensive calculations
- **Lazy Loading**: Route-based code splitting via React Router
- **Vite Build**: Tree-shaking and minification reduce bundle to ~200KB gzipped

## 🤝 Contributing

This is an assessment project, but feedback is welcome:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'feat: add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

MIT License - See LICENSE file for details

## 🙏 Acknowledgments

- **Data Source**: Lending Club historical loan data via [Kaggle](https://www.kaggle.com/datasets/wordsforthewise/lending-club)
- **Assessment**: Portfolio analytics technical evaluation
- **Tools**: Built with Claude Code, leveraging AI-assisted development

---

**Questions?** See [`docs/writeup.md`](docs/writeup.md) for detailed methodology or [`docs/implementation.md`](docs/implementation.md) for technical deep dive.
