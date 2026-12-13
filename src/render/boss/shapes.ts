// Pixel shapes for boss painters: smooth curves, tapered tubes, crisp mask fills, surface textures and eye glows.
import { NATIVE } from '../../config/art';
import { ditherPick, Mask, outlineMask, shadeMask, type LightDir } from '../hub/kit';
import type { Point } from '../layout';
import type { Ctx2D, Tones3 } from './types';

const TWO_PI = Math.PI * 2;
const SPLINE_STEPS = 12;
const SUCKER_NORMAL = 0.6;
const SHADE_LITE_DEPTH = 2;
const SHADE_DARK_DEPTH = 9;
const PART_GRAIN = 0.12;
const RIM_SIDE_LIMIT = 1;

export interface TubeSample {
  readonly x: number;
  readonly y: number;
  readonly r: number;
  readonly u: number;
}

/** Positive modulo, for tiling textures across negative coordinates. */
export function mod(n: number, m: number): number {
  return ((n % m) + m) % m;
}

function clampAt(points: readonly Point[], i: number): Point {
  return points[Math.max(0, Math.min(points.length - 1, i))] ?? { x: 0, y: 0 };
}

/** Catmull-Rom smoothing: the curve passes through every control point. */
export function smoothPath(points: readonly Point[], steps = SPLINE_STEPS): Point[] {
  const out: Point[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = clampAt(points, i - 1);
    const p1 = clampAt(points, i);
    const p2 = clampAt(points, i + 1);
    const p3 = clampAt(points, i + 2);
    for (let s = 0; s < steps; s++) out.push(splinePoint(p0, p1, p2, p3, s / steps));
  }
  out.push(clampAt(points, points.length - 1));
  return out;
}

function splinePoint(p0: Point, p1: Point, p2: Point, p3: Point, t: number): Point {
  const axis = (a: number, b: number, c: number, d: number): number =>
    0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t);
  return { x: axis(p0.x, p1.x, p2.x, p3.x), y: axis(p0.y, p1.y, p2.y, p3.y) };
}

/** Samples a smoothed path into discs that taper from radius rFrom at the root to rTo at the tip. */
export function tubeSamples(points: readonly Point[], rFrom: number, rTo: number): TubeSample[] {
  const path = smoothPath(points);
  const last = Math.max(1, path.length - 1);
  return path.map((p, i) => {
    const u = i / last;
    return { x: p.x, y: p.y, r: rFrom + (rTo - rFrom) * u, u };
  });
}

/** Fills every sample disc of a tube (call inside a Mask.draw paint callback). */
export function drawTube(ctx: Ctx2D, samples: readonly TubeSample[]): void {
  for (const s of samples) {
    ctx.beginPath();
    ctx.arc(s.x, s.y, Math.max(0.5, s.r), 0, TWO_PI);
    ctx.fill();
  }
}

/** Mask of one tapered tube across a full-size canvas. */
export function tubeMask(width: number, height: number, samples: readonly TubeSample[]): Mask {
  return Mask.draw(0, 0, width, height, (c) => drawTube(c, samples));
}

/** Mask of a filled ellipse across a full-size canvas. */
export function ellipseMask(width: number, height: number, cx: number, cy: number, rx: number, ry: number, rotation = 0): Mask {
  return Mask.draw(0, 0, width, height, (c) => {
    c.beginPath();
    c.ellipse(cx, cy, rx, ry, rotation, 0, TWO_PI);
    c.fill();
  });
}

/** Mask of a filled polygon across a full-size canvas. */
export function polyMask(width: number, height: number, points: readonly Point[]): Mask {
  return Mask.draw(0, 0, width, height, (c) => {
    c.beginPath();
    points.forEach((p, i) => (i === 0 ? c.moveTo(p.x, p.y) : c.lineTo(p.x, p.y)));
    c.closePath();
    c.fill();
  });
}

/** Paints one pixel per mask cell with a colour; the callback returns null to leave a cell alone. */
export function paintMask(ctx: Ctx2D, mask: Mask, colourAt: (x: number, y: number) => string | null): void {
  mask.each((x, y) => {
    const colour = colourAt(x, y);
    if (colour === null) return;
    ctx.fillStyle = colour;
    ctx.fillRect(x, y, 1, 1);
  });
}

/** Fills a mask with one flat colour, pixel by pixel (crisp, no antialiasing). */
export function fillMask(ctx: Ctx2D, mask: Mask, colour: string): void {
  paintMask(ctx, mask, () => colour);
}

/** Light on the mask edges that face up or sideways: the backlit rim, one pixel wide. */
export function rimLight(ctx: Ctx2D, mask: Mask, colour: string): void {
  paintMask(ctx, mask, (x, y) => {
    const edge = !mask.has(x, y - 1) || !mask.has(x - RIM_SIDE_LIMIT, y) || !mask.has(x + RIM_SIDE_LIMIT, y);
    return edge ? colour : null;
  });
}

/** A point light that lights a part from the inside: tones fall off with distance and dither between steps. */
export interface FormLight {
  readonly x: number;
  readonly y: number;
  readonly radius: number;
}

export interface PartStyle {
  readonly ramp: readonly string[];
  readonly outline: string;
  readonly rim: string;
  readonly light: LightDir;
  readonly seed?: number;
  /** Replaces the edge shading with volume shading from a point light. */
  readonly form?: FormLight;
}

/** Form shading: ramp tones by distance from a light point, brightest at the point, dithered between steps. */
export function formShade(ctx: Ctx2D, mask: Mask, light: FormLight, ramp: readonly string[]): void {
  const last = ramp.length - 1;
  paintMask(ctx, mask, (x, y) => {
    const d = Math.min(1, Math.hypot(x - light.x, y - light.y) / light.radius);
    const level = (1 - d) * last;
    const base = Math.floor(level);
    const index = ditherPick(x, y, level - base, base, Math.min(last, base + 1));
    return ramp[index] ?? null;
  });
}

/** Paints one body part: a dark local outline (drawn over whatever it overlaps), ramp or form shading, and a backlit rim. */
export function paintPart(ctx: Ctx2D, mask: Mask, style: PartStyle): void {
  outlineMask(ctx, mask, style.outline);
  if (style.form) {
    formShade(ctx, mask, style.form, style.ramp);
  } else {
    shadeMask(ctx, mask, {
      ramp: style.ramp,
      light: style.light,
      litDepth: SHADE_LITE_DEPTH,
      shadeDepth: SHADE_DARK_DEPTH,
      grain: PART_GRAIN,
      seed: style.seed ?? 0,
    });
  }
  rimLight(ctx, mask, style.rim);
}

/** Points around an ellipse, for smooth round masks (a dome or a sphere-like body). */
export function domePoints(cx: number, cy: number, rx: number, ry: number, count = 28): Array<readonly [number, number]> {
  return Array.from({ length: count }, (_, i) => {
    const a = (i / count) * TWO_PI;
    return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)] as const;
  });
}

/** Scale rows: a dark arc along the bottom of each scale and a light glint on top, alternate rows offset. */
export function scaleRows(ctx: Ctx2D, mask: Mask, cell: number, dark: string, light: string): void {
  const half = Math.floor(cell / 2);
  paintMask(ctx, mask, (x, y) => {
    const row = Math.floor(y / cell);
    const cx = mod(x + (mod(row, 2) === 1 ? half : 0), cell);
    const cy = mod(y, cell);
    if (cy === cell - 1 && cx > 0 && cx < cell - 1) return dark;
    if (cy === 0 && cx === half) return light;
    return null;
  });
}

/** Diagonal barb lines: one pixel every `period` along a slanted line family (feathers, fibres). */
export function barbLines(ctx: Ctx2D, mask: Mask, period: number, slope: number, colour: string): void {
  paintMask(ctx, mask, (x, y) => (mod(x + y * slope, period) === 0 ? colour : null));
}

/** Ring suckers along one side of a tube: a 3x3 dark ring around a light centre, every `every` samples. */
export function suckers(ctx: Ctx2D, samples: readonly TubeSample[], side: 1 | -1, every: number, dark: string, light: string): void {
  for (let i = 1; i < samples.length - 1; i += every) {
    const prev = samples[i - 1];
    const next = samples[i + 1];
    const s = samples[i];
    if (!prev || !next || !s || s.r < 2) continue;
    const dx = next.x - prev.x;
    const dy = next.y - prev.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = (-dy / len) * side;
    const ny = (dx / len) * side;
    const cx = Math.round(s.x + nx * s.r * SUCKER_NORMAL);
    const cy = Math.round(s.y + ny * s.r * SUCKER_NORMAL);
    for (let oy = -1; oy <= 1; oy++) {
      for (let ox = -1; ox <= 1; ox++) {
        ctx.fillStyle = ox === 0 && oy === 0 ? light : dark;
        ctx.fillRect(cx + ox, cy + oy, 1, 1);
      }
    }
  }
}

/** Emissive eye with a pupil of any shape (a horizontal goat bar or a vertical slit): the pupil is left unlit. */
export function eyeGlowAt(ctx: Ctx2D, cx: number, cy: number, rx: number, ry: number, ramp: readonly string[], pupil: { rx: number; ry: number }): void {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
      const inPupil = ((x - cx) / pupil.rx) ** 2 + ((y - cy) / pupil.ry) ** 2 <= 1;
      if (d > 1 || inPupil) continue;
      ctx.fillStyle = (d < 0.25 ? ramp[2] : d < 0.6 ? ramp[1] : ramp[0]) ?? '#000000';
      ctx.fillRect(x, y, 1, 1);
    }
  }
}

/** Emissive eye: a hot core inside a mid ring inside a deep edge, with a pupil cut out (the body paints the pupil). */
export function eyeGlow(ctx: Ctx2D, cx: number, cy: number, rx: number, ry: number, ramp: Tones3, pupilRx: number): void {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
      if (d > 1 || Math.abs(x - cx) <= pupilRx) continue;
      ctx.fillStyle = d < 0.25 ? ramp[2] : d < 0.6 ? ramp[1] : ramp[0];
      ctx.fillRect(x, y, 1, 1);
    }
  }
}

/** A pixel line between two points (veins, lightning), `width` pixels thick. */
export function lineGlow(ctx: Ctx2D, a: Point, b: Point, colour: string, width = 1): void {
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y))));
  ctx.fillStyle = colour;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    ctx.fillRect(Math.round(a.x + (b.x - a.x) * t), Math.round(a.y + (b.y - a.y) * t), width, width);
  }
}

/** A polyline of pixel lines through the points (a zigzag bolt, a wall vein). */
export function polyGlow(ctx: Ctx2D, points: readonly Point[], colour: string, width = 1): void {
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i];
    const b = points[i + 1];
    if (a && b) lineGlow(ctx, a, b, colour, width);
  }
}

/** Single pixels along a smoothed path, one every `gap` samples (dripping venom, rune strokes). */
export function dottedPath(ctx: Ctx2D, points: readonly Point[], colour: string, gap = 3): void {
  ctx.fillStyle = colour;
  smoothPath(points).forEach((p, i) => {
    if (i % gap === 0) ctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 1);
  });
}

/** Single pixels on given rows inside a mask, every `step` columns (bioluminescent rows, barnacle lines). */
export function spotRows(ctx: Ctx2D, mask: Mask, rows: readonly number[], step: number, colour: string): void {
  ctx.fillStyle = colour;
  for (const y of rows) {
    for (let x = mask.x; x < mask.x + mask.width; x += step) {
      if (mask.has(x, y)) ctx.fillRect(x, y, 1, 1);
    }
  }
}

/** Scatters single emissive pixels inside a mask (bioluminescent spots, runes' dots). */
export function spotsIn(ctx: Ctx2D, mask: Mask, rng: () => number, count: number, colour: string): void {
  ctx.fillStyle = colour;
  for (let i = 0; i < count; i++) {
    const x = mask.x + Math.floor(rng() * mask.width);
    const y = mask.y + Math.floor(rng() * mask.height);
    if (mask.has(x, y)) ctx.fillRect(x, y, 1, 1);
  }
}

/** Maps design coordinates (the 640 x 360 frame every painter is drawn in) to the current native size. */
export interface Frame {
  readonly p: (x: number, y: number) => Point;
  readonly r: (v: number) => number;
  readonly path: (pairs: ReadonlyArray<readonly [number, number]>) => Point[];
}

/** A frame for a native size: positions scale per axis, radii by the mean scale. */
export function frameOf(width: number, height: number): Frame {
  const sx = width / NATIVE.width;
  const sy = height / NATIVE.height;
  const k = (sx + sy) / 2;
  const p = (x: number, y: number): Point => ({ x: x * sx, y: y * sy });
  return { p, r: (v: number) => v * k, path: (pairs) => pairs.map(([x, y]) => p(x, y)) };
}
