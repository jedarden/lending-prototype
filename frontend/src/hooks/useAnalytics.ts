import { useEffect, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import { analytics } from '../lib/analytics';

/**
 * Hook for tracking analytics events
 * Provides convenient methods for tracking user interactions
 */
export function useAnalytics() {
  const location = useLocation();

  // Track page views on route changes
  useEffect(() => {
    analytics.pageView(location.pathname, {
      search: location.search,
      hash: location.hash,
    });
  }, [location]);

  // Track custom events
  const trackEvent = useCallback((eventName: string, properties?: Record<string, unknown>) => {
    analytics.track(eventName, properties);
  }, []);

  // Track button clicks
  const trackClick = useCallback((elementName: string, properties?: Record<string, unknown>) => {
    analytics.track('button_click', {
      element: elementName,
      ...properties,
    });
  }, []);

  // Track form submissions
  const trackFormSubmit = useCallback((formName: string, properties?: Record<string, unknown>) => {
    analytics.track('form_submit', {
      form: formName,
      ...properties,
    });
  }, []);

  // Track data exports
  const trackExport = useCallback((exportType: string, properties?: Record<string, unknown>) => {
    analytics.track('data_export', {
      export_type: exportType,
      ...properties,
    });
  }, []);

  // Track filter/search usage
  const trackFilter = useCallback((filterType: string, properties?: Record<string, unknown>) => {
    analytics.track('filter_applied', {
      filter_type: filterType,
      ...properties,
    });
  }, []);

  // Track chart interactions
  const trackChartInteraction = useCallback((chartName: string, interactionType: string, properties?: Record<string, unknown>) => {
    analytics.track('chart_interaction', {
      chart: chartName,
      interaction: interactionType,
      ...properties,
    });
  }, []);

  return {
    trackEvent,
    trackClick,
    trackFormSubmit,
    trackExport,
    trackFilter,
    trackChartInteraction,
  };
}
