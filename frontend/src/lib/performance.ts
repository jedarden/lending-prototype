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
 * Send metric to analytics
 */
function sendToAnalytics(metric: Metric) {
  const { name, value, rating, navigationType } = metric;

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

    console.info('Performance monitoring initialized');
  } catch (error) {
    console.error('Failed to initialize performance monitoring:', error);
  }
}

/**
 * Track a custom performance metric
 */
export function trackPerformance(metricName: string, durationMs: number, metadata?: Record<string, unknown>) {
  analytics.track('performance_metric', {
    metric_name: metricName,
    duration_ms: durationMs,
    ...metadata,
  });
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
