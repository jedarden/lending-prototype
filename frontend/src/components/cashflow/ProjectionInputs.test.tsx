import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ProjectionInputs } from './ProjectionInputs';

describe('ProjectionInputs', () => {
  const mockProps = {
    purchasePrice: 95,
    onPurchasePriceChange: vi.fn(),
    annualCDR: 10,
    onAnnualCDRChange: vi.fn(),
    annualCPR: 12,
    onAnnualCPRChange: vi.fn(),
    lossSeverity: 40,
    onLossSeverityChange: vi.fn(),
    recoveryLag: 6,
    onRecoveryLagChange: vi.fn(),
    selectedVintage: '',
    onVintageChange: vi.fn(),
    availableVintages: ['2024-Q1', '2024-Q2', '2024-Q3'],
  };

  it('renders all 5 slider inputs', () => {
    render(<ProjectionInputs {...mockProps} />);

    expect(screen.getByText('Price')).toBeInTheDocument();
    expect(screen.getByText('Annual CDR')).toBeInTheDocument();
    expect(screen.getByText('Annual CPR')).toBeInTheDocument();
    expect(screen.getByText('Loss Severity')).toBeInTheDocument();
    expect(screen.getByText('Recovery Lag')).toBeInTheDocument();
  });

  it('renders vintage selector with available vintages', () => {
    render(<ProjectionInputs {...mockProps} />);

    const select = screen.getByRole('combobox');
    expect(select).toBeInTheDocument();

    // Check that all vintages are available as options
    const options = screen.getAllByRole('option');
    expect(options).toHaveLength(4); // 3 vintages + "Manual Input (Custom)"
    expect(screen.getByText('2024-Q1')).toBeInTheDocument();
    expect(screen.getByText('2024-Q2')).toBeInTheDocument();
    expect(screen.getByText('2024-Q3')).toBeInTheDocument();
  });

  it('calls onVintageChange when vintage is selected', () => {
    render(<ProjectionInputs {...mockProps} />);

    const select = screen.getByRole('combobox');
    fireEvent.change(select, { target: { value: '2024-Q2' } });

    expect(mockProps.onVintageChange).toHaveBeenCalledWith('2024-Q2');
  });

  it('displays vintage message when vintage is selected', () => {
    const propsWithVintage = { ...mockProps, selectedVintage: '2024-Q2' };
    render(<ProjectionInputs {...propsWithVintage} />);

    expect(screen.getByText('Using actual portfolio data for 2024-Q2')).toBeInTheDocument();
  });

  it('does not display vintage message when no vintage is selected', () => {
    render(<ProjectionInputs {...mockProps} />);

    expect(screen.queryByText(/Using actual portfolio data/)).not.toBeInTheDocument();
  });

  it('calls onChange handlers when slider values change', () => {
    render(<ProjectionInputs {...mockProps} />);

    // Get all range inputs (sliders)
    const sliders = screen.getAllByRole('slider');
    expect(sliders).toHaveLength(5);

    // Test purchase price slider
    fireEvent.change(sliders[0], { target: { value: '100' } });
    expect(mockProps.onPurchasePriceChange).toHaveBeenCalledWith(100);

    // Test annual CDR slider
    fireEvent.change(sliders[1], { target: { value: '15' } });
    expect(mockProps.onAnnualCDRChange).toHaveBeenCalledWith(15);

    // Test annual CPR slider
    fireEvent.change(sliders[2], { target: { value: '20' } });
    expect(mockProps.onAnnualCPRChange).toHaveBeenCalledWith(20);

    // Test loss severity slider
    fireEvent.change(sliders[3], { target: { value: '50' } });
    expect(mockProps.onLossSeverityChange).toHaveBeenCalledWith(50);

    // Test recovery lag slider
    fireEvent.change(sliders[4], { target: { value: '12' } });
    expect(mockProps.onRecoveryLagChange).toHaveBeenCalledWith(12);
  });

  it('renders correct value ranges for each input', () => {
    render(<ProjectionInputs {...mockProps} />);

    const sliders = screen.getAllByRole('slider') as HTMLInputElement[];

    // Purchase Price: 50-110, step 0.5
    expect(sliders[0].min).toBe('50');
    expect(sliders[0].max).toBe('110');
    expect(sliders[0].step).toBe('0.5');

    // Annual CDR: 1-100, step 0.5
    expect(sliders[1].min).toBe('1');
    expect(sliders[1].max).toBe('100');
    expect(sliders[1].step).toBe('0.5');

    // Annual CPR: 5-100, step 1
    expect(sliders[2].min).toBe('5');
    expect(sliders[2].max).toBe('100');
    expect(sliders[2].step).toBe('1');

    // Loss Severity: 30-95, step 5
    expect(sliders[3].min).toBe('30');
    expect(sliders[3].max).toBe('95');
    expect(sliders[3].step).toBe('5');

    // Recovery Lag: 0-18, step 1
    expect(sliders[4].min).toBe('0');
    expect(sliders[4].max).toBe('18');
    expect(sliders[4].step).toBe('1');
  });

  it('displays current values correctly', () => {
    render(<ProjectionInputs {...mockProps} />);

    const sliders = screen.getAllByRole('slider') as HTMLInputElement[];

    expect(sliders[0].value).toBe('95');
    expect(sliders[1].value).toBe('10');
    expect(sliders[2].value).toBe('12');
    expect(sliders[3].value).toBe('40');
    expect(sliders[4].value).toBe('6');
  });
});
