# Performance Monitoring and Analytics

This document describes the monitoring and analytics implementation for the Lending Prototype application.

## Overview

The application uses **PostHog** for comprehensive monitoring:
- **Analytics**: Track user interactions and page views
- **Error Tracking**: Capture and report runtime errors
- **Performance Monitoring**: Track Core Web Vitals and custom metrics
- **Session Replay**: (Optional) Record user sessions for debugging

## Why PostHog?

PostHog was chosen over alternatives (Plausible, Google Analytics, Sentry) because:
- **All-in-one solution**: Analytics, errors, and performance in one platform
- **Open-source**: Can be self-hosted for data privacy
- **Feature-rich**: Session replay, feature flags, A/B testing, cohorts
- **Generous free tier**: Suitable for small-medium projects
- **Privacy-focused**: GDPR compliant with customizable data collection

## Setup

### 1. Get PostHog API Key

1. Sign up at [PostHog](https://app.posthog.com/)
2. Create a new project
3. Copy your API key from Project Settings

### 2. Configure Environment Variables

Copy `.env.example` to `.env` and add your PostHog credentials:

```bash
cd frontend
cp .env.example .env
```

Edit `.env`:

```env
VITE_POSTHOG_API_KEY=phc_your_api_key_here
VITE_POSTHOG_HOST=https://app.posthog.com
VITE_POSTHOG_ENABLED=true
```

**Configuration options:**
- `VITE_POSTHOG_API_KEY` - Your PostHog project API key
- `VITE_POSTHOG_HOST` - PostHog host URL (default: `https://app.posthog.com`)
- `VITE_POSTHOG_ENABLED` - Set to `false` to disable analytics completely

### 3. Deploy to Production

For Cloudflare Pages:
1. Go to your Cloudflare Pages project settings
2. Add environment variables under **Settings > Environment Variables**
3. Add the same variables as in your `.env` file
4. Redeploy the application

## Features Implemented

### 1. Analytics Tracking

**Automatic tracking:**
- Page views on route changes
- Link clicks
- Form submissions (via autocapture)

**Custom event tracking:**
```typescript
import { useAnalytics } from '@/hooks/useAnalytics';

function MyComponent() {
  const { trackEvent } = useAnalytics();

  const handleClick = () => {
    trackEvent('button_clicked', {
      button_name: 'export',
      page: 'analytics',
    });
  };
}
```

**Available tracking methods:**
- `trackEvent(name, properties)` - Track custom events
- `trackClick(elementName, properties)` - Track button clicks
- `trackFormSubmit(formName, properties)` - Track form submissions
- `trackExport(exportType, properties)` - Track data exports
- `trackFilter(filterType, properties)` - Track filter usage
- `trackChartInteraction(chartName, type, properties)` - Track chart interactions

### 2. Error Tracking

**Automatic error capture:**
- All React errors caught by ErrorBoundary are reported to PostHog
- Includes error message, stack trace, and component stack
- Captures browser information and current URL

**Error context includes:**
- Error message and type
- Stack trace
- Component stack (React error boundary)
- URL where error occurred
- User agent information

**Manual error reporting:**
```typescript
import { analytics } from '@/lib/analytics';

try {
  // Your code
} catch (error) {
  analytics.captureError(error, {
    context: 'data_processing',
    user_action: 'export_csv',
  });
}
```

### 3. Performance Monitoring

**Core Web Vitals tracked:**
- **LCP** (Largest Contentful Paint) - Loading performance
- **INP** (Interaction to Next Paint) - Interactivity
- **CLS** (Cumulative Layout Shift) - Visual stability
- **FCP** (First Contentful Paint) - Initial rendering
- **TTFB** (Time to First Byte) - Server response time

**Custom performance metrics:**
```typescript
import { createPerformanceTimer } from '@/lib/performance';

function DataProcessor() {
  const processData = async () => {
    const timer = createPerformanceTimer('data_processing');

    // Your expensive operation
    await heavyCalculation();

    timer.end({ rows: 1000, format: 'csv' });
  };
}
```

**Performance ratings:**
- **Good**: Green (meets recommended thresholds)
- **Needs Improvement**: Yellow (between good and poor)
- **Poor**: Red (exceeds poor threshold)

## Privacy Considerations

### Data Collection

PostHog is configured with privacy in mind:
- **Session recording**: Disabled by default
- **Input masking**: All text inputs are masked
- **Sensitive data**: Elements with `data-sensitive` attribute are masked
- **Development mode**: Tracking is disabled in development unless explicitly enabled

### Disabling Tracking

**For development:**
Set in `.env.local`:
```env
VITE_POSTHOG_ENABLED=false
```

**For production:**
1. Set environment variable in deployment platform
2. Or remove the API key entirely

**For specific features:**
Edit `frontend/src/lib/analytics.ts`:
```typescript
posthog.init(apiKey, {
  capture_pageview: false,  // Disable pageview tracking
  autocapture: false,       // Disable click tracking
  session_recording: {
    enabled: false,         // Disable session recording
  },
});
```

## Development

### Testing Analytics Locally

Analytics are disabled in development by default. To enable:

1. Set environment variables in `.env`
2. Modify `frontend/src/lib/analytics.ts`:
```typescript
loaded: (ph) => {
  // Comment out this block to enable in dev
  // if (import.meta.env.DEV) {
  //   ph.opt_out_capturing();
  // }
}
```

### Verifying Events

1. Open PostHog dashboard
2. Go to **Events** or **Live Events**
3. Trigger actions in your app
4. Verify events appear in PostHog (may take 1-2 minutes)

### Testing Error Tracking

Create a test error:
```typescript
<button onClick={() => {
  throw new Error('Test error for monitoring');
}}>
  Trigger Test Error
</button>
```

Check PostHog **Errors** tab to verify the error was captured.

## Architecture

```
main.tsx
  ├─> analytics.init()           (Initialize PostHog)
  └─> initPerformanceMonitoring() (Start Web Vitals tracking)

App.tsx
  └─> <ErrorBoundary>
        └─> analytics.captureError() (On error)

Pages
  └─> useAnalytics()
        ├─> Automatic page view tracking
        └─> Custom event tracking

Components
  └─> trackEvent(), trackClick(), etc.
```

## File Structure

```
frontend/src/
├── lib/
│   ├── analytics.ts          # PostHog wrapper and API
│   └── performance.ts        # Web Vitals monitoring
├── hooks/
│   └── useAnalytics.ts       # React hook for tracking
├── components/
│   └── ErrorBoundary.tsx     # Error boundary with reporting
└── main.tsx                  # Analytics initialization

frontend/
├── .env.example              # Environment variable template
└── .env                      # Local environment config (gitignored)
```

## Monitored Events

### Page Views
- `/analytics` - Portfolio Analytics page
- `/cashflow` - Cash Flow Projection page
- `/scenarios` - Scenario Analysis page

### User Interactions
- `vintage_selected` - User selects a vintage in cashflow page
- `scenarios_loaded` - Scenarios loaded in scenario analysis
- `button_click` - Generic button clicks (via autocapture)
- `form_submit` - Form submissions (via autocapture)

### Performance Metrics
- `web_vitals` - Core Web Vitals (LCP, FID, INP, CLS, FCP, TTFB)
- `performance_metric` - Custom timing measurements

### Errors
- `$exception` - Runtime errors caught by ErrorBoundary

## Troubleshooting

### Events not appearing in PostHog

1. **Check API key**: Verify `VITE_POSTHOG_API_KEY` is correct
2. **Check enabled flag**: Ensure `VITE_POSTHOG_ENABLED=true`
3. **Check development mode**: Analytics are disabled in dev by default
4. **Wait 1-2 minutes**: Events may take time to appear
5. **Check browser console**: Look for PostHog errors
6. **Network tab**: Verify requests to PostHog API

### Build errors with environment variables

1. **Missing variables**: Copy `.env.example` to `.env`
2. **TypeScript errors**: Check `vite-env.d.ts` has environment variable types
3. **Production build**: Ensure variables are set in deployment platform

### High data usage

PostHog has generous limits, but if you exceed them:
1. **Disable session recording**: It's the most data-intensive feature
2. **Reduce autocapture**: Disable or filter specific events
3. **Sample events**: Configure PostHog to only capture a percentage of events
4. **Self-host**: Deploy your own PostHog instance

## Best Practices

1. **Don't track PII**: Never send personal identifiable information
2. **Use event properties**: Add context to events for better insights
3. **Test in staging**: Verify events before deploying to production
4. **Monitor quota**: Check PostHog usage regularly
5. **Document custom events**: Keep this doc updated with new events
6. **Performance budget**: Set Web Vitals thresholds and monitor

## Resources

- [PostHog Documentation](https://posthog.com/docs)
- [Web Vitals](https://web.dev/vitals/)
- [PostHog React SDK](https://posthog.com/docs/libraries/react)
- [GDPR Compliance](https://posthog.com/docs/privacy/gdpr-compliance)
