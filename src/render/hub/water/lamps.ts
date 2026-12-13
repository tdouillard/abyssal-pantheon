// Finds the warm lamp and window lights on the quay row once per mood, so the water can streak them.
import type { HubPalette } from '../types';
import { LAMP, WARM, WATER_TOP, WATER_WIDTH } from './tuning';

const CHANNELS = 4;

/** Horizontal centre of one warm light on the quay. */
export interface LampSpot {
  readonly x: number;
}

/** Centres of the warm bright runs on the scan row above the waterline (at most LAMP.maxCount). */
export function scanLamps(upper: HTMLCanvasElement): readonly LampSpot[] {
  const ctx = upper.getContext('2d');
  if (!ctx) return [];
  const data = ctx.getImageData(0, WATER_TOP - LAMP.scanOffset, WATER_WIDTH, 1).data;
  const spots: LampSpot[] = [];
  let runStart = -1;
  for (let x = 0; x <= WATER_WIDTH; x++) {
    const warm = x < WATER_WIDTH && isWarm(data, x * CHANNELS, data.length);
    if (warm && runStart < 0) runStart = x;
    if (!warm && runStart >= 0) {
      spots.push({ x: Math.round((runStart + x - 1) / 2) });
      runStart = -1;
    }
  }
  return spots.slice(0, LAMP.maxCount);
}

/** The colour streaked under a lamp at depth d: hot core near the surface, deeper tones lower down. */
export function lampColour(palette: HubPalette, d: number): string {
  if (d < 0.06) return palette.lamp[2];
  return d < 0.14 ? palette.lamp[1] : palette.lamp[0];
}

function isWarm(data: Uint8ClampedArray, i: number, length: number): boolean {
  if (i + CHANNELS > length) return false;
  const r = data[i] ?? 0;
  const g = data[i + 1] ?? 0;
  const b = data[i + 2] ?? 0;
  return r >= WARM.minRed && g >= WARM.minGreen && r - b >= WARM.minWarmth;
}
