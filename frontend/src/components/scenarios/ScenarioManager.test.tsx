import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { ScenarioManager } from './ScenarioManager';

// Mock localStorage
const localStorageMock = (() => {
  let store: Record<string, string> = {};

  return {
    getItem: (key: string) => store[key] || null,
    setItem: (key: string, value: string) => {
      store[key] = value.toString();
    },
    removeItem: (key: string) => {
      delete store[key];
    },
    clear: () => {
      store = {};
    },
  };
})();

Object.defineProperty(window, 'localStorage', {
  value: localStorageMock,
});

describe('ScenarioManager', () => {
  beforeEach(() => {
    localStorageMock.clear();
    vi.clearAllMocks();
  });

  describe('Template Scenarios', () => {
    it('should render template scenarios on initial load', () => {
      render(<ScenarioManager />);

      // Should show template scenarios
      expect(screen.getByText('Base')).toBeInTheDocument();
      expect(screen.getByText('Moderate Stress')).toBeInTheDocument();
      expect(screen.getByText('Severe Stress')).toBeInTheDocument();
      expect(screen.getByText('Upside')).toBeInTheDocument();
    });

    it('should have all template scenarios selected by default', () => {
      render(<ScenarioManager />);

      const checkboxes = screen.getAllByRole('checkbox');
      // Filter to only template scenario checkboxes (first 4)
      const templateCheckboxes = checkboxes.slice(0, 4);

      templateCheckboxes.forEach(checkbox => {
        expect(checkbox).toBeChecked();
      });
    });

    it('should toggle template scenario selection', () => {
      render(<ScenarioManager />);

      const checkboxes = screen.getAllByRole('checkbox');
      const firstCheckbox = checkboxes[0] as HTMLInputElement;

      // Initially checked (all 4 templates are checked by default)
      expect(firstCheckbox).toBeChecked();

      // Click to uncheck (can uncheck because others are selected)
      fireEvent.click(firstCheckbox);
      expect(firstCheckbox).not.toBeChecked();

      // Click to check again
      fireEvent.click(firstCheckbox);
      expect(firstCheckbox).toBeChecked();
    });

    it('should enforce at least one scenario selected', () => {
      render(<ScenarioManager />);

      const checkboxes = screen.getAllByRole('checkbox');

      // Uncheck all but one
      fireEvent.click(checkboxes[1]);
      fireEvent.click(checkboxes[2]);
      fireEvent.click(checkboxes[3]);

      // Try to uncheck the last one
      const lastChecked = checkboxes[0] as HTMLInputElement;
      expect(lastChecked).toBeChecked();

      fireEvent.click(lastChecked);

      // Should still be checked (can't uncheck the last one)
      expect(lastChecked).toBeChecked();
    });
  });

  describe('Custom Scenarios', () => {
    it('should show template scenarios in unified table', () => {
      render(<ScenarioManager />);

      // All scenarios should be in the unified table
      expect(screen.getByText('Base')).toBeInTheDocument();
      expect(screen.getByText('Moderate Stress')).toBeInTheDocument();
    });

    it('should create a new custom scenario', async () => {
      render(<ScenarioManager />);

      // Click "New Scenario" button
      const newButton = screen.getByText('New Scenario');
      fireEvent.click(newButton);

      // Wait for modal to appear
      await waitFor(() => {
        expect(screen.getByText('Create New Scenario')).toBeInTheDocument();
      });

      // Fill in the form
      const nameInput = screen.getByPlaceholderText(/Enter scenario name/i);
      const descriptionInput = screen.getByPlaceholderText(/Describe this scenario/i);

      fireEvent.change(nameInput, { target: { value: 'Test Scenario' } });
      fireEvent.change(descriptionInput, { target: { value: 'Test description' } });

      // Submit the form
      const createButton = screen.getByText('Create Scenario');
      fireEvent.click(createButton);

      // Should show the new scenario in the list
      await waitFor(() => {
        expect(screen.getByText('Test Scenario')).toBeInTheDocument();
      });
    });
  });

  describe('localStorage Persistence', () => {
    it('should save custom scenarios to localStorage', async () => {
      render(<ScenarioManager />);

      // Create a custom scenario
      fireEvent.click(screen.getByText('New Scenario'));

      // Wait for modal to appear
      await waitFor(() => {
        expect(screen.getByText('Create New Scenario')).toBeInTheDocument();
      });

      const nameInput = screen.getByPlaceholderText(/Enter scenario name/i);
      const descriptionInput = screen.getByPlaceholderText(/Describe this scenario/i);

      fireEvent.change(nameInput, { target: { value: 'Persistent Scenario' } });
      fireEvent.change(descriptionInput, { target: { value: 'Test description' } });

      fireEvent.click(screen.getByText('Create Scenario'));

      // Wait for state to update
      await waitFor(() => {
        expect(screen.getByText('Persistent Scenario')).toBeInTheDocument();
      });

      // Check localStorage was updated
      const stored = localStorage.getItem('lending-scenarios');
      expect(stored).toBeTruthy();

      if (stored) {
        const data = JSON.parse(stored);
        expect(data.customScenarios).toHaveLength(1);
        expect(data.customScenarios[0].name).toBe('Persistent Scenario');
        // New unified structure includes editedTemplates
        expect(data).toHaveProperty('editedTemplates');
      }
    });

    it('should load custom scenarios from localStorage on mount', () => {
      // Pre-populate localStorage
      const mockData = {
        customScenarios: [
          {
            id: 'custom-123',
            name: 'Loaded Scenario',
            description: 'Custom scenario',
            cdr: 12,
            cpr: 15,
            lossSeverity: 0.40, // Stored as decimal (0-1)
            recoveryLag: 6,
            color: '#ff0000',
            price: 1.0,
            irr: 0,
          },
        ],
        editedTemplates: [], // New unified structure
        selectedIds: ['template-0', 'custom-123'],
      };

      localStorage.setItem('lending-scenarios', JSON.stringify(mockData));

      render(<ScenarioManager />);

      // Should display the loaded scenario
      expect(screen.getByText('Loaded Scenario')).toBeInTheDocument();
    });

    it('should persist selection state across page reloads', async () => {
      const { unmount } = render(<ScenarioManager />);

      // Uncheck some scenarios
      const checkboxes = screen.getAllByRole('checkbox');
      fireEvent.click(checkboxes[1]);
      fireEvent.click(checkboxes[2]);

      // Wait for localStorage to update
      await waitFor(() => {
        const stored = localStorage.getItem('lending-scenarios');
        expect(stored).toBeTruthy();
      });

      // Unmount and remount (simulating page reload)
      unmount();
      render(<ScenarioManager />);

      // Check that selection state was restored
      const newCheckboxes = screen.getAllByRole('checkbox');
      expect(newCheckboxes[0]).toBeChecked();
      expect(newCheckboxes[1]).not.toBeChecked();
      expect(newCheckboxes[2]).not.toBeChecked();
      expect(newCheckboxes[3]).toBeChecked();
    });
  });

  describe('Import/Export', () => {
    it('should export scenarios as JSON', () => {
      render(<ScenarioManager />);

      // Mock URL.createObjectURL and document methods
      const createObjectURLMock = vi.fn(() => 'blob:mock-url');
      const revokeObjectURLMock = vi.fn();
      const originalCreateElement = document.createElement.bind(document);

      (window as any).URL.createObjectURL = createObjectURLMock;
      (window as any).URL.revokeObjectURL = revokeObjectURLMock;

      const clickMock = vi.fn();
      const appendChildMock = vi.fn();
      const removeChildMock = vi.fn();

      const createElementSpy = vi.spyOn(document, 'createElement').mockImplementation((tag: string) => {
        if (tag === 'a') {
          return {
            href: '',
            download: '',
            click: clickMock,
          } as unknown as HTMLAnchorElement;
        }
        return originalCreateElement(tag);
      });

      const appendChildSpy = vi.spyOn(document.body, 'appendChild').mockImplementation(appendChildMock);
      const removeChildSpy = vi.spyOn(document.body, 'removeChild').mockImplementation(removeChildMock);

      // Click export button
      const exportButton = screen.getByText('Export All');
      fireEvent.click(exportButton);

      // Verify blob was created and download triggered
      expect(createObjectURLMock).toHaveBeenCalled();
      expect(clickMock).toHaveBeenCalled();
      expect(revokeObjectURLMock).toHaveBeenCalled();

      // Clean up
      createElementSpy.mockRestore();
      appendChildSpy.mockRestore();
      removeChildSpy.mockRestore();
    });

    it('should import scenarios from JSON file', async () => {
      const { container } = render(<ScenarioManager />);

      const importData = {
        customScenarios: [
          {
            id: 'imported-1',
            name: 'Imported Scenario',
            description: 'From file',
            cdr: 20,
            cpr: 8,
            lossSeverity: 0.50, // Stored as decimal (0-1)
            recoveryLag: 12,
            color: '#00ff00',
            price: 0.95,
            irr: 0,
          },
        ],
        selectedIds: ['template-0', 'imported-1'],
      };

      const file = new File([JSON.stringify(importData)], 'scenarios.json', {
        type: 'application/json',
      });

      // Find the hidden file input
      const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
      expect(fileInput).toBeTruthy();

      // Trigger file selection
      Object.defineProperty(fileInput, 'files', {
        value: [file],
        configurable: true,
      });

      fireEvent.change(fileInput);

      // Wait for import to complete
      await waitFor(() => {
        expect(screen.getByText('Imported Scenario')).toBeInTheDocument();
      });
    });

    it('should show error for invalid import data', async () => {
      const { container } = render(<ScenarioManager />);

      const invalidData = { invalid: 'data' };

      const file = new File([JSON.stringify(invalidData)], 'invalid.json', {
        type: 'application/json',
      });

      const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
      expect(fileInput).toBeTruthy();

      Object.defineProperty(fileInput, 'files', {
        value: [file],
        configurable: true,
      });

      fireEvent.change(fileInput);

      // Should show error message
      await waitFor(() => {
        expect(screen.getByText('Import Failed')).toBeInTheDocument();
      });
    });
  });
});
