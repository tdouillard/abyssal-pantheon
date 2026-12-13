// Shared pixel-painting kit for the hub and boss arenas: masks from canvas paths, mask shading with light direction,
// dark local outlines, dithered gradients and seeded noise. Paint shapes as masks, then shade them; never use soft alpha.
import { hexToRgb, mixHex, type Rgb } from '../../utils/color';

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5] as const;
const BAYER_SIDE = 4;
const BAYER_LEVELS = 16;
const ALPHA_CUT = 128;
const CHANNELS = 4;
const HAZE_STEPS = 4;
/** Edges whose outward normal points at least this much toward the light get the rim colour. */
const RIM_FACING = 0.2;

/** Bayer 4x4 threshold in [0, 1) at (x, y). */
export function bayer(x: number, y: number): number {
  const col = ((x % BAYER_SIDE) + BAYER_SIDE) % BAYER_SIDE;
  const row = ((y % BAYER_SIDE) + BAYER_SIDE) % BAYER_SIDE;
  return (BAYER[row * BAYER_SIDE + col] ?? 0) / BAYER_LEVELS;
}

/** Picks a if the dither threshold at (x, y) is above t (t = 0 gives all a, t = 1 gives all b). */
export function ditherPick<T>(x: number, y: number, t: number, a: T, b: T): T {
  return bayer(x, y) < t ? b : a;
}

/** Seeded hash noise in [0, 1) for integer coordinates (stable texture without an RNG stream). */
export function noise(x: number, y: number, seed = 0): number {
  let h = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** A boolean pixel mask with an offset, built from canvas path drawing. */
export class Mask {
  constructor(
    readonly x: number,
    readonly y: number,
    readonly width: number,
    readonly height: number,
    readonly bits: Uint8Array,
  ) {}

  /** Draws with any canvas path calls (fill in any colour) inside a box at (x, y); opaque pixels become the mask. */
  static draw(x: number, y: number, width: number, height: number, paint: (ctx: CanvasRenderingContext2D) => void): Mask {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) throw new Error('2D canvas context is unavailable for a mask');
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#ffffff';
    ctx.translate(-x, -y);
    paint(ctx);
    const data = ctx.getImageData(0, 0, width, height).data;
    const bits = new Uint8Array(width * height);
    for (let i = 0; i < bits.length; i++) bits[i] = (data[i * CHANNELS + 3] ?? 0) >= ALPHA_CUT ? 1 : 0;
    return new Mask(x, y, width, height, bits);
  }

  /** True when the absolute pixel (ax, ay) is inside the mask. */
  has(ax: number, ay: number): boolean {
    const lx = ax - this.x;
    const ly = ay - this.y;
    if (lx < 0 || ly < 0 || lx >= this.width || ly >= this.height) return false;
    return this.bits[ly * this.width + lx] === 1;
  }

  /** Calls fn for every absolute pixel inside the mask. */
  each(fn: (ax: number, ay: number) => void): void {
    for (let ly = 0; ly < this.height; ly++) {
      for (let lx = 0; lx < this.width; lx++) if (this.bits[ly * this.width + lx] === 1) fn(this.x + lx, this.y + ly);
    }
  }
}

/** Direction the light comes from (unit steps, e.g. { dx: -1, dy: -1 } for upper-left). */
export interface LightDir {
  readonly dx: number;
  readonly dy: number;
}

/** How a mask is shaded: a dark-to-light ramp (3 to 6 colours) and how far light and shadow reach in pixels. */
export interface ShadeStyle {
  readonly ramp: readonly string[];
  readonly light: LightDir;
  /** Pixels from the lit edge that get the lit tones (default 3). */
  readonly litDepth?: number;
  /** Pixels from the shadow edge that get the shadow tones (default 5). */
  readonly shadeDepth?: number;
  /** Adds speckle texture: 0 none, 1 strong (default 0.15). */
  readonly grain?: number;
  /** Seed for the grain. */
  readonly seed?: number;
}

const MAX_PROBE = 8;

function stepsInside(mask: Mask, x: number, y: number, dx: number, dy: number, limit: number): number {
  for (let k = 1; k <= limit; k++) if (!mask.has(x + dx * k, y + dy * k)) return k;
  return limit + 1;
}

/** Ramp index (float) for a pixel from its distance to the lit edge and to the shadow edge. */
function toneAt(mask: Mask, x: number, y: number, style: ShadeStyle): number {
  const top = style.ramp.length - 1;
  const lit = stepsInside(mask, x, y, style.light.dx, style.light.dy, MAX_PROBE);
  const dark = stepsInside(mask, x, y, -style.light.dx, -style.light.dy, MAX_PROBE);
  const litDepth = style.litDepth ?? 3;
  const shadeDepth = style.shadeDepth ?? 5;
  const body = Math.max(1, top - 2);
  if (lit <= 1) return top;
  if (lit <= litDepth) return body + 1 - (lit - 1) / litDepth;
  if (dark <= shadeDepth) return Math.max(0, body - 1 - (shadeDepth - dark) / shadeDepth);
  return body;
}

/** Shades every mask pixel with the ramp: rim on edges facing the light, shadow toward the far edges, dithered steps. */
export function shadeMask(ctx: CanvasRenderingContext2D, mask: Mask, style: ShadeStyle): void {
  const grain = style.grain ?? 0.15;
  const seed = style.seed ?? 0;
  const last = style.ramp.length - 1;
  mask.each((x, y) => {
    const tone = toneAt(mask, x, y, style) + (noise(x, y, seed) - 0.5) * grain * 2;
    const base = Math.max(0, Math.min(last, Math.floor(tone)));
    const frac = tone - Math.floor(tone);
    const index = Math.min(last, ditherPick(x, y, frac, base, base + 1));
    ctx.fillStyle = style.ramp[index] ?? style.ramp[0] ?? '#000000';
    ctx.fillRect(x, y, 1, 1);
  });
}

/** Chamfer distance (in pixels) from every mask pixel to the nearest outside pixel; 0 outside. */
export function distanceField(mask: Mask): Float32Array {
  const { width: w, height: h } = mask;
  const far = w + h;
  const dist = new Float32Array(w * h);
  for (let i = 0; i < dist.length; i++) dist[i] = mask.bits[i] === 1 ? far : 0;
  const at = (x: number, y: number): number => (x < 0 || y < 0 || x >= w || y >= h ? 0 : (dist[y * w + x] ?? 0));
  const relax = (x: number, y: number, sx: number, sy: number): void => {
    const i = y * w + x;
    const cur = dist[i] ?? 0;
    if (cur === 0) return;
    const best = Math.min(cur, at(x - sx, y) + 1, at(x, y - sy) + 1, at(x - sx, y - sy) + Math.SQRT2, at(x + sx, y - sy) + Math.SQRT2);
    dist[i] = best;
  };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) relax(x, y, 1, 1);
  for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) relax(x, y, -1, -1);
  return dist;
}

/** How a large organic mass is lit: ramp dark to light, key light direction (x right, y down, z toward viewer) and a back rim. */
export interface VolumeStyle {
  readonly ramp: readonly string[];
  /** Key light direction, e.g. { x: -0.5, y: -0.7, z: 0.5 } for upper-left front light. */
  readonly light: { readonly x: number; readonly y: number; readonly z: number };
  /** Pixels over which the surface rounds off from the edge (bigger = rounder, flatter centre). Default 10. */
  readonly roundness?: number;
  /** Ambient floor 0..1 (default 0.15). */
  readonly ambient?: number;
  /** Optional backlight rim colour, drawn on edge pixels (distance < rimWidth) whose normal faces away from the viewer's key light. */
  readonly rim?: string;
  readonly rimWidth?: number;
  /** Grain 0..1 (default 0.12) and seed. */
  readonly grain?: number;
  readonly seed?: number;
}

/**
 * Volumetric shading for big organic shapes (tentacles, coils, bodies, cliffs): the mask's distance field is treated as a
 * height map (a rounded pillow), normals come from its gradient, and Lambert light picks a ramp tone with ordered dither.
 */
export function shadeVolume(ctx: CanvasRenderingContext2D, mask: Mask, style: VolumeStyle): void {
  const dist = distanceField(mask);
  const { width: w, height: h } = mask;
  const round = style.roundness ?? 10;
  const ambient = style.ambient ?? 0.15;
  const grain = style.grain ?? 0.12;
  const len = Math.hypot(style.light.x, style.light.y, style.light.z) || 1;
  const lx = style.light.x / len;
  const ly = style.light.y / len;
  const lz = style.light.z / len;
  const height = (x: number, y: number): number => {
    const d = x < 0 || y < 0 || x >= w || y >= h ? 0 : (dist[y * w + x] ?? 0);
    const t = Math.min(1, d / round);
    return Math.sqrt(1 - (1 - t) * (1 - t)) * round;
  };
  const last = style.ramp.length - 1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (mask.bits[y * w + x] !== 1) continue;
      const nx = height(x - 1, y) - height(x + 1, y);
      const ny = height(x, y - 1) - height(x, y + 1);
      const nz = 2;
      const nl = Math.hypot(nx, ny, nz);
      const lambert = Math.max(0, (nx * lx + ny * ly + nz * lz) / nl);
      const ax = mask.x + x;
      const ay = mask.y + y;
      const edge = dist[y * w + x] ?? 0;
      const flat = Math.hypot(nx, ny) || 1;
      const facing = (nx * lx + ny * ly) / (flat * (Math.hypot(lx, ly) || 1));
      if (style.rim && edge <= (style.rimWidth ?? 1.5) && facing > RIM_FACING && ditherPick(ax, ay, Math.min(1, (facing - RIM_FACING) * 3), false, true)) {
        ctx.fillStyle = style.rim;
        ctx.fillRect(ax, ay, 1, 1);
        continue;
      }
      const tone = (ambient + (1 - ambient) * lambert) * last + (noise(ax, ay, style.seed ?? 0) - 0.5) * grain * 2;
      const lo = Math.max(0, Math.min(last, Math.floor(tone)));
      const index = Math.min(last, ditherPick(ax, ay, tone - Math.floor(tone), lo, lo + 1));
      ctx.fillStyle = style.ramp[index] ?? style.ramp[0] ?? '#000000';
      ctx.fillRect(ax, ay, 1, 1);
    }
  }
}

/** 1 px outline just outside the mask in a dark local colour (pass the darkest ramp tone, not black). */
export function outlineMask(ctx: CanvasRenderingContext2D, mask: Mask, colour: string): void {
  ctx.fillStyle = colour;
  for (let ly = -1; ly <= mask.height; ly++) {
    for (let lx = -1; lx <= mask.width; lx++) {
      const x = mask.x + lx;
      const y = mask.y + ly;
      if (mask.has(x, y)) continue;
      if (mask.has(x - 1, y) || mask.has(x + 1, y) || mask.has(x, y - 1) || mask.has(x, y + 1)) ctx.fillRect(x, y, 1, 1);
    }
  }
}

/** Vertical dithered gradient through colour stops (0..1 positions) over a box. */
export function ditherGradient(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, stops: ReadonlyArray<readonly [number, string]>): void {
  for (let row = 0; row < h; row++) {
    const t = h <= 1 ? 0 : row / (h - 1);
    let i = 0;
    while (i < stops.length - 2 && t > (stops[i + 1]?.[0] ?? 1)) i++;
    const [p0, c0] = stops[i] ?? [0, '#000000'];
    const [p1, c1] = stops[i + 1] ?? [1, c0];
    const local = p1 > p0 ? (t - p0) / (p1 - p0) : 0;
    const steps = 4;
    const level = local * steps;
    const lo = Math.floor(level);
    const a = mixHex(c0, c1, lo / steps);
    const b = mixHex(c0, c1, Math.min(steps, lo + 1) / steps);
    for (let col = 0; col < w; col++) {
      ctx.fillStyle = ditherPick(x + col, y + row, level - lo, a, b);
      ctx.fillRect(x + col, y + row, 1, 1);
    }
  }
}

/** Mixes every opaque pixel in a box toward a colour by t (0..1) with ordered dither: haze, fog and depth fades. */
export function hazeBox(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, colour: string, t: (px: number, py: number) => number): void {
  const image = ctx.getImageData(x, y, w, h);
  const data = image.data;
  const target: Rgb = hexToRgb(colour);
  for (let row = 0; row < h; row++) {
    for (let col = 0; col < w; col++) {
      const i = (row * w + col) * CHANNELS;
      if ((data[i + 3] ?? 0) < ALPHA_CUT) continue;
      const level = Math.max(0, Math.min(1, t(x + col, y + row))) * HAZE_STEPS;
      const lo = Math.floor(level);
      const k = Math.min(HAZE_STEPS, lo + (bayer(x + col, y + row) < level - lo ? 1 : 0)) / HAZE_STEPS;
      if (k === 0) continue;
      data[i] = (data[i] ?? 0) + (target[0] - (data[i] ?? 0)) * k;
      data[i + 1] = (data[i + 1] ?? 0) + (target[1] - (data[i + 1] ?? 0)) * k;
      data[i + 2] = (data[i + 2] ?? 0) + (target[2] - (data[i + 2] ?? 0)) * k;
    }
  }
  ctx.putImageData(image, x, y);
}

/** Plots one pixel. */
export function dot(ctx: CanvasRenderingContext2D, x: number, y: number, colour: string): void {
  ctx.fillStyle = colour;
  ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
}

/** A soft dithered glow disc (no alpha): pixels near the centre get the hot colour, outer ones the deep colour, sparse at the rim. */
export function ditherGlow(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, ramp: readonly [string, string, string], strength = 1): void {
  for (let y = Math.floor(cy - r); y <= cy + r; y++) {
    for (let x = Math.floor(cx - r); x <= cx + r; x++) {
      const d = Math.hypot(x - cx, y - cy) / r;
      if (d > 1) continue;
      const fall = (1 - d) * strength;
      if (bayer(x, y) >= fall) continue;
      ctx.fillStyle = fall > 0.75 ? ramp[2] : fall > 0.4 ? ramp[1] : ramp[0];
      ctx.fillRect(x, y, 1, 1);
    }
  }
}
