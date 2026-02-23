// ============================================================================
// Color Distance Calculation using CIELAB Color Space
// Implements Delta E (CIE76) for perceptually accurate color comparison
// ============================================================================

/**
 * Represents a color in RGB color space
 */
interface RGB {
  r: number; // 0-255
  g: number; // 0-255
  b: number; // 0-255
}

/**
 * Represents a color in XYZ color space (intermediate step to LAB)
 */
interface XYZ {
  x: number;
  y: number;
  z: number;
}

/**
 * Represents a color in LAB color space (perceptually uniform)
 */
interface LAB {
  l: number; // Lightness (0-100)
  a: number; // Green to Red (-128 to 127)
  b: number; // Blue to Yellow (-128 to 127)
}

/**
 * Converts hex color string to RGB object
 * @param hex - Hex color string (e.g., "#3b82f6" or "3b82f6")
 * @returns RGB object with values 0-255
 */
export function hexToRgb(hex: string): RGB {
  // Remove # if present
  const cleanHex = hex.replace('#', '');

  const r = parseInt(cleanHex.substring(0, 2), 16);
  const g = parseInt(cleanHex.substring(2, 4), 16);
  const b = parseInt(cleanHex.substring(4, 6), 16);

  return { r, g, b };
}

/**
 * Converts RGB to XYZ color space (using sRGB D65 white point)
 * @param rgb - RGB color object
 * @returns XYZ color object
 */
function rgbToXyz(rgb: RGB): XYZ {
  // Normalize RGB values to 0-1
  let r = rgb.r / 255;
  let g = rgb.g / 255;
  let b = rgb.b / 255;

  // Apply sRGB gamma correction
  r = r > 0.04045 ? Math.pow((r + 0.055) / 1.055, 2.4) : r / 12.92;
  g = g > 0.04045 ? Math.pow((g + 0.055) / 1.055, 2.4) : g / 12.92;
  b = b > 0.04045 ? Math.pow((b + 0.055) / 1.055, 2.4) : b / 12.92;

  // Scale to 0-100 range
  r *= 100;
  g *= 100;
  b *= 100;

  // Convert to XYZ using sRGB D65 transformation matrix
  const x = r * 0.4124564 + g * 0.3575761 + b * 0.1804375;
  const y = r * 0.2126729 + g * 0.7151522 + b * 0.0721750;
  const z = r * 0.0193339 + g * 0.1191920 + b * 0.9503041;

  return { x, y, z };
}

/**
 * Helper function for LAB conversion
 * @param t - XYZ component value
 * @returns Transformed value for LAB conversion
 */
function labHelper(t: number): number {
  const delta = 6 / 29;
  return t > delta ** 3
    ? Math.cbrt(t)
    : t / (3 * delta ** 2) + 4 / 29;
}

/**
 * Converts XYZ to LAB color space (using D65 illuminant)
 * @param xyz - XYZ color object
 * @returns LAB color object
 */
function xyzToLab(xyz: XYZ): LAB {
  // D65 illuminant reference white point
  const xn = 95.047;
  const yn = 100.000;
  const zn = 108.883;

  // Normalize by reference white
  const x = labHelper(xyz.x / xn);
  const y = labHelper(xyz.y / yn);
  const z = labHelper(xyz.z / zn);

  const l = 116 * y - 16;
  const a = 500 * (x - y);
  const b = 200 * (y - z);

  return { l, a, b };
}

/**
 * Converts hex color to LAB color space
 * @param hex - Hex color string
 * @returns LAB color object
 */
export function hexToLab(hex: string): LAB {
  const rgb = hexToRgb(hex);
  const xyz = rgbToXyz(rgb);
  return xyzToLab(xyz);
}

/**
 * Calculates Delta E (CIE76) distance between two LAB colors
 * Delta E < 1: Not perceptible by human eyes
 * Delta E 1-2: Perceptible through close observation
 * Delta E 2-10: Perceptible at a glance
 * Delta E 11-49: Colors are more similar than opposite
 * Delta E > 50: Colors are very different
 *
 * @param lab1 - First LAB color
 * @param lab2 - Second LAB color
 * @returns Delta E distance (0-100+, higher = more different)
 */
export function deltaE(lab1: LAB, lab2: LAB): number {
  const deltaL = lab1.l - lab2.l;
  const deltaA = lab1.a - lab2.a;
  const deltaB = lab1.b - lab2.b;

  return Math.sqrt(deltaL ** 2 + deltaA ** 2 + deltaB ** 2);
}

/**
 * Calculates color distance between two hex colors
 * @param hex1 - First hex color
 * @param hex2 - Second hex color
 * @returns Delta E distance (higher = more different)
 */
export function colorDistance(hex1: string, hex2: string): number {
  const lab1 = hexToLab(hex1);
  const lab2 = hexToLab(hex2);
  return deltaE(lab1, lab2);
}

/**
 * Finds the most distinct color from a list of available colors
 * compared to a set of existing colors.
 *
 * Strategy: For each available color, calculate the minimum distance
 * to any existing color. Choose the available color with the maximum
 * minimum distance (i.e., farthest from its nearest neighbor).
 *
 * @param availableColors - Array of hex colors to choose from
 * @param existingColors - Array of hex colors already in use
 * @returns Most distinct hex color from availableColors, or first color if no existing colors
 */
export function findMostDistinctColor(
  availableColors: string[],
  existingColors: string[]
): string {
  // If no existing colors, return first available color
  if (existingColors.length === 0) {
    return availableColors[0];
  }

  let maxMinDistance = -1;
  let mostDistinctColor = availableColors[0];

  // For each available color, find minimum distance to existing colors
  for (const availableColor of availableColors) {
    let minDistance = Infinity;

    for (const existingColor of existingColors) {
      const distance = colorDistance(availableColor, existingColor);
      minDistance = Math.min(minDistance, distance);
    }

    // Choose the color with the largest minimum distance
    if (minDistance > maxMinDistance) {
      maxMinDistance = minDistance;
      mostDistinctColor = availableColor;
    }
  }

  return mostDistinctColor;
}
