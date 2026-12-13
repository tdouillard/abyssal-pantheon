// Deterministic layout of the cloud strip: hanging ceiling masses, cumulus clusters of mixed sizes, and wisps.
import { CLOUD_STRIP } from '../types';

/** A round puff of cloud in strip pixels. */
export interface Puff {
  readonly x: number;
  readonly y: number;
  readonly r: number;
}

/** A thin horizontal wisp of cloud. */
export interface Wisp {
  readonly x: number;
  readonly y: number;
  readonly length: number;
}

export const STRIP_WIDTH = CLOUD_STRIP.width;
const LAYOUT_SEED = 4242;
const WISP_COUNT = 26;
const LCG_MUL = 1664525;
const LCG_ADD = 1013904223;
const UINT32 = 4294967296;
const MIN_RADIUS = 3;
const MAX_RADIUS = 30;
const HUGE_SHARE = 0.2;
const SMALL_SHARE = 0.55;
const TIER_SHARE = 0.5;

/** Seeded random in [0, 1), stable across builds. */
export function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, LCG_MUL) + LCG_ADD) >>> 0;
    return state / UINT32;
  };
}

function between(rand: () => number, lo: number, hi: number): number {
  return lo + (hi - lo) * rand();
}

function clampRadius(r: number): number {
  return Math.min(MAX_RADIUS, Math.max(MIN_RADIUS, r));
}

/** Hanging ceiling masses: a lobed top and an underside that hangs in irregular bulges, with gaps of sky. */
export function ceilingPuffs(rand: () => number): Puff[] {
  const out: Puff[] = [];
  let x = between(rand, -20, 0);
  while (x < STRIP_WIDTH) {
    const span = between(rand, 150, 280);
    const bottom = between(rand, 30, 50);
    for (let px = x; px < x + span; px += between(rand, 12, 20)) {
      out.push({ x: px, y: between(rand, 4, 14), r: between(rand, 18, 27) });
    }
    for (let px = x + 6; px < x + span - 6; px += between(rand, 7, 20)) {
      const bulge = rand() < 0.35 ? between(rand, 10, 22) : between(rand, 0, 6);
      out.push({ x: px, y: bottom - between(rand, 2, 8) + bulge, r: between(rand, 6, 16) });
    }
    x += span + between(rand, 30, 90);
  }
  return out;
}

/** One row of puffs whose middle lobes rise, with radii drawn from the given scale. */
function row(out: Puff[], rand: () => number, x: number, count: number, base: number, scale: number, spacing: number): void {
  const mid = (count - 1) / 2;
  for (let i = 0; i < count; i++) {
    const lift = mid - Math.abs(i - mid);
    const r = clampRadius(between(rand, 8, 13) * scale + lift * between(rand, 0.5, 2) * scale);
    out.push({ x: x + i * spacing * between(rand, 0.85, 1.15), y: base - lift * between(rand, 4, 8) * scale, r });
  }
}

/** Cumulus clusters in three sizes (huge towering, medium, small) with stacked upper tiers on some. */
export function clusterPuffs(rand: () => number): Puff[] {
  const out: Puff[] = [];
  let x = between(rand, 10, 60);
  while (x < STRIP_WIDTH) {
    const roll = rand();
    const huge = roll < HUGE_SHARE;
    const small = roll > SMALL_SHARE;
    const count = huge ? 7 + Math.floor(rand() * 3) : small ? 2 + Math.floor(rand() * 2) : 4 + Math.floor(rand() * 2);
    const scale = huge ? between(rand, 1.8, 2.3) : small ? between(rand, 0.35, 0.6) : between(rand, 0.9, 1.2);
    const spacing = 12 * scale + 2;
    const base = huge ? between(rand, 124, 140) : between(rand, 128, 142);
    row(out, rand, x, count, base, scale, spacing);
    if (!small && rand() < TIER_SHARE) {
      row(out, rand, x + spacing * 0.5, Math.max(2, count - 2), base - 22 * scale, scale * 0.8, spacing);
    }
    x += count * spacing + between(rand, 40, 130);
  }
  return out;
}

/** Thin wisps scattered between the banks. */
export function wispLayout(rand: () => number): Wisp[] {
  const out: Wisp[] = [];
  for (let i = 0; i < WISP_COUNT; i++) {
    out.push({ x: between(rand, 0, STRIP_WIDTH), y: between(rand, 30, 176), length: between(rand, 8, 22) });
  }
  return out;
}

/** Seed of the layout, shared by the painter so puffs and wisps come from one stream. */
export const CLOUD_LAYOUT_SEED = LAYOUT_SEED;
