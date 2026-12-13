// Irregular shell plates for the titan: jittered sites, larger mid-shell and compressed toward the rim, with nearest-site lookup for seams.
import { noise } from '../kit';

/** One plate centre; algae plates take a moss tint. */
export interface Plate {
  readonly x: number;
  readonly y: number;
  readonly algae: boolean;
}

/** The dome the plates cover and their spacing range (px). */
export interface PlateShape {
  readonly cx: number;
  readonly cy: number;
  readonly rx: number;
  readonly ry: number;
  readonly minSpacing: number;
  readonly maxSpacing: number;
  readonly seed: number;
}

/** Plates indexed in coarse buckets for fast nearest lookups. */
export interface PlateField {
  readonly seed: number;
  readonly plates: readonly Plate[];
  readonly buckets: ReadonlyMap<number, readonly Plate[]>;
}

/** The two nearest plate centres to a pixel. */
export interface NearPlates {
  readonly first: Plate;
  readonly d1: number;
  readonly d2: number;
}

const BUCKET = 16;
const BUCKET_REACH = 2;
const ALGAE_NOISE = 0.8;
const SEAM_GAP = 2.4;
const SEAM_CELL = 3;
const SEAM_GATE = 0.3;
const RIM_ZONE = 0.3;
const MID_ZONE = 0.5;

/** Lays out the plates over the dome: spacing grows from the rim to the middle, and compresses near the sides. */
export function buildPlates(shape: PlateShape): PlateField {
  const plates: Plate[] = [];
  const top = shape.cy - shape.ry;
  let y = top;
  while (y <= shape.cy + shape.ry) {
    const d = (y - top) / (2 * shape.ry);
    const s = spacingAt(d, shape);
    const v = (y - shape.cy) / shape.ry;
    const half = shape.rx * Math.sqrt(Math.max(0, 1 - v * v));
    const yi = Math.round(y);
    let x = shape.cx - half;
    while (x <= shape.cx + half) {
      const xi = Math.round(x);
      const u = (x - shape.cx) / shape.rx;
      plates.push({ x: xi, y: yi, algae: noise(xi, yi, shape.seed + 1) > ALGAE_NOISE });
      const side = 0.55 + 0.45 * Math.sqrt(Math.max(0, 1 - u * u));
      x += s * side * (0.8 + 0.4 * noise(xi, yi, shape.seed));
    }
    y += s * (0.6 + 0.4 * Math.min(1, d / RIM_ZONE)) * (0.8 + 0.4 * noise(Math.round(x), yi, shape.seed + 2));
  }
  return indexPlates(plates, shape.seed);
}

/** Spacing at depth d across the dome: tight at the rim, widest in the middle. */
function spacingAt(d: number, shape: PlateShape): number {
  const t = Math.min(1, d / MID_ZONE);
  const eased = t * t * (3 - 2 * t);
  return shape.minSpacing + (shape.maxSpacing - shape.minSpacing) * eased;
}

/** The two nearest plates to (x, y), searched across the neighbouring buckets. */
export function nearestPlates(field: PlateField, x: number, y: number): NearPlates | null {
  const bx = Math.floor(x / BUCKET);
  const by = Math.floor(y / BUCKET);
  let first: Plate | null = null;
  let d1 = Number.POSITIVE_INFINITY;
  let d2 = Number.POSITIVE_INFINITY;
  for (let j = by - BUCKET_REACH; j <= by + BUCKET_REACH; j++) {
    for (let i = bx - BUCKET_REACH; i <= bx + BUCKET_REACH; i++) {
      for (const p of field.buckets.get(bucketKey(i, j)) ?? []) {
        const d = Math.hypot(p.x - x, p.y - y);
        if (d < d1) {
          d2 = d1;
          d1 = d;
          first = p;
        } else if (d < d2) {
          d2 = d;
        }
      }
    }
  }
  return first ? { first, d1, d2 } : null;
}

/** True on a plate seam: where the two nearest centres are almost equally far, drawn in broken dashes. */
export function seamAt(near: NearPlates, x: number, y: number, seed: number): boolean {
  if (near.d2 - near.d1 >= SEAM_GAP) return false;
  return noise(Math.floor(x / SEAM_CELL), Math.floor(y / SEAM_CELL), seed) > SEAM_GATE;
}

function indexPlates(plates: readonly Plate[], seed: number): PlateField {
  const buckets = new Map<number, Plate[]>();
  for (const p of plates) {
    const key = bucketKey(Math.floor(p.x / BUCKET), Math.floor(p.y / BUCKET));
    const list = buckets.get(key);
    if (list) list.push(p);
    else buckets.set(key, [p]);
  }
  return { seed, plates, buckets };
}

function bucketKey(bx: number, by: number): number {
  return by * 1024 + bx;
}
