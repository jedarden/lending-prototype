import { onCLS, onFCP, onLCP, onTTFB, onINP, type Metric } from 'web-vitals';
import { analytics } from './analytics';

/**
 * Web Vitals thresholds (in milliseconds)
 * Based on Google's Core Web Vitals recommendations
 */
const THRESHOLDS = {
  // Cumulative Layout Shift (score, not ms)
  CLS: { good: 0.1, poor: 0.25 },
  // First Contentful Paint
  FCP: { good: 1800, poor: 3000 },
  // Largest Contentful Paint
  LCP: { good: 2500, poor: 4000 },
  // Time to First Byte
  TTFB: { good: 800, poor: 1800 },
  // Interaction to Next Paint
  INP: { good: 200, poor: 500 },
} as const;

/**
 * Performance budgets for custom metrics (in milliseconds)
 */
export const PERFORMANCE_BUDGETS = {
  // IRR calculation should complete quickly
  irr_calculation: { good: 50, warning: 100, critical: 200 },
  // Chart rendering should be fast
  chart_render: { good: 100, warning: 300, critical: 500 },
  // Bundle loading time
  bundle_load: { good: 1000, warning: 2000, critical: 3000 },
  // User interactions should feel instant
  user_interaction: { good: 50, warning: 100, critical: 200 },
} as const;

/**
 * Performance metrics storage for dashboard
 */
interface PerformanceMetricData {
  name: string;
  value: number;
  timestamp: number;
  metadata?: Record<string, unknown>;
}

class PerformanceStore {
  private metrics: PerformanceMetricData[] = [];
  private maxMetrics = 100; // Keep last 100 metrics per type

  add(metric: PerformanceMetricData) {
    this.metrics.push(metric);
    // Keep only recent metrics
    if (this.metrics.length > this.maxMetrics * 10) {
      this.metrics = this.metrics.slice(-this.maxMetrics * 10);
    }
  }

  getMetrics(name?: string): PerformanceMetricData[] {
    if (name) {
      return this.metrics.filter(m => m.name === name).slice(-this.maxMetrics);
    }
    return this.metrics.slice(-this.maxMetrics);
  }

  clear() {
    this.metrics = [];
  }
}

export const performanceStore = new PerformanceStore();

/**
 * Get rating for a metric value
 */
function getRating(name: string, value: number): 'good' | 'needs-improvement' | 'poor' {
  const threshold = THRESHOLDS[name as keyof typeof THRESHOLDS];
  if (!threshold) return 'good';

  if (value <= threshold.good) return 'good';
  if (value <= threshold.poor) return 'needs-improvement';
  return 'poor';
}

/**
 * Get rating for custom metrics based on performance budgets
 */
function getCustomRating(metricName: string, durationMs: number): 'good' | 'warning' | 'critical' {
  const budget = PERFORMANCE_BUDGETS[metricName as keyof typeof PERFORMANCE_BUDGETS];
  if (!budget) return 'good';

  if (durationMs <= budget.good) return 'good';
  if (durationMs <= budget.warning) return 'warning';
  return 'critical';
}

/**
 * Check if metric exceeds performance budget and alert if needed
 */
function checkPerformanceBudget(metricName: string, durationMs: number): void {
  const rating = getCustomRating(metricName, durationMs);

  if (rating === 'critical') {
    console.warn(`⚠️ Performance budget exceeded for ${metricName}: ${durationMs.toFixed(2)}ms`);

    // Track budget violation
    analytics.track('performance_budget_exceeded', {
      metric_name: metricName,
      duration_ms: durationMs,
      budget: PERFORMANCE_BUDGETS[metricName as keyof typeof PERFORMANCE_BUDGETS],
      severity: rating,
    });
  } else if (rating === 'warning' && import.meta.env.DEV) {
    console.warn(`⚡ Performance warning for ${metricName}: ${durationMs.toFixed(2)}ms`);
  }
}

/**
 * Send metric to analytics
 */
function sendToAnalytics(metric: Metric) {
  const { name, value, rating, navigationType } = metric;

  // Store metric for dashboard
  performanceStore.add({
    name,
    value,
    timestamp: Date.now(),
    metadata: { rating, navigationType },
  });

  // Track the metric
  analytics.track('web_vitals', {
    metric_name: name,
    metric_value: value,
    metric_rating: rating,
    metric_delta: metric.delta,
    navigation_type: navigationType,
    // Add custom rating based on our thresholds
    custom_rating: getRating(name, value),
  });

  // Log to console in development
  if (import.meta.env.DEV) {
    console.log(`[Web Vitals] ${name}:`, {
      value: Math.round(value),
      rating,
      navigationType,
    });
  }
}

/**
 * Initialize Web Vitals monitoring
 * Tracks Core Web Vitals and sends them to analytics
 */
export function initPerformanceMonitoring() {
  try {
    // Core Web Vitals
    onCLS(sendToAnalytics); // Cumulative Layout Shift
    onFCP(sendToAnalytics); // First Contentful Paint
    onLCP(sendToAnalytics); // Largest Contentful Paint
    onTTFB(sendToAnalytics); // Time to First Byte
    onINP(sendToAnalytics); // Interaction to Next Paint (replaces deprecated FID)

    // Track bundle load time
    if (performance.timing) {
      window.addEventListener('load', () => {
        const loadTime = performance.timing.loadEventEnd - performance.timing.navigationStart;
        trackPerformance('bundle_load', loadTime, {
          dom_content_loaded: performance.timing.domContentLoadedEventEnd - performance.timing.navigationStart,
          dom_interactive: performance.timing.domInteractive - performance.timing.navigationStart,
        });
      });
    }

    // Track resource loading using PerformanceObserver
    if ('PerformanceObserver' in window) {
      try {
        const resourceObserver = new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            if (entry.entryType === 'resource') {
              const resourceEntry = entry as PerformanceResourceTiming;
              // Track slow resource loads
              if (resourceEntry.duration > 1000) {
                analytics.track('slow_resource_load', {
                  resource_name: resourceEntry.name,
                  duration_ms: resourceEntry.duration,
                  resource_type: resourceEntry.initiatorType,
                });
              }
            }
          }
        });
        resourceObserver.observe({ entryTypes: ['resource'] });
      } catch (e) {
        // PerformanceObserver not supported or failed
        console.debug('Resource timing observation not available');
      }
    }

    console.info('Performance monitoring initialized');
  } catch (error) {
    console.error('Failed to initialize performance monitoring:', error);
  }
}

/**
 * Track a custom performance metric
 */
export function trackPerformance(metricName: string, durationMs: number, metadata?: Record<string, unknown>) {
  // Store metric for dashboard
  performanceStore.add({
    name: metricName,
    value: durationMs,
    timestamp: Date.now(),
    metadata,
  });

  // Check performance budget
  checkPerformanceBudget(metricName, durationMs);

  // Track to analytics
  analytics.track('performance_metric', {
    metric_name: metricName,
    duration_ms: durationMs,
    rating: getCustomRating(metricName, durationMs),
    ...metadata,
  });

  // Log to console in development
  if (import.meta.env.DEV) {
    console.log(`[Performance] ${metricName}: ${durationMs.toFixed(2)}ms`, metadata || '');
  }
}

/**
 * Create a performance timer for measuring custom operations
 */
export function createPerformanceTimer(metricName: string) {
  const startTime = performance.now();

  return {
    end: (metadata?: Record<string, unknown>) => {
      const duration = performance.now() - startTime;
      trackPerformance(metricName, duration, metadata);
      return duration;
    },
  };
}

/**
 * Track IRR calculation performance
 */
export function trackIRRCalculation(durationMs: number, metadata?: Record<string, unknown>) {
  trackPerformance('irr_calculation', durationMs, metadata);
}

/**
 * Track chart render performance
 */
export function trackChartRender(chartType: string, durationMs: number, metadata?: Record<string, unknown>) {
  trackPerformance('chart_render', durationMs, {
    chart_type: chartType,
    ...metadata,
  });
}

/**
 * Track user interaction performance
 */
export function trackUserInteraction(interactionType: string, durationMs: number, metadata?: Record<string, unknown>) {
  trackPerformance('user_interaction', durationMs, {
    interaction_type: interactionType,
    ...metadata,
  });
}

/**
 * Track user interaction event (for analytics, not performance timing)
 */
export function trackInteractionEvent(interactionType: string, metadata?: Record<string, unknown>) {
  analytics.track('user_interaction', {
    interaction_type: interactionType,
    timestamp: Date.now(),
    ...metadata,
  });
}
