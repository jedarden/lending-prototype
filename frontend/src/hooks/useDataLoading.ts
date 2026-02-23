import { useState, useEffect } from 'react';

/**
 * Hook to simulate initial data loading state
 * This provides a brief loading state on first render to demonstrate loading skeletons
 * In production, this would be replaced with actual async data fetching
 */
export function useDataLoading(minLoadingTime = 300) {
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Simulate minimum loading time to show skeleton
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, minLoadingTime);

    return () => clearTimeout(timer);
  }, [minLoadingTime]);

  return isLoading;
}
