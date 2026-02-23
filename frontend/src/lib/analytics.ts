import posthog from 'posthog-js';

export interface AnalyticsConfig {
  apiKey: string;
  apiHost?: string;
  enabled?: boolean;
}

class Analytics {
  private initialized = false;

  /**
   * Initialize PostHog analytics
   * @param config Analytics configuration
   */
  init(config: AnalyticsConfig) {
    if (this.initialized) {
      console.warn('Analytics already initialized');
      return;
    }

    const { apiKey, apiHost = 'https://app.posthog.com', enabled = true } = config;

    if (!enabled) {
      console.info('Analytics disabled');
      return;
    }

    if (!apiKey) {
      console.warn('Analytics API key not provided, skipping initialization');
      return;
    }

    try {
      posthog.init(apiKey, {
        api_host: apiHost,
        // Capture pageview on init
        capture_pageview: true,
        // Capture performance metrics
        capture_performance: true,
        // Session replay (can be disabled for privacy)
        session_recording: {
          maskAllInputs: true,
          maskTextSelector: '[data-sensitive]',
        },
        // Automatically capture link clicks, form submissions
        autocapture: true,
        // Disable in development unless explicitly enabled
        loaded: (ph) => {
          if (import.meta.env.DEV) {
            ph.opt_out_capturing();
            console.info('PostHog loaded but capturing disabled in development');
          }
        },
      });

      this.initialized = true;
      console.info('Analytics initialized');
    } catch (error) {
      console.error('Failed to initialize analytics:', error);
    }
  }

  /**
   * Track a custom event
   * @param eventName Name of the event
   * @param properties Optional event properties
   */
  track(eventName: string, properties?: Record<string, unknown>) {
    if (!this.initialized) {
      console.debug('Analytics not initialized, skipping event:', eventName);
      return;
    }

    try {
      posthog.capture(eventName, properties);
    } catch (error) {
      console.error('Failed to track event:', eventName, error);
    }
  }

  /**
   * Identify a user
   * @param userId Unique user identifier
   * @param properties Optional user properties
   */
  identify(userId: string, properties?: Record<string, unknown>) {
    if (!this.initialized) {
      console.debug('Analytics not initialized, skipping identify');
      return;
    }

    try {
      posthog.identify(userId, properties);
    } catch (error) {
      console.error('Failed to identify user:', error);
    }
  }

  /**
   * Track a page view
   * @param pageName Optional page name
   * @param properties Optional page properties
   */
  pageView(pageName?: string, properties?: Record<string, unknown>) {
    if (!this.initialized) {
      console.debug('Analytics not initialized, skipping page view');
      return;
    }

    try {
      posthog.capture('$pageview', {
        ...(pageName && { $current_url: pageName }),
        ...properties,
      });
    } catch (error) {
      console.error('Failed to track page view:', error);
    }
  }

  /**
   * Capture an error
   * @param error Error object or message
   * @param context Optional error context
   */
  captureError(error: Error | string, context?: Record<string, unknown>) {
    if (!this.initialized) {
      console.debug('Analytics not initialized, skipping error capture');
      return;
    }

    try {
      const errorMessage = error instanceof Error ? error.message : error;
      const errorStack = error instanceof Error ? error.stack : undefined;

      posthog.capture('$exception', {
        $exception_message: errorMessage,
        $exception_type: error instanceof Error ? error.name : 'Error',
        $exception_stack_trace_raw: errorStack,
        ...context,
      });
    } catch (captureError) {
      console.error('Failed to capture error:', captureError);
    }
  }

  /**
   * Reset analytics state (useful for logout)
   */
  reset() {
    if (!this.initialized) {
      return;
    }

    try {
      posthog.reset();
    } catch (error) {
      console.error('Failed to reset analytics:', error);
    }
  }

  /**
   * Get PostHog instance for advanced usage
   */
  getInstance() {
    return this.initialized ? posthog : null;
  }
}

// Export singleton instance
export const analytics = new Analytics();
