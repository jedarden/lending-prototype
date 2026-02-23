// ============================================================================
// Sensitivity Heatmap Component
// 7x7 grid showing IRR at different CDR/CPR combinations
// ============================================================================

import { useSensitivityGrid, getCDRAxis, getCPRAxis, type SensitivityGridParams } from '@/hooks/useSensitivityGrid';
import { InfoTooltip } from '../ui/InfoTooltip';

export interface SensitivityHeatmapProps {
  /** Heatmap calculation parameters */
  params: SensitivityGridParams;
  /** Target IRR for color scaling (as decimal, e.g., 0.10 for 10%) */
  targetIRR?: number;
  /** Optional base CDR to highlight (%) */
  baseCDR?: number;
  /** Optional base CPR to highlight (%) */
  baseCPR?: number;
  /** Optional CSS class name */
  className?: string;
}

/**
 * Get color for IRR cell based on distance from target
 *
 * Color scale:
 * - Dark red (#991b1b): Negative IRR
 * - Red (#ef4444): IRR < target - 2%
 * - Yellow (#fbbf24): IRR within 2% of target
 * - Green (#22c55e): IRR > target
 */
function getIRRColor(irr: number, targetIRR: number): string {
  const targetPercent = targetIRR * 100;

  // Dark red for negative IRR
  if (irr < 0) {
    return '#991b1b';
  }

  const diff = irr - targetPercent;

  if (diff > 0) {
    // Above target: green
    return '#22c55e';
  } else if (diff >= -2) {
    // Within 2% below target: yellow
    return '#fbbf24';
  } else {
    // More than 2% below target: red
    return '#ef4444';
  }
}

/**
 * Convert hex color to RGB values
 */
function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result
    ? {
        r: parseInt(result[1], 16),
        g: parseInt(result[2], 16),
        b: parseInt(result[3], 16),
      }
    : null;
}

/**
 * Determine if text should be white or black based on background color
 */
function getTextColor(backgroundColor: string): string {
  // Handle hex colors
  if (backgroundColor.startsWith('#')) {
    const rgb = hexToRgb(backgroundColor);
    if (!rgb) return '#ffffff';

    // Calculate relative luminance
    const luminance = (0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b) / 255;

    // Use white text on dark backgrounds, black on light
    return luminance > 0.5 ? '#000000' : '#ffffff';
  }

  // Handle rgb(r, g, b) format (legacy)
  const match = backgroundColor.match(/rgb\((\d+),\s*(\d+),\s*(\d+)\)/);
  if (!match) return '#ffffff';

  const r = parseInt(match[1]);
  const g = parseInt(match[2]);
  const b = parseInt(match[3]);

  // Calculate relative luminance
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;

  // Use white text on dark backgrounds, black on light
  return luminance > 0.5 ? '#000000' : '#ffffff';
}

/**
 * SensitivityHeatmap - 7x7 grid showing IRR sensitivity to CDR/CPR
 *
 * Features:
 * - Color-coded cells (green = above target, red = below)
 * - Highlights base case if provided
 * - Tooltips showing exact values
 * - Responsive design
 */
export function SensitivityHeatmap({
  params,
  targetIRR = 0.10,
  baseCDR,
  baseCPR,
  className = '',
}: SensitivityHeatmapProps) {
  const grid = useSensitivityGrid(params);
  const cdrAxis = getCDRAxis();
  const cprAxis = getCPRAxis();

  // Find min/max IRR for legend
  const allIRRs = grid.flat().map(cell => cell.irr);
  const minIRR = Math.min(...allIRRs);
  const maxIRR = Math.max(...allIRRs);

  return (
    <div className={`bg-white rounded-lg shadow p-4 sm:p-6 ${className}`}>
      {/* Header */}
      <div className="mb-4">
        <h2 className="text-base sm:text-lg font-semibold flex items-center gap-2">
          IRR Sensitivity Heatmap
          <InfoTooltip content="IRR at different CDR/CPR combinations. Green = above target, red = below target. Shows break-even points and stress scenarios." />
        </h2>
        <p className="text-sm text-gray-600 mt-1">
          Target IRR: {(targetIRR * 100).toFixed(1)}% | Range: {minIRR.toFixed(1)}% to {maxIRR.toFixed(1)}%
        </p>
      </div>

      {/* Heatmap Grid */}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-xs sm:text-sm">
          <thead>
            <tr>
              {/* Corner cell with labels */}
              <th className="px-2 py-2 text-left font-medium text-gray-700 bg-gray-100 border border-gray-300">
                <div className="flex flex-col items-start">
                  <span className="text-xs text-gray-500">CDR ↓</span>
                  <span className="text-xs text-gray-500">CPR →</span>
                </div>
              </th>
              {/* CPR column headers */}
              {cprAxis.map((cpr) => (
                <th
                  key={cpr}
                  className="px-2 py-2 text-center font-medium text-gray-700 bg-gray-100 border border-gray-300 min-w-[60px]"
                >
                  {cpr}%
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {cdrAxis.map((cdr, cdrIndex) => (
              <tr key={cdr}>
                {/* CDR row header */}
                <td className="px-2 py-2 font-medium text-gray-700 bg-gray-100 border border-gray-300 text-center">
                  {cdr}%
                </td>
                {/* IRR cells */}
                {cprAxis.map((cpr, cprIndex) => {
                  const cell = grid[cdrIndex][cprIndex];
                  const backgroundColor = getIRRColor(cell.irr, targetIRR);
                  const textColor = getTextColor(backgroundColor);
                  const isBase = baseCDR === cdr && baseCPR === cpr;

                  return (
                    <td
                      key={cpr}
                      className={`px-1 py-2 text-center border border-gray-300 relative ${
                        isBase ? 'ring-2 ring-inset ring-black' : ''
                      }`}
                      style={{ backgroundColor }}
                      title={`CDR: ${cdr}%, CPR: ${cpr}%, IRR: ${cell.irr.toFixed(2)}%`}
                    >
                      <div
                        className="font-semibold"
                        style={{ color: textColor }}
                      >
                        {cell.irr.toFixed(1)}
                      </div>
                      {isBase && (
                        <div
                          className="absolute top-0.5 right-0.5 w-2 h-2 bg-black rounded-full"
                          title="Base case"
                        />
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Legend */}
      <div className="mt-4 space-y-3">
        <div className="text-sm font-medium text-gray-700">Color Legend:</div>

        {/* Legend items with exact colors */}
        <div className="flex flex-wrap gap-4 text-xs sm:text-sm text-gray-600">
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 rounded border border-gray-300" style={{ backgroundColor: '#22c55e' }} />
            <span>IRR &gt; target ({(targetIRR * 100).toFixed(1)}%)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 rounded border border-gray-300" style={{ backgroundColor: '#fbbf24' }} />
            <span>IRR within 2% of target</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 rounded border border-gray-300" style={{ backgroundColor: '#ef4444' }} />
            <span>IRR &lt; target - 2%</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 rounded border border-gray-300" style={{ backgroundColor: '#991b1b' }} />
            <span>Negative IRR</span>
          </div>
          {baseCDR !== undefined && baseCPR !== undefined && (
            <div className="flex items-center gap-2">
              <div className="w-5 h-5 rounded border-2 border-black bg-white" />
              <span>Base case ({baseCDR}% CDR, {baseCPR}% CPR)</span>
            </div>
          )}
        </div>

        {/* Additional info */}
        <div className="text-xs text-gray-500 mt-2">
          Hover over cells to see exact CDR/CPR values. Target IRR: {(targetIRR * 100).toFixed(1)}%
        </div>
      </div>
    </div>
  );
}
