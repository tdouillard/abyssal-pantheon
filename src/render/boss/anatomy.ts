// Organic anatomy for boss painters: tapered ribbons along spines, volume-lit masses, and surface texture (scales, suckers, spots).
import { hazeBox, Mask, outlineMask, shadeVolume } from '../hub/kit';
import type { Point } from '../layout';
import { mod, scaleRows, smoothPath } from './shapes';
import type { Ctx2D } from './types';

const BOX_PAD = 4;
const RING_MIN_RADIUS = 1;
export const BACKLIT = { x: 0.2, y: -0.8, z: 0.35 } as const;
const VOLUME_ROUND = 8;
const VOLUME_AMBIENT = 0.1;
const VOLUME_GRAIN = 0.1;
const RIM_WIDTH = 2;

/** One sample of a ribbon: position, unit normal, width and its place along the spine (0 at the root). */
export interface Sample {
  readonly x: number;
  readonly y: number;
  readonly nx: number;
  readonly ny: number;
  readonly w: number;
  readonly u: number;
}

/** Samples a smoothed spine with normals; `width(u)` gives the ribbon width at each place along it. */
export function ribbonSamples(spine: readonly Point[], width: (u: number) => number): Sample[] {
  const path = smoothPath(spine);
  const last = Math.max(1, path.length - 1);
  return path.map((p, i) => {
    const a = path[Math.max(0, i - 1)] ?? p;
    const b = path[Math.min(last, i + 1)] ?? p;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    return { x: p.x, y: p.y, nx: -dy / len, ny: dx / len, w: width(i / last), u: i / last };
  });
}

/** Tapered width profile: `root` at the base, `tip` at the end, bulging toward the root (a muscular arm). */
export function taper(root: number, tip: number, bulge = 0.5): (u: number) => number {
  return (u) => tip + (root - tip) * Math.pow(1 - u, 0.8) * (0.6 + bulge * Math.sin(Math.PI * u) * 0.4);
}

/** The outline polygon of a ribbon: left edge forward, right edge back. */
export function ribbonPolygon(samples: readonly Sample[]): Point[] {
  const left = samples.map((s) => ({ x: s.x + (s.nx * s.w) / 2, y: s.y + (s.ny * s.w) / 2 }));
  const right = samples.map((s) => ({ x: s.x - (s.nx * s.w) / 2, y: s.y - (s.ny * s.w) / 2 })).reverse();
  return [...left, ...right];
}

/** Mask of a polygon, limited to its bounding box so volume shading stays cheap. */
export function polyMaskBox(points: readonly Point[], width: number, height: number): Mask {
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const x0 = Math.max(0, Math.floor(Math.min(...xs)) - BOX_PAD);
  const y0 = Math.max(0, Math.floor(Math.min(...ys)) - BOX_PAD);
  const x1 = Math.min(width, Math.ceil(Math.max(...xs)) + BOX_PAD);
  const y1 = Math.min(height, Math.ceil(Math.max(...ys)) + BOX_PAD);
  return Mask.draw(x0, y0, Math.max(1, x1 - x0), Math.max(1, y1 - y0), (c) => {
    c.beginPath();
    points.forEach((p, i) => (i === 0 ? c.moveTo(p.x, p.y) : c.lineTo(p.x, p.y)));
    c.closePath();
    c.fill();
  });
}

/** Mask of a ribbon (tapered limb, tail, feather). */
export function ribbonMask(samples: readonly Sample[], width: number, height: number): Mask {
  return polyMaskBox(ribbonPolygon(samples), width, height);
}

/** A mass to shade: ramp (dark to light), rim colour, outline colour and grain seed. */
export interface Hide {
  readonly ramp: readonly string[];
  readonly rim: string;
  readonly outline: string;
  readonly seed?: number;
  readonly roundness?: number;
  readonly light?: { readonly x: number; readonly y: number; readonly z: number };
}

/** Paints one volume: a darker outline outside (so it separates from whatever it overlaps), then Lambert shading with a backlit rim. */
export function volumePart(ctx: Ctx2D, mask: Mask, hide: Hide): void {
  outlineMask(ctx, mask, hide.outline);
  shadeVolume(ctx, mask, {
    ramp: hide.ramp,
    light: hide.light ?? BACKLIT,
    roundness: hide.roundness ?? VOLUME_ROUND,
    ambient: VOLUME_AMBIENT,
    rim: hide.rim,
    rimWidth: RIM_WIDTH,
    grain: VOLUME_GRAIN,
    seed: hide.seed ?? 0,
  });
}

/** Fogs everything already painted in a mask's box toward a colour (distant parts sink into the arena haze). */
export function fogMask(ctx: Ctx2D, mask: Mask, colour: string, strength: number): void {
  hazeBox(ctx, mask.x, mask.y, mask.width, mask.height, colour, () => strength);
}

/** Ring suckers along one side of a ribbon: dark ring of radius `r` with a light centre, every `every` samples. */
export function suckerRow(ctx: Ctx2D, samples: readonly Sample[], side: 1 | -1, every: number, r: number, dark: string, light: string): void {
  for (let i = 1; i < samples.length - 1; i += every) {
    const s = samples[i];
    if (!s || s.w < 2 * r + 2) continue;
    const off = (s.w / 2) * 0.55 * side;
    ring(ctx, Math.round(s.x + s.nx * off), Math.round(s.y + s.ny * off), r, dark, light);
  }
}

/** A ring of radius r (dark outline pixels) with a light centre pixel. */
export function ring(ctx: Ctx2D, cx: number, cy: number, r: number, dark: string, light: string): void {
  for (let dy = -r; dy <= r; dy++) {
    for (let dx = -r; dx <= r; dx++) {
      const d = Math.hypot(dx, dy);
      if (d > r || d < r - RING_MIN_RADIUS) continue;
      ctx.fillStyle = dark;
      ctx.fillRect(cx + dx, cy + dy, 1, 1);
    }
  }
  ctx.fillStyle = light;
  ctx.fillRect(cx, cy, 1, 1);
}

/** Staggered scale rows across a mask (re-exported with the anatomy textures). */
export function scales(ctx: Ctx2D, mask: Mask, cell: number, dark: string, light: string): void {
  scaleRows(ctx, mask, cell, dark, light);
}

/** Scattered blobs (chromatophore spots, barnacles): one- or two-pixel dots at random points inside a mask. */
export function blobsIn(ctx: Ctx2D, mask: Mask, rng: () => number, count: number, colours: readonly string[]): void {
  for (let i = 0; i < count; i++) {
    const x = mask.x + Math.floor(rng() * mask.width);
    const y = mask.y + Math.floor(rng() * mask.height);
    if (!mask.has(x, y)) continue;
    ctx.fillStyle = colours[Math.floor(rng() * colours.length)] ?? colours[0] ?? '#000000';
    ctx.fillRect(x, y, 1 + Math.floor(rng() * 2), 1 + Math.floor(rng() * 2));
  }
}

/** Diagonal grain lines inside a mask (feather barbs, fibrous tissue). */
export function grainLines(ctx: Ctx2D, mask: Mask, period: number, colour: string): void {
  ctx.fillStyle = colour;
  mask.each((x, y) => {
    if (mod(x + y * 2, period) === 0) ctx.fillRect(x, y, 1, 1);
  });
}
