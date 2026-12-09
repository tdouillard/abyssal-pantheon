// Pixel finishing: darker edges where parts overlap, an optional team rim light, and the outer outline.
import type { Rgb } from '../../utils/color';
import { toneOf, TONE } from './ramp';
import type { PixelBuffer } from './raster';

/** Depth gap (model units per scale) that counts as one part passing in front of another. */
const OVERLAP_DEPTH = 1.6;
const OVERLAP_DARKEN = 2;
const RIM_MIX = 0.6;
const OUTLINE_DARKEN = 0.42;
const OPAQUE = 255;

function neighbours(i: number, size: number): number[] {
  const out: number[] = [];
  const x = i % size;
  if (x > 0) out.push(i - 1);
  if (x < size - 1) out.push(i + 1);
  if (i >= size) out.push(i - size);
  if (i < size * size - size) out.push(i + size);
  return out;
}

function overlapEdges(buf: PixelBuffer, k: number): void {
  const n = buf.part.length;
  for (let i = 0; i < n; i++) {
    const part = buf.part[i] ?? -1;
    if (part < 0) continue;
    const depth = buf.depth[i] ?? 0;
    const behind = neighbours(i, buf.box.size).some((j) => {
      const other = buf.part[j] ?? -1;
      return other >= 0 && other !== part && (buf.depth[j] ?? 0) > depth + OVERLAP_DEPTH * k;
    });
    if (!behind) continue;
    const c = toneOf(buf.ramp[i] ?? 0, Math.max(TONE.Darkest, (buf.tone[i] ?? 0) - OVERLAP_DARKEN));
    buf.rgba.set(c, i * 4);
  }
}

/** Team-coloured light on the silhouette's right edge (the side away from the key light). */
function rimLight(buf: PixelBuffer, rim: Rgb): void {
  const size = buf.box.size;
  for (let i = 0; i < buf.part.length; i++) {
    if ((buf.part[i] ?? -1) < 0) continue;
    const x = i % size;
    const openRight = x === size - 1 || (buf.part[i + 1] ?? -1) < 0 || (buf.part[i - size + 1] ?? -1) < 0;
    if (!openRight) continue;
    for (let ch = 0; ch < 3; ch++) {
      const v = buf.rgba[i * 4 + ch] ?? 0;
      buf.rgba[i * 4 + ch] = v + ((rim[ch] ?? 0) - v) * RIM_MIX;
    }
  }
}

function outline(buf: PixelBuffer): void {
  const size = buf.box.size;
  for (let i = 0; i < buf.part.length; i++) {
    if ((buf.part[i] ?? -1) >= 0) continue;
    const j = neighbours(i, size).find((n) => (buf.part[n] ?? -1) >= 0);
    if (j === undefined) continue;
    const dark = toneOf(buf.ramp[j] ?? 0, TONE.Darkest).map((v) => v * OUTLINE_DARKEN);
    buf.rgba.set([dark[0] ?? 0, dark[1] ?? 0, dark[2] ?? 0, OPAQUE], i * 4);
  }
}

/** Runs the finishing passes in place. `rim` is null when the team rim light is off. */
export function finish(buf: PixelBuffer, k: number, rim: Rgb | null): void {
  overlapEdges(buf, k);
  if (rim) rimLight(buf, rim);
  outline(buf);
}
