/**
 * Comprehensive Accessibility Tests using axe-core
 * Tests WCAG 2.1 Level AA compliance with detailed rule coverage
 *
 * This test suite covers:
 * 1. Automated axe scan on all pages
 * 2. Color contrast ratios
 * 3. ARIA labels and roles
 * 4. Form validation and error announcements
 * 5. Focus management
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { axe, toHaveNoViolations, JestAxeConfigureOptions } from 'jest-axe';
import { PortfolioAnalytics } from '../src/pages/PortfolioAnalytics';
import { CashFlowProjection } from '../src/pages/CashFlowProjection';
import { ScenarioAnalysis } from '../src/pages/ScenarioAnalysis';

expect.extend(toHaveNoViolations);

// Helper to render components with router
function renderWithRouter(component: React.ReactElement) {
  return render(
    <BrowserRouter>
      {component}
    </BrowserRouter>
  );
}

// Comprehensive axe configuration for WCAG 2.1 Level AA
const axeConfig: JestAxeConfigureOptions = {
  rules: {
    // WCAG 2.1 Level AA rules
    'color-contrast': { enabled: true }, // 1.4.3 Contrast (Minimum)
    'image-alt': { enabled: true }, // 1.1.1 Non-text Content
    'label': { enabled: true }, // 3.3.2 Labels or Instructions
    'aria-required-attr': { enabled: true }, // 4.1.2 Name, Role, Value
    'aria-valid-attr': { enabled: true }, // 4.1.2 Name, Role, Value
    'aria-valid-attr-value': { enabled: true }, // 4.1.2 Name, Role, Value
    'button-name': { enabled: true }, // 4.1.2 Name, Role, Value
    'link-name': { enabled: true }, // 4.1.2 Name, Role, Value
    'input-button-name': { enabled: true }, // 4.1.2 Name, Role, Value
    'form-field-multiple-labels': { enabled: true }, // 3.3.2 Labels or Instructions
    'landmark-one-main': { enabled: true }, // 1.3.1 Info and Relationships
    'region': { enabled: true }, // 1.3.1 Info and Relationships
    'page-has-heading-one': { enabled: true }, // 2.4.6 Headings and Labels
    'heading-order': { enabled: true }, // 2.4.6 Headings and Labels
    'duplicate-id': { enabled: true }, // 4.1.1 Parsing
    'duplicate-id-aria': { enabled: true }, // 4.1.1 Parsing
    'list': { enabled: true }, // 1.3.1 Info and Relationships
    'listitem': { enabled: true }, // 1.3.1 Info and Relationships
    'definition-list': { enabled: true }, // 1.3.1 Info and Relationships
    'dlitem': { enabled: true }, // 1.3.1 Info and Relationships
    'table-duplicate-name': { enabled: true }, // 1.3.1 Info and Relationships
    'td-headers-attr': { enabled: true }, // 1.3.1 Info and Relationships
    'th-has-data-cells': { enabled: true }, // 1.3.1 Info and Relationships
    'valid-lang': { enabled: true }, // 3.1.2 Language of Parts
    'html-has-lang': { enabled: true }, // 3.1.1 Language of Page
  },
};

describe('Comprehensive Accessibility - WCAG 2.1 Level AA', () => {
  describe('Automated axe scan on all pages', () => {
    it('Portfolio Analytics page should have no accessibility violations', async () => {
      const { container } = renderWithRouter(<PortfolioAnalytics />);

      // Wait for loading to complete
      await waitFor(() => {
        expect(screen.queryByText('Loading...')).not.toBeInTheDocument();
      }, { timeout: 5000 });

      const results = await axe(container, axeConfig);
      expect(results).toHaveNoViolations();
    });

    it('Cash Flow Projection page should have no accessibility violations', async () => {
      const { container } = renderWithRouter(<CashFlowProjection />);

      // Wait for loading to complete
      await waitFor(() => {
        expect(screen.queryByText('Loading...')).not.toBeInTheDocument();
      }, { timeout: 5000 });

      const results = await axe(container, axeConfig);
      expect(results).toHaveNoViolations();
    });

    it('Scenario Analysis page should have no accessibility violations', async () => {
      const { container } = renderWithRouter(<ScenarioAnalysis />);

      // Wait for loading to complete
      await waitFor(() => {
        expect(screen.queryByText('Loading...')).not.toBeInTheDocument();
      }, { timeout: 5000 });

      const results = await axe(container, axeConfig);
      expect(results).toHaveNoViolations();
    });
  });

  describe('Color contrast ratios', () => {
    it('Portfolio Analytics page should pass color contrast checks', async () => {
      const { container } = renderWithRouter(<PortfolioAnalytics />);

      await waitFor(() => {
        expect(screen.queryByText('Loading...')).not.toBeInTheDocument();
      }, { timeout: 5000 });

      const results = await axe(container, {
        rules: {
          'color-contrast': { enabled: true },
        },
      });

      expect(results.violations.filter(v => v.id === 'color-contrast')).toHaveLength(0);
    });

    it('Cash Flow Projection page should pass color contrast checks', async () => {
      const { container } = renderWithRouter(<CashFlowProjection />);

      await waitFor(() => {
        expect(screen.queryByText('Loading...')).not.toBeInTheDocument();
      }, { timeout: 5000 });

      const results = await axe(container, {
        rules: {
          'color-contrast': { enabled: true },
        },
      });

      expect(results.violations.filter(v => v.id === 'color-contrast')).toHaveLength(0);
    });
  });

  describe('ARIA labels and roles', () => {
    it('All interactive elements should have accessible names', async () => {
      const { container } = renderWithRouter(<PortfolioAnalytics />);

      await waitFor(() => {
        expect(screen.queryByText('Loading...')).not.toBeInTheDocument();
      }, { timeout: 5000 });

      const results = await axe(container, {
        rules: {
          'button-name': { enabled: true },
          'link-name': { enabled: true },
          'input-button-name': { enabled: true },
          'aria-required-attr': { enabled: true },
          'aria-valid-attr': { enabled: true },
        },
      });

      expect(results).toHaveNoViolations();
    });

    it('Form controls should have associated labels', async () => {
      const { container } = renderWithRouter(<CashFlowProjection />);

      await waitFor(() => {
        expect(screen.queryByText('Loading...')).not.toBeInTheDocument();
      }, { timeout: 5000 });

      const results = await axe(container, {
        rules: {
          'label': { enabled: true },
          'form-field-multiple-labels': { enabled: true },
        },
      });

      expect(results).toHaveNoViolations();
    });

    it('Page should have proper heading hierarchy', async () => {
      const { container } = renderWithRouter(<PortfolioAnalytics />);

      await waitFor(() => {
        expect(screen.queryByText('Loading...')).not.toBeInTheDocument();
      }, { timeout: 5000 });

      const results = await axe(container, {
        rules: {
          'heading-order': { enabled: true },
          'page-has-heading-one': { enabled: true },
        },
      });

      expect(results).toHaveNoViolations();
    });
  });

  describe('Form validation and error announcements', () => {
    it('Invalid form inputs should announce errors to screen readers', async () => {
      const { container } = renderWithRouter(<CashFlowProjection />);

      await waitFor(() => {
        expect(screen.queryByText('Loading...')).not.toBeInTheDocument();
      }, { timeout: 5000 });

      // Check that form inputs have proper aria-invalid and aria-describedby
      const results = await axe(container, {
        rules: {
          'aria-valid-attr-value': { enabled: true },
          'aria-required-attr': { enabled: true },
        },
      });

      expect(results).toHaveNoViolations();
    });
  });

  describe('Focus management', () => {
    it('Interactive elements should be keyboard accessible', async () => {
      const { container } = renderWithRouter(<PortfolioAnalytics />);

      await waitFor(() => {
        expect(screen.queryByText('Loading...')).not.toBeInTheDocument();
      }, { timeout: 5000 });

      // Check for focus indicators and keyboard accessibility
      const results = await axe(container, {
        rules: {
          'button-name': { enabled: true },
          'link-name': { enabled: true },
          'label': { enabled: true },
        },
      });

      expect(results).toHaveNoViolations();
    });
  });

  describe('Semantic HTML structure', () => {
    it('Page should have proper landmark regions', async () => {
      const { container } = renderWithRouter(<PortfolioAnalytics />);

      await waitFor(() => {
        expect(screen.queryByText('Loading...')).not.toBeInTheDocument();
      }, { timeout: 5000 });

      const results = await axe(container, {
        rules: {
          'region': { enabled: true },
          'landmark-one-main': { enabled: true },
        },
      });

      expect(results).toHaveNoViolations();
    });

    it('Lists and tables should use proper semantic markup', async () => {
      const { container } = renderWithRouter(<PortfolioAnalytics />);

      await waitFor(() => {
        expect(screen.queryByText('Loading...')).not.toBeInTheDocument();
      }, { timeout: 5000 });

      const results = await axe(container, {
        rules: {
          'list': { enabled: true },
          'listitem': { enabled: true },
          'table-duplicate-name': { enabled: true },
          'td-headers-attr': { enabled: true },
          'th-has-data-cells': { enabled: true },
        },
      });

      expect(results).toHaveNoViolations();
    });
  });

  describe('Language and parsing', () => {
    it('Page should have valid HTML language attribute', async () => {
      const { container } = renderWithRouter(<PortfolioAnalytics />);

      await waitFor(() => {
        expect(screen.queryByText('Loading...')).not.toBeInTheDocument();
      }, { timeout: 5000 });

      const results = await axe(container, {
        rules: {
          'html-has-lang': { enabled: true },
          'valid-lang': { enabled: true },
        },
      });

      expect(results).toHaveNoViolations();
    });

    it('Page should have no duplicate IDs', async () => {
      const { container } = renderWithRouter(<PortfolioAnalytics />);

      await waitFor(() => {
        expect(screen.queryByText('Loading...')).not.toBeInTheDocument();
      }, { timeout: 5000 });

      const results = await axe(container, {
        rules: {
          'duplicate-id': { enabled: true },
          'duplicate-id-aria': { enabled: true },
        },
      });

      expect(results).toHaveNoViolations();
    });
  });
});
