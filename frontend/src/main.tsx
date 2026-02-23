import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'
import { analytics } from './lib/analytics'
import { initPerformanceMonitoring } from './lib/performance'
import { registerSW } from 'virtual:pwa-register'

// Initialize analytics
analytics.init({
  apiKey: import.meta.env.VITE_POSTHOG_API_KEY || '',
  apiHost: import.meta.env.VITE_POSTHOG_HOST,
  enabled: import.meta.env.VITE_POSTHOG_ENABLED !== 'false',
});

// Initialize performance monitoring
initPerformanceMonitoring();

// Register service worker for PWA
const updateSW = registerSW({
  onNeedRefresh() {
    if (confirm('New content available. Reload to update?')) {
      updateSW(true);
    }
  },
  onOfflineReady() {
    console.log('App ready to work offline');
  },
});

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
