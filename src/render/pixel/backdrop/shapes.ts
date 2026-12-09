// Painting helpers for backdrops: jagged outlines, faceted rock planes, light shafts and kelp strands.
import type { Rgb } from '../../../utils/color';
import { BLACK_RGB, css, mixRgb } from './zone';

export type Pt = [number, number];
export type Rand = () => number;

/** Light source the facets are lit by. */
export interface Light {
  readonly x: number;
  readonly y: number;
  readonly radius: number;
}

const SEGMENT = 6;
const FACETS_PER_UNIT = 3;
const FACET_MIN = 3;
const FACET_SPREAD = 11;
const CRACK_SHARE = 6;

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

export function polygon(ctx: CanvasRenderingContext2D, points: readonly Pt[]): void {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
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

/** Fills a polygon with many small rock planes, lit by distance to the light, plus a few cracks. */
export function facets(ctx: CanvasRenderingContext2D, points: readonly Pt[], style: FacetStyle, light: Light, rand: Rand): void {
  ctx.save();
  polygon(ctx, points);
  ctx.fillStyle = css(mixRgb(style.dark, style.fog, style.fogT));
  ctx.fill();
  ctx.clip();
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  for (let i = 0; i < style.count * FACETS_PER_UNIT; i++) {
    const px = x0 + (x1 - x0) * rand();
    const py = y0 + (y1 - y0) * rand();
    const s = FACET_MIN + rand() * FACET_SPREAD;
    const h = s * (1.2 + rand() * 1.6);
    const skew = (rand() - 0.5) * s;
    const lit = Math.max(0, Math.min(1, 1 - Math.hypot(px - light.x, py - light.y) / light.radius));
    const color = mixRgb(mixRgb(style.dark, style.lit, Math.max(0, Math.min(1, lit * lit * 0.9 + (rand() - 0.45) * 0.3))), style.fog, style.fogT);
    ctx.fillStyle = css(color);
    polygon(ctx, [
      [px, py],
      [px + s, py + skew * 0.4],
      [px + s + skew, py + h],
      [px + skew * 0.6, py + h * 0.9],
    ]);
    ctx.fill();
    if (rand() < 0.5) {
      ctx.fillStyle = css(mixRgb(color, style.lit, 0.25 * lit));
      ctx.fillRect(px, py, s, 1);
    }
  }
  ctx.strokeStyle = css(mixRgb(mixRgb(style.dark, BLACK_RGB, 0.3), style.fog, style.fogT));
  ctx.lineWidth = 1;
  for (let i = 0; i < style.count / CRACK_SHARE; i++) {
    const px = x0 + (x1 - x0) * rand();
    const py = y0 + (y1 - y0) * rand();
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px + (rand() - 0.5) * 14, py + 6 + rand() * 16);
    ctx.stroke();
  }
  ctx.restore();
}

/** Wavy vertical strands rising from a ground line (kelp, tube worms, chains). */
export function strands(ctx: CanvasRenderingContext2D, x0: number, x1: number, ground: number, count: number, color: Rgb, rand: Rand): void {
  ctx.strokeStyle = css(color);
  for (let i = 0; i < count; i++) {
    const x = x0 + (x1 - x0) * rand();
    const h = 80 + rand() * 110;
    const phase = rand() * 6;
    ctx.lineWidth = 2 + rand() * 2;
    ctx.beginPath();
    ctx.moveTo(x, ground);
    for (let t = 0; t < h; t += SEGMENT) ctx.lineTo(x + Math.sin(t * 0.05 + phase) * 6, ground - t);
    ctx.stroke();
  }
}

/** Soft additive light shafts from the top edge. */
export function shafts(ctx: CanvasRenderingContext2D, rays: ReadonlyArray<readonly [number, number, number, number]>, ground: number, color: Rgb): void {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = css(mixRgb(color, BLACK_RGB, 0.9));
  for (const [a, b, c, d] of rays) {
    polygon(ctx, [
      [a, 0],
      [b, 0],
      [c, ground],
      [d, ground],
    ]);
    ctx.fill();
  }
  ctx.restore();
}
