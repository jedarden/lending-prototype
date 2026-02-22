import { InfoTooltip } from './components'

function App() {
  return (
    <div className="container">
      <div className="content">
        <div className="icon">🏗️</div>
        <h1>
          Under Construction
          <InfoTooltip content="This application is currently being built" position="top" />
        </h1>
        <h2>
          Lending Portfolio Analysis Tool
          <InfoTooltip content="A comprehensive tool for analyzing loan portfolios" position="bottom" />
        </h2>
        <p>
          A comprehensive loan portfolio investment analysis platform with
          analytics, cash flow projections, and scenario modeling.
        </p>
        <div className="features">
          <div className="feature">
            <span className="feature-icon">📊</span>
            <span>
              Portfolio Analytics
              <InfoTooltip
                content="Analyze your loan portfolio performance with detailed metrics and visualizations"
                position="right"
              />
            </span>
          </div>
          <div className="feature">
            <span className="feature-icon">💰</span>
            <span>
              Cash Flow Projections
              <InfoTooltip
                content="Project future cash flows based on historical payment patterns"
                position="left"
              />
            </span>
          </div>
          <div className="feature">
            <span className="feature-icon">📈</span>
            <span>Scenario Analysis</span>
          </div>
        </div>
        <p className="coming-soon">Coming Soon</p>
      </div>
    </div>
  )
}

export default App
