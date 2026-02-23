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
 * - Green: IRR >= target
 * - Yellow: IRR near target (within 2% below)
 * - Red: IRR < target - 2%
 */
function getIRRColor(irr: number, targetIRR: number): string {
  const targetPercent = targetIRR * 100;
  const diff = irr - targetPercent;

  if (diff >= 0) {
    // Above target: shades of green (darker = better)
    const intensity = Math.min(diff / 10, 1); // Normalize to 0-1
    const greenValue = Math.round(155 + intensity * 100); // 155-255
    return `rgb(0, ${greenValue}, 0)`;
  } else if (diff >= -2) {
    // Within 2% below target: yellow/orange
    const intensity = (diff + 2) / 2; // 0 at -2%, 1 at 0%
    const red = 255;
    const green = Math.round(200 + intensity * 55); // 200-255
    return `rgb(${red}, ${green}, 0)`;
  } else {
    // More than 2% below target: shades of red (darker = worse)
    const intensity = Math.min(Math.abs(diff + 2) / 10, 1); // Normalize to 0-1
    const redValue = Math.round(255 - intensity * 100); // 255-155
    return `rgb(${redValue}, 0, 0)`;
  }
}

/**
 * Determine if text should be white or black based on background color
 */
function getTextColor(backgroundColor: string): string {
  // Extract RGB values from rgb(r, g, b) string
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
      <div className="mt-4 space-y-2">
        {/* Color scale */}
        <div className="flex items-center gap-2 text-xs sm:text-sm">
          <span className="text-gray-600 font-medium">IRR Scale:</span>
          <div className="flex-1 h-6 rounded flex items-center justify-between px-2"
            style={{
              background: `linear-gradient(to right,
                ${getIRRColor(targetIRR * 100 - 5, targetIRR)},
                ${getIRRColor(targetIRR * 100 - 2, targetIRR)},
                ${getIRRColor(targetIRR * 100, targetIRR)},
                ${getIRRColor(targetIRR * 100 + 5, targetIRR)})`
            }}
          >
            <span className="text-white text-xs font-semibold drop-shadow">Low</span>
            <span className="text-white text-xs font-semibold drop-shadow">Target</span>
            <span className="text-xs font-semibold drop-shadow">High</span>
          </div>
        </div>

        {/* Legend items */}
        <div className="flex flex-wrap gap-4 text-xs text-gray-600">
          <div className="flex items-center gap-1">
            <div className="w-4 h-4 rounded" style={{ backgroundColor: getIRRColor(targetIRR * 100 + 5, targetIRR) }} />
            <span>Above target</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-4 h-4 rounded" style={{ backgroundColor: getIRRColor(targetIRR * 100 - 1, targetIRR) }} />
            <span>Near target</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-4 h-4 rounded" style={{ backgroundColor: getIRRColor(targetIRR * 100 - 5, targetIRR) }} />
            <span>Below target</span>
          </div>
          {baseCDR !== undefined && baseCPR !== undefined && (
            <div className="flex items-center gap-1">
              <div className="w-4 h-4 rounded border-2 border-black" />
              <span>Base case ({baseCDR}% CDR, {baseCPR}% CPR)</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
