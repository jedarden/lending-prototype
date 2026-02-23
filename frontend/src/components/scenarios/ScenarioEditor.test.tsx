import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { ScenarioEditor } from './ScenarioEditor';
import type { Scenario } from '../../lib/types';

describe('ScenarioEditor', () => {
  const mockOnSave = vi.fn();
  const mockOnCancel = vi.fn();
  const mockOnDelete = vi.fn();

  const mockScenario: Scenario = {
    id: 'test-1',
    name: 'Test Scenario',
    description: 'Test description',
    cdr: 15,
    cpr: 18,
    lossSeverity: 0.50, // Stored as decimal (0-1)
    recoveryLag: 8,
    color: '#3b82f6',
    price: 0.95,
    irr: 12.5,
  };

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('Create Mode', () => {
    it('should render create mode with blank form', () => {
      render(
        <ScenarioEditor
          onSave={mockOnSave}
          onCancel={mockOnCancel}
        />
      );

      expect(screen.getByText('Create New Scenario')).toBeInTheDocument();
      expect(screen.getByPlaceholderText('Enter scenario name')).toHaveValue('');
      expect(screen.getByPlaceholderText('Describe this scenario')).toHaveValue('');
      expect(screen.getByText('Create Scenario')).toBeInTheDocument();
      expect(screen.queryByText('Delete')).not.toBeInTheDocument();
    });

    it('should create new scenario with valid data', async () => {
      render(
        <ScenarioEditor
          onSave={mockOnSave}
          onCancel={mockOnCancel}
        />
      );

      // Fill in form
      fireEvent.change(screen.getByPlaceholderText('Enter scenario name'), {
        target: { value: 'New Scenario' },
      });
      fireEvent.change(screen.getByPlaceholderText('Describe this scenario'), {
        target: { value: 'A new test scenario' },
      });

      // Submit
      fireEvent.click(screen.getByText('Create Scenario'));

      await waitFor(() => {
        expect(mockOnSave).toHaveBeenCalledWith(
          expect.objectContaining({
            name: 'New Scenario',
            description: 'A new test scenario',
            cdr: 10, // default
            cpr: 12, // default
            lossSeverity: 0.40, // default (40% as decimal)
            recoveryLag: 6, // default
          })
        );
      });
    });

    it('should validate required name field', async () => {
      render(
        <ScenarioEditor
          onSave={mockOnSave}
          onCancel={mockOnCancel}
        />
      );

      // Submit without filling name
      fireEvent.click(screen.getByText('Create Scenario'));

      await waitFor(() => {
        expect(screen.getByText('Name is required')).toBeInTheDocument();
      });

      expect(mockOnSave).not.toHaveBeenCalled();
    });

    it('should validate required description field', async () => {
      render(
        <ScenarioEditor
          onSave={mockOnSave}
          onCancel={mockOnCancel}
        />
      );

      // Fill name but not description
      fireEvent.change(screen.getByPlaceholderText('Enter scenario name'), {
        target: { value: 'Test' },
      });

      fireEvent.click(screen.getByText('Create Scenario'));

      await waitFor(() => {
        expect(screen.getByText('Description is required')).toBeInTheDocument();
      });

      expect(mockOnSave).not.toHaveBeenCalled();
    });

    it('should allow color selection from presets', () => {
      render(
        <ScenarioEditor
          onSave={mockOnSave}
          onCancel={mockOnCancel}
        />
      );

      // Should have 6 preset color buttons
      const colorButtons = screen.getAllByRole('button', { name: /Select .* color/ });
      expect(colorButtons).toHaveLength(6);

      // Click on green color
      const greenButton = screen.getByRole('button', { name: 'Select Green color' });
      fireEvent.click(greenButton);

      // Verify green button has active styling
      expect(greenButton).toHaveClass('border-gray-900');
    });

    it('should allow custom color selection via color picker', () => {
      render(
        <ScenarioEditor
          onSave={mockOnSave}
          onCancel={mockOnCancel}
        />
      );

      // Find custom color input
      const customColorInput = screen.getByLabelText('Select custom color');
      expect(customColorInput).toBeInTheDocument();
      expect(customColorInput).toHaveAttribute('type', 'color');

      // Change to custom color
      fireEvent.change(customColorInput, { target: { value: '#ff5733' } });

      // Verify the color was updated
      expect(customColorInput).toHaveValue('#ff5733');
    });

    it('should allow custom color input via hex code text field', () => {
      render(
        <ScenarioEditor
          onSave={mockOnSave}
          onCancel={mockOnCancel}
        />
      );

      // Find hex code input
      const hexInput = screen.getByLabelText('Color hex code');
      expect(hexInput).toBeInTheDocument();

      // Enter custom hex code
      fireEvent.change(hexInput, { target: { value: '#AB12CD' } });

      // Verify the color was updated (converted to uppercase)
      expect(hexInput).toHaveValue('#AB12CD');
    });

    it('should reject invalid hex codes in text field', () => {
      render(
        <ScenarioEditor
          onSave={mockOnSave}
          onCancel={mockOnCancel}
        />
      );

      const hexInput = screen.getByLabelText('Color hex code');
      const initialValue = hexInput.getAttribute('value');

      // Try to enter invalid hex code
      fireEvent.change(hexInput, { target: { value: 'invalid' } });

      // Value should not change for invalid input
      expect(hexInput).toHaveValue(initialValue);
    });
  });

  describe('Edit Mode', () => {
    it('should render edit mode with scenario values', () => {
      render(
        <ScenarioEditor
          scenario={mockScenario}
          onSave={mockOnSave}
          onCancel={mockOnCancel}
          onDelete={mockOnDelete}
        />
      );

      expect(screen.getByText('Edit Scenario')).toBeInTheDocument();
      expect(screen.getByDisplayValue('Test Scenario')).toBeInTheDocument();
      expect(screen.getByDisplayValue('Test description')).toBeInTheDocument();
      expect(screen.getByText('Save Changes')).toBeInTheDocument();
      expect(screen.getByText('Delete')).toBeInTheDocument();
    });

    it('should save updated scenario', async () => {
      render(
        <ScenarioEditor
          scenario={mockScenario}
          onSave={mockOnSave}
          onCancel={mockOnCancel}
          onDelete={mockOnDelete}
        />
      );

      // Update name
      const nameInput = screen.getByDisplayValue('Test Scenario');
      fireEvent.change(nameInput, { target: { value: 'Updated Scenario' } });

      // Submit
      fireEvent.click(screen.getByText('Save Changes'));

      await waitFor(() => {
        expect(mockOnSave).toHaveBeenCalledWith(
          expect.objectContaining({
            id: 'test-1',
            name: 'Updated Scenario',
            description: 'Test description',
          })
        );
      });
    });

    it('should call onDelete when delete button is clicked', () => {
      render(
        <ScenarioEditor
          scenario={mockScenario}
          onSave={mockOnSave}
          onCancel={mockOnCancel}
          onDelete={mockOnDelete}
        />
      );

      fireEvent.click(screen.getByText('Delete'));

      expect(mockOnDelete).toHaveBeenCalledTimes(1);
    });

    it('should not show delete button if onDelete is not provided', () => {
      render(
        <ScenarioEditor
          scenario={mockScenario}
          onSave={mockOnSave}
          onCancel={mockOnCancel}
        />
      );

      expect(screen.queryByText('Delete')).not.toBeInTheDocument();
    });
  });

  describe('Validation', () => {
    it('should clear validation errors when user types', async () => {
      render(
        <ScenarioEditor
          onSave={mockOnSave}
          onCancel={mockOnCancel}
        />
      );

      // Submit to trigger validation errors
      fireEvent.click(screen.getByText('Create Scenario'));

      await waitFor(() => {
        expect(screen.getByText('Name is required')).toBeInTheDocument();
      });

      // Start typing
      const nameInput = screen.getByPlaceholderText('Enter scenario name');
      fireEvent.change(nameInput, { target: { value: 'Test' } });

      // Error should be cleared
      await waitFor(() => {
        expect(screen.queryByText('Name is required')).not.toBeInTheDocument();
      });
    });
  });

  describe('Slider Inputs', () => {
    it('should render slider inputs for numeric fields', () => {
      render(
        <ScenarioEditor
          onSave={mockOnSave}
          onCancel={mockOnCancel}
        />
      );

      // Check that sliders exist for all numeric fields
      expect(screen.getByText('CDR (Constant Default Rate)')).toBeInTheDocument();
      expect(screen.getByText('CPR (Constant Prepayment Rate)')).toBeInTheDocument();
      expect(screen.getByText('Loss Severity')).toBeInTheDocument();
      expect(screen.getByText('Recovery Lag')).toBeInTheDocument();
    });

    it('should update CDR value via slider', async () => {
      render(
        <ScenarioEditor
          scenario={mockScenario}
          onSave={mockOnSave}
          onCancel={mockOnCancel}
        />
      );

      // Find the CDR slider (first range input)
      const sliders = screen.getAllByRole('slider');
      const cdrSlider = sliders[0];

      // Change slider value
      fireEvent.change(cdrSlider, { target: { value: '25' } });

      // Fill required fields and submit
      fireEvent.click(screen.getByText('Save Changes'));

      await waitFor(() => {
        expect(mockOnSave).toHaveBeenCalledWith(
          expect.objectContaining({
            cdr: 25,
          })
        );
      });
    });
  });

  describe('Cancel Button', () => {
    it('should call onCancel when cancel button is clicked', () => {
      render(
        <ScenarioEditor
          onSave={mockOnSave}
          onCancel={mockOnCancel}
        />
      );

      fireEvent.click(screen.getByText('Cancel'));

      expect(mockOnCancel).toHaveBeenCalledTimes(1);
    });
  });

  describe('Modal Backdrop', () => {
    it('should render modal with backdrop', () => {
      const { container } = render(
        <ScenarioEditor
          onSave={mockOnSave}
          onCancel={mockOnCancel}
        />
      );

      // Check for modal backdrop
      const backdrop = container.querySelector('.bg-black.bg-opacity-50');
      expect(backdrop).toBeInTheDocument();

      // Check for modal content
      const modal = container.querySelector('.bg-white.rounded-lg');
      expect(modal).toBeInTheDocument();
    });
  });
});
