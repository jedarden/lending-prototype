import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'
import { analytics } from './lib/analytics'
import { initPerformanceMonitoring } from './lib/performance'

// Initialize analytics
analytics.init({
  apiKey: import.meta.env.VITE_POSTHOG_API_KEY || '',
  apiHost: import.meta.env.VITE_POSTHOG_HOST,
  enabled: import.meta.env.VITE_POSTHOG_ENABLED !== 'false',
});

// Initialize performance monitoring
initPerformanceMonitoring();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
