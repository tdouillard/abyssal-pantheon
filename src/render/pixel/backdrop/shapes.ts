// Painting primitives for backdrops: rough outlines, faceted rock, rimmed silhouettes, tapered strokes, fans and lamps.
import { DESIGN, RIM_PX } from '../../../config/backdrop';
import type { Rgb } from '../../../utils/color';
import { ellipse } from '../../color';
import { BLACK_RGB, css, mixRgb } from './zone';

export type Pt = [number, number];
export type Rand = () => number;
/** A point light in the painting's design space, with the distance it reaches. */
export interface Light {
  readonly x: number;
  readonly y: number;
  readonly radius: number;
}
/** A flickering light the scene animates on top of the quantised backdrop (native pixels). */
export interface LampPoint {
  readonly x: number;
  readonly y: number;
  readonly phase: number;
}

const SEGMENT = 6;
const FACETS_PER_UNIT = 3;
const FACET_MIN = 3;
const FACET_SPREAD = 11;
const CRACK_SHARE = 6;

/** Uniform random number in [lo, hi). */
export const range = (rand: Rand, lo: number, hi: number): number => lo + (hi - lo) * rand();

/** A colour as CSS rgba with the given alpha. */
export const fade = (c: Rgb, alpha: number): string => `rgba(${c.map(Math.round).join(',')},${alpha})`;

/** Subdivides a polygon's edges and pushes points in and out for a rough, rocky edge. */
export function jag(points: readonly Pt[], amp: number, rand: Rand): Pt[] {
  const out: Pt[] = [];
  points.forEach((a, i) => {
    const b = points[(i + 1) % points.length] as Pt;
    const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / SEGMENT));
    const nx = -(b[1] - a[1]);
    const ny = b[0] - a[0];
    const len = Math.hypot(nx, ny) || 1;
    for (let j = 0; j < n; j++) {
      const t = j / n;
      const m = (rand() - 0.5) * amp;
      out.push([a[0] + (b[0] - a[0]) * t + (nx / len) * m, a[1] + (b[1] - a[1]) * t + (ny / len) * m]);
    }
  });
  return out;
}

/** Traces a closed path on the context (call fill or stroke afterwards). */
export function polygon(ctx: CanvasRenderingContext2D, points: readonly Pt[]): void {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
}

/** Fills a closed polygon with a colour. */
export function fill(ctx: CanvasRenderingContext2D, points: readonly Pt[], color: Rgb): void {
  ctx.fillStyle = css(color);
  polygon(ctx, points);
  ctx.fill();
}

/** Strokes an open polyline with a colour and width. */
export function line(ctx: CanvasRenderingContext2D, points: readonly Pt[], color: Rgb, width: number): void {
  ctx.strokeStyle = css(color);
  ctx.lineWidth = width;
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke();
}

/** Places a flickering lamp at a local point; the stored position is in native pixels. */
export function lamp(ctx: CanvasRenderingContext2D, lamps: LampPoint[], x: number, y: number, rand: Rand): void {
  const p = ctx.getTransform().transformPoint(new DOMPoint(x, y));
  lamps.push({ x: p.x, y: p.y, phase: rand() * Math.PI * 2 });
}

/** A soft radial glow that fades to nothing at radius r. */
export function glow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: Rgb, alpha: number): void {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, fade(color, alpha));
  g.addColorStop(0.5, fade(color, alpha * 0.35));
  g.addColorStop(1, fade(color, 0));
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

/** Fills a silhouette with a body colour and a thin rim on the side that faces the light. */
export function rimmed(ctx: CanvasRenderingContext2D, points: readonly Pt[], body: Rgb, rim: Rgb, light: Light): void {
  const cx = points.reduce((s, p) => s + p[0], 0) / points.length;
  const cy = points.reduce((s, p) => s + p[1], 0) / points.length;
  const dist = Math.hypot(light.x - cx, light.y - cy) || 1;
  const dx = (light.x - cx) / dist;
  const dy = (light.y - cy) / dist;
  fill(ctx, points, rim);
  fill(
    ctx,
    points.map(([x, y]): Pt => [x - dx * RIM_PX, y - dy * RIM_PX]),
    body,
  );
}

const WHITE_RGB: Rgb = [255, 255, 255];
const MASS_RIM = 0.14;

/** A dark foreground mass with a faint lit rim, so flat silhouettes keep some form. */
export function mass(ctx: CanvasRenderingContext2D, points: readonly Pt[], color: Rgb, light: Light): void {
  rimmed(ctx, points, color, mixRgb(color, WHITE_RGB, MASS_RIM), light);
}

/** Outline of a tapered stroke along a polyline, from width w0 at the first point to w1 at the last. */
export function ribbon(points: readonly Pt[], w0: number, w1: number): Pt[] {
  const left: Pt[] = [];
  const right: Pt[] = [];
  points.forEach((p, i) => {
    const a = points[Math.max(0, i - 1)] as Pt;
    const b = points[Math.min(points.length - 1, i + 1)] as Pt;
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const nx = -(b[1] - a[1]) / len;
    const ny = (b[0] - a[0]) / len;
    const w = (w0 + (w1 - w0) * (i / Math.max(1, points.length - 1))) / 2;
    left.push([p[0] + nx * w, p[1] + ny * w]);
    right.push([p[0] - nx * w, p[1] - ny * w]);
  });
  return [...left, ...right.reverse()];
}

/** A tapered stroke along a polyline, from width w0 at the first point to w1 at the last. */
export function stalk(ctx: CanvasRenderingContext2D, points: readonly Pt[], w0: number, w1: number, color: Rgb): void {
  fill(ctx, ribbon(points, w0, w1), color);
}

/** A pointed leaf from (x, y) along angle, bulging to half-width `width`. */
export function leaf(ctx: CanvasRenderingContext2D, x: number, y: number, len: number, angle: number, width: number, color: Rgb): void {
  const ca = Math.cos(angle);
  const sa = Math.sin(angle);
  const at = (u: number, v: number): Pt => [x + ca * u - sa * v, y + sa * u + ca * v];
  fill(ctx, [at(0, 0), at(len * 0.4, -width), at(len, 0), at(len * 0.4, width)], color);
}

/** A cubic Bezier sampled into `steps` segments. */
export function curve(p0: Pt, p1: Pt, p2: Pt, p3: Pt, steps: number): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const u = 1 - t;
    const a = u * u * u;
    const b = 3 * u * u * t;
    const c = 3 * u * t * t;
    const d = t * t * t;
    out.push([a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0], a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1]]);
  }
  return out;
}

/** Points on an elliptical arc from angle a0 to a1 (radians, canvas orientation). */
export function arcPts(cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, steps: number): Pt[] {
  return Array.from({ length: steps + 1 }, (_, i): Pt => {
    const a = a0 + ((a1 - a0) * i) / steps;
    return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry];
  });
}

const BAND_DARKEN = 0.3;

/** Fills everything below a top edge (left to right) down to the bottom of the canvas, darkening with depth. */
export function band(ctx: CanvasRenderingContext2D, top: readonly Pt[], color: Rgb): void {
  const top0 = Math.min(...top.map((p) => p[1]));
  const g = ctx.createLinearGradient(0, top0, 0, DESIGN.height);
  g.addColorStop(0, css(color));
  g.addColorStop(1, css(mixRgb(color, BLACK_RGB, BAND_DARKEN)));
  ctx.fillStyle = g;
  polygon(ctx, [...top, [DESIGN.width, DESIGN.height], [0, DESIGN.height]]);
  ctx.fill();
}

/** A smooth random skyline across the design width: knots every `step` px, cosine-eased between them. */
export function horizon(rand: Rand, base: number, amp: number, step: number): Pt[] {
  const knots: number[] = [];
  for (let x = 0; x <= DESIGN.width + step; x += step) knots.push(base + range(rand, -amp, amp));
  const out: Pt[] = [];
  for (let x = 0; x <= DESIGN.width; x += 2) {
    const k = Math.floor(x / step);
    const s = (1 - Math.cos((x / step - k) * Math.PI)) / 2;
    const a = knots[k] ?? base;
    const b = knots[k + 1] ?? a;
    out.push([x, a + (b - a) * s]);
  }
  return out;
}

/** A fan (sea fan, coral fan, shell) from (x, y): an arc of spokes between a0 and a1 with ragged ends. */
export function fan(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  a0: number,
  a1: number,
  spokes: number,
  rand: Rand,
  color: Rgb,
): void {
  const pts: Pt[] = [[x, y]];
  for (let k = 0; k <= spokes; k++) {
    const a = a0 + ((a1 - a0) * k) / spokes;
    const rr = r * range(rand, 0.8, 1);
    pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]);
  }
  fill(ctx, pts, color);
}

/** A round dot (polyp, bulb, pebble) in a colour. */
export function dot(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, color: Rgb): void {
  ctx.fillStyle = css(color);
  ellipse(ctx, x, y, rx, ry);
}

/** Wavy vertical strands rising from a ground line (kelp, tube worms, weed). */
export function strands(ctx: CanvasRenderingContext2D, x0: number, x1: number, ground: number, count: number, color: Rgb, rand: Rand): void {
  for (let i = 0; i < count; i++) {
    const x = range(rand, x0, x1);
    const h = 80 + rand() * 110;
    const phase = rand() * 6;
    const pts: Pt[] = [];
    for (let t = 0; t <= h; t += SEGMENT) pts.push([x + Math.sin(t * 0.05 + phase) * 6, ground - t]);
    stalk(ctx, pts, 2 + rand() * 2, 1, color);
  }
}

export interface FacetStyle {
  readonly dark: Rgb;
  readonly lit: Rgb;
  readonly fog: Rgb;
  /** 0 = no fog, 1 = fully fogged (distance). */
  readonly fogT: number;
  /** Rough number of facets (scaled up internally). */
  readonly count: number;
}

interface Bounds {
  readonly x0: number;
  readonly x1: number;
  readonly y0: number;
  readonly y1: number;
}

function boundsOf(points: readonly Pt[]): Bounds {
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
}

/** One rock plane: a small skewed triangle shaded by its distance to the light. */
function plane(ctx: CanvasRenderingContext2D, b: Bounds, style: FacetStyle, light: Light, rand: Rand): void {
  const px = b.x0 + (b.x1 - b.x0) * rand();
  const py = b.y0 + (b.y1 - b.y0) * rand();
  const s = FACET_MIN + rand() * FACET_SPREAD;
  const h = s * (1.2 + rand() * 1.6);
  const skew = (rand() - 0.5) * s;
  const lit = Math.max(0, Math.min(1, 1 - Math.hypot(px - light.x, py - light.y) / light.radius));
  const shade = Math.max(0, Math.min(1, lit * lit * 0.9 + (rand() - 0.45) * 0.3));
  const color = mixRgb(mixRgb(style.dark, style.lit, shade), style.fog, style.fogT);
  fill(ctx, [[px, py], [px + s, py + skew * 0.4], [px + s + skew, py + h], [px + skew * 0.6, py + h * 0.9]], color);
  if (rand() < 0.5) {
    ctx.fillStyle = css(mixRgb(color, style.lit, 0.25 * lit));
    ctx.fillRect(px, py, s, 1);
  }
}

function cracks(ctx: CanvasRenderingContext2D, b: Bounds, style: FacetStyle, rand: Rand): void {
  ctx.strokeStyle = css(mixRgb(mixRgb(style.dark, BLACK_RGB, 0.3), style.fog, style.fogT));
  ctx.lineWidth = 1;
  for (let i = 0; i < style.count / CRACK_SHARE; i++) {
    const px = range(rand, b.x0, b.x1);
    const py = range(rand, b.y0, b.y1);
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px + (rand() - 0.5) * 14, py + 6 + rand() * 16);
    ctx.stroke();
  }
}

/** Fills a polygon with many small rock planes, lit by distance to the light, plus a few cracks. */
export function facets(ctx: CanvasRenderingContext2D, points: readonly Pt[], style: FacetStyle, light: Light, rand: Rand): void {
  ctx.save();
  polygon(ctx, points);
  ctx.fillStyle = css(mixRgb(style.dark, style.fog, style.fogT));
  ctx.fill();
  ctx.clip();
  const b = boundsOf(points);
  for (let i = 0; i < style.count * FACETS_PER_UNIT; i++) plane(ctx, b, style, light, rand);
  cracks(ctx, b, style, rand);
  ctx.restore();
}
