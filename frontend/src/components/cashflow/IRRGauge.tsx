import { useState } from 'react';
import { formatIRR, getIRRStatus } from '@/lib/calculations/irr';

export interface IRRGaugeProps {
  /** IRR value as decimal (e.g., 0.10 for 10%) */
  irr: number;
  /** Target IRR as decimal (default: 0.10 for 10%) */
  target?: number;
  /** Optional CSS class name */
  className?: string;
}

/**
 * Get the fill color for the gauge arc based on IRR value
 * - Red: IRR < target - 2% (significantly below target)
 * - Yellow: Near target (within 2% below or up to target)
 * - Green: IRR >= target
 */
function getGaugeArcColor(irr: number, target: number): string {
  const threshold = target - 0.02; // target - 2%

  if (irr >= target) {
    return '#22c55e'; // green-500
  } else if (irr >= threshold) {
    return '#eab308'; // yellow-500
  } else {
    return '#ef4444'; // red-500
  }
}

/**
 * Get text color class based on IRR status
 */
function getStatusColorClass(irr: number, target: number): string {
  const threshold = target - 0.02; // target - 2%

  if (irr >= target) {
    return 'text-green-600';
  } else if (irr >= threshold) {
    return 'text-yellow-600';
  } else {
    return 'text-red-600';
  }
}

/**
 * IRRGauge - Semi-circular SVG gauge for displaying IRR performance
 *
 * Design:
 * - Arc spans from -10% to +30% IRR
 * - Colors indicate performance: red (<target-2%), yellow (near), green (>=target)
 * - Target marker shown on arc
 * - Large IRR value displayed in center
 * - Status text below the gauge
 */
export function IRRGauge({ irr, target = 0.10, className = '' }: IRRGaugeProps) {
  const [showDataView, setShowDataView] = useState(false);

  // Gauge dimensions
  const size = 200;
  const strokeWidth = 20;
  const radius = (size - strokeWidth) / 2;
  const center = size / 2;

  // Arc range: -10% to +30% IRR (40% total range)
  const minIRR = -0.10;
  const maxIRR = 0.30;
  const irrRange = maxIRR - minIRR;

  // Semi-circle arc (180 degrees, from left to right)
  // Start angle: 180 degrees (left), End angle: 0 degrees (right)
  const startAngle = 180;
  const endAngle = 0;
  const arcAngle = startAngle - endAngle; // 180 degrees

  // Calculate position for IRR marker on arc
  // Clamp IRR to valid range
  const clampedIRR = Math.max(minIRR, Math.min(maxIRR, irr));
  const irrProgress = (clampedIRR - minIRR) / irrRange; // 0 to 1
  const irrAngle = startAngle - irrProgress * arcAngle; // Convert to angle

  // Calculate target marker position
  const targetProgress = (target - minIRR) / irrRange;
  const targetAngle = startAngle - targetProgress * arcAngle;

  // Helper to convert angle to coordinates
  const angleToCoords = (angle: number, r: number) => {
    const rad = (angle * Math.PI) / 180;
    return {
      x: center + r * Math.cos(rad),
      y: center - r * Math.sin(rad),
    };
  };

  // Arc path for background (full semi-circle)
  const bgArcStart = angleToCoords(startAngle, radius);
  const bgArcEnd = angleToCoords(endAngle, radius);
  const bgArcPath = `M ${bgArcStart.x} ${bgArcStart.y} A ${radius} ${radius} 0 0 1 ${bgArcEnd.x} ${bgArcEnd.y}`;

  // Progress arc path (from start to current IRR position)
  const progressArcEnd = angleToCoords(irrAngle, radius);
  const largeArcFlag = irrProgress > 0.5 ? 1 : 0;
  const progressArcPath = `M ${bgArcStart.x} ${bgArcStart.y} A ${radius} ${radius} 0 ${largeArcFlag} 1 ${progressArcEnd.x} ${progressArcEnd.y}`;

  // Target marker coordinates
  const targetCoords = angleToCoords(targetAngle, radius);
  const targetMarkerInner = angleToCoords(targetAngle, radius - strokeWidth / 2 - 5);
  const targetMarkerOuter = angleToCoords(targetAngle, radius + strokeWidth / 2 + 5);

  // Get colors and status
  const arcColor = getGaugeArcColor(irr, target);
  const statusColorClass = getStatusColorClass(irr, target);
  const status = getIRRStatus(irr, target);

  return (
    <div className={`card ${className}`}>
      <div className="flex flex-col items-center">
        {/* Gauge SVG */}
        <svg
          width={size}
          height={size / 2 + 10}
          viewBox={`0 0 ${size} ${size / 2 + 10}`}
          className="overflow-visible"
          role="img"
          aria-label={`IRR Gauge showing ${formatIRR(irr)} against target of ${formatIRR(target)}. Status: ${status}`}
        >
          <title>Internal Rate of Return Gauge</title>
          <desc>
            Semi-circular gauge displaying Internal Rate of Return (IRR).
            Current value: {formatIRR(irr)}.
            Target: {formatIRR(target)}.
            Status: {status}.
            Scale ranges from -10% to +30%.
          </desc>
          {/* Background arc (gray) */}
          <path
            d={bgArcPath}
            fill="none"
            stroke="#e5e7eb"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
          />

          {/* Progress arc (colored based on IRR) */}
          <path
            d={progressArcPath}
            fill="none"
            stroke={arcColor}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            style={{
              transition: 'stroke-dashoffset 0.5s ease-out, stroke 0.3s ease',
            }}
          />

          {/* Target marker */}
          <line
            x1={targetMarkerInner.x}
            y1={targetMarkerInner.y}
            x2={targetMarkerOuter.x}
            y2={targetMarkerOuter.y}
            stroke="#6b7280"
            strokeWidth={2}
            strokeLinecap="round"
          />

          {/* Target label */}
          <text
            x={targetCoords.x}
            y={targetCoords.y + 35}
            textAnchor="middle"
            fontSize="10"
            fill="#6b7280"
            fontWeight="500"
          >
            Target
          </text>

          {/* IRR value in center */}
          <text
            x={center}
            y={center - 15}
            textAnchor="middle"
            fontSize="28"
            fontWeight="bold"
            fill={arcColor}
            style={{ transition: 'fill 0.3s ease' }}
          >
            {formatIRR(irr)}
          </text>

          {/* Min/Max labels */}
          <text
            x={bgArcStart.x}
            y={bgArcStart.y + 20}
            textAnchor="start"
            fontSize="10"
            fill="#9ca3af"
          >
            -10%
          </text>
          <text
            x={bgArcEnd.x}
            y={bgArcEnd.y + 20}
            textAnchor="end"
            fontSize="10"
            fill="#9ca3af"
          >
            +30%
          </text>
        </svg>

        {/* Status text */}
        <p className={`text-sm font-medium ${statusColorClass} -mt-2`}>
          {status}
        </p>

        {/* Data View Toggle */}
        <div className="mt-4 w-full border-t pt-4">
          <button
            onClick={() => setShowDataView(!showDataView)}
            className="flex items-center gap-2 text-sm font-medium text-gray-700 hover:text-gray-900 transition-colors mx-auto"
            aria-expanded={showDataView}
            aria-controls="irr-gauge-data-view"
          >
            <svg
              className={`w-4 h-4 transition-transform ${showDataView ? 'rotate-90' : ''}`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
            {showDataView ? 'Hide' : 'Show'} Data View
          </button>

          {showDataView && (
            <div id="irr-gauge-data-view" className="mt-4">
              <dl className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <dt className="text-gray-600">Current IRR:</dt>
                  <dd className={`font-medium ${statusColorClass}`}>{formatIRR(irr)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-gray-600">Target IRR:</dt>
                  <dd className="font-medium text-gray-900">{formatIRR(target)}</dd>
                </div>
                <div className="flex justify-between border-t pt-2">
                  <dt className="text-gray-600">Difference:</dt>
                  <dd className={`font-medium ${(irr - target) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {(irr - target) >= 0 ? '+' : ''}{((irr - target) * 100).toFixed(2)}%
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-gray-600">Status:</dt>
                  <dd className={`font-medium ${statusColorClass}`}>{status}</dd>
                </div>
                <div className="flex justify-between border-t pt-2">
                  <dt className="text-gray-600">Scale Range:</dt>
                  <dd className="text-gray-900">-10% to +30%</dd>
                </div>
              </dl>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
