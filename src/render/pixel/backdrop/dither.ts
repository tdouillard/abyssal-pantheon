// Bayer 4x4 ordered-dither thresholds, shared by the colour reduction and the light rays.
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const SIZE = 4;
const LEVELS = 16;

/** Threshold in (0, 1) for a pixel: a coverage v lights the pixel where v exceeds it. */
export function bayerLevel(x: number, y: number): number {
  return ((BAYER[(x % SIZE) + (y % SIZE) * SIZE] ?? 0) + 0.5) / LEVELS;
}
