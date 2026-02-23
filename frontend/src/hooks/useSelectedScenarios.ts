/**
 * useSelectedScenarios - Hook to access selected scenarios from ScenarioManager
 *
 * Reads from the same localStorage that ScenarioManager uses,
 * providing a reactive way to access selected scenarios across components.
 */

import { useState, useEffect } from 'react';
import { getScenarioTemplates } from '../lib/data/scenarios';
import type { Scenario } from '../lib/types';

const STORAGE_KEY = 'lending-scenarios';

interface StoredData {
  customScenarios: Scenario[];
  selectedIds: string[];
}

/**
 * Get selected scenarios from localStorage
 * Returns both template and custom scenarios that are currently selected
 */
export function useSelectedScenarios(): Scenario[] {
  const [scenarios, setScenarios] = useState<Scenario[]>(() => {
    // Initialize with template scenarios
    const templates = getScenarioTemplates();
    return templates;
  });

  useEffect(() => {
    // Load from localStorage
    const loadScenarios = () => {
      try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (!stored) {
          // Default: all template scenarios
          const templates = getScenarioTemplates();
          setScenarios(prevScenarios => {
            // Only update if different
            if (JSON.stringify(prevScenarios) !== JSON.stringify(templates)) {
              return templates;
            }
            return prevScenarios;
          });
          return;
        }

        const data: StoredData = JSON.parse(stored);
        const templates = getScenarioTemplates();
        const allScenarios = [...templates, ...(data.customScenarios || [])];
        const selectedIds = new Set(data.selectedIds || templates.map(s => s.id));

        // Filter to only selected scenarios
        const selected = allScenarios.filter(s => selectedIds.has(s.id));
        setScenarios(prevScenarios => {
          // Only update if different (compare by ID and order)
          if (
            prevScenarios.length !== selected.length ||
            prevScenarios.some((s, i) => s.id !== selected[i]?.id)
          ) {
            return selected;
          }
          return prevScenarios;
        });
      } catch (error) {
        console.error('Failed to load scenarios:', error);
        // Fallback to templates
        const templates = getScenarioTemplates();
        setScenarios(prevScenarios => {
          if (JSON.stringify(prevScenarios) !== JSON.stringify(templates)) {
            return templates;
          }
          return prevScenarios;
        });
      }
    };

    loadScenarios();

    // Listen for storage changes (when ScenarioManager updates)
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) {
        loadScenarios();
      }
    };

    // Listen for custom event from ScenarioManager
    const handleCustomEvent = () => {
      loadScenarios();
    };

    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('scenarios-updated', handleCustomEvent);

    // Poll localStorage every second to catch same-window updates
    // (storage event doesn't fire for same-window changes)
    const pollInterval = setInterval(loadScenarios, 1000);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('scenarios-updated', handleCustomEvent);
      clearInterval(pollInterval);
    };
  }, []);

  return scenarios;
}
