// Drifting pixel particles: bubble columns and vent shimmer, embers, snow, rain, glints, spores, ink, motes and caustics.
import { type Texture } from 'pixi.js';
import { BUBBLES, CAUSTICS, LIFE_DESIGN, LIFE_FLOOR_Y } from '../../config/life';
import { toNumber } from '../color';
import { Drifter, DriftMode, type DriftSpec } from './drifter';
import { range } from './geometry';
import { blobTexture, bubbleTexture, dotTexture, netTexture, streakTexture } from './textures';
import type { LifePlan } from './plan';
import type { LifeActor, SpawnContext } from './types';

type Span = readonly [number, number];

/** How one kind of particle looks and moves; each spawn draws its own values from the spans. */
interface Kind {
  readonly texture: Texture;
  readonly tint: number;
  readonly additive: boolean;
  readonly mode: DriftMode;
  readonly alpha: number;
  readonly pulse: number;
  readonly wobble: number;
  readonly vx: Span;
  readonly vy: Span;
  readonly y: Span;
  /** Fixed column x (bubble vents); otherwise random across the screen. */
  readonly x?: number;
  /** Where a rising particle restarts; defaults to its spawn y. */
  readonly homeY?: number;
}

const WHITE_TINT = 0xffffff;
const TWO_PI = Math.PI * 2;
const EMBER_SPEED: Span = [-24, -12];
const EMBER_BAND = 20;
const SHIMMER_BAND = 120;
const SNOW_SPEED: Span = [6, 12];
const RAIN_SPEED: Span = [170, 230];
const RAIN_DRIFT: Span = [-16, -12];
const SPORE_SPEED: Span = [-6, -2];
const INK_DRIFT: Span = [3, 6];
const NO_SPEED: Span = [0, 0];
const WIDE_SPEED: Span = [-2, 2];

/** A spawn of `count` particles of one kind. */
function spawnKind(count: number, ctx: SpawnContext, kind: Kind): Drifter[] {
  return Array.from({ length: count }, () => {
    const x = kind.x ?? range(ctx.rand, 0, LIFE_DESIGN.width);
    const y = range(ctx.rand, kind.y[0], kind.y[1]);
    const spec: DriftSpec = {
      texture: kind.texture,
      tint: kind.tint,
      additive: kind.additive,
      x,
      y,
      homeX: x,
      homeY: kind.homeY ?? y,
      vx: range(ctx.rand, kind.vx[0], kind.vx[1]),
      vy: range(ctx.rand, kind.vy[0], kind.vy[1]),
      wobble: kind.wobble,
      phase: ctx.rand() * TWO_PI,
      alpha: kind.alpha,
      pulse: kind.pulse,
      mode: kind.mode,
    };
    return new Drifter(ctx.pool, spec, ctx.scale);
  });
}

/** Column x for index i, cycling through the vent spots. */
function spotX(index: number): number {
  return BUBBLES.spots[index % BUBBLES.spots.length] ?? 0;
}

/** Bubble columns rising from the floor vents, plus a heat shimmer over each vent in vent worlds. */
function bubbles(plan: LifePlan, ctx: SpawnContext): LifeActor[] {
  const out: LifeActor[] = [];
  const bubble = { mode: DriftMode.Rise, homeY: LIFE_FLOOR_Y, y: [0, LIFE_FLOOR_Y] as Span, vx: NO_SPEED, vy: [-BUBBLES.speed * 1.4, -BUBBLES.speed * 0.6] as Span };
  for (let column = 0; column < plan.bubbleColumns; column++) {
    const x = spotX(column);
    out.push(...spawnKind(plan.bubblesPerColumn, ctx, { ...bubble, texture: bubbleTexture(), tint: toNumber(ctx.colors.light), additive: false, alpha: BUBBLES.alpha, pulse: 0, wobble: BUBBLES.wobble, x }));
    if (plan.heatShimmer) {
      out.push(...spawnKind(1, ctx, { texture: blobTexture(), tint: toNumber(ctx.colors.warm), additive: true, mode: DriftMode.Rise, homeY: LIFE_FLOOR_Y, y: [LIFE_FLOOR_Y - SHIMMER_BAND, LIFE_FLOOR_Y], vx: NO_SPEED, vy: [-BUBBLES.shimmerSpeed, -BUBBLES.shimmerSpeed], alpha: BUBBLES.shimmerAlpha, pulse: 0, wobble: 1, x }));
    }
  }
  return out;
}

/** Particles that float up or fall: embers, snow, rain and glints. */
function fallers(plan: LifePlan, ctx: SpawnContext): LifeActor[] {
  const light = toNumber(ctx.colors.light);
  const warm = toNumber(ctx.colors.warm);
  const wrapAll = { mode: DriftMode.Wrap, y: [0, LIFE_DESIGN.height] as Span };
  return [
    ...spawnKind(plan.embers, ctx, { ...wrapAll, mode: DriftMode.Rise, homeY: LIFE_FLOOR_Y, y: [LIFE_FLOOR_Y, LIFE_FLOOR_Y + EMBER_BAND], texture: dotTexture(2), tint: warm, additive: true, vx: WIDE_SPEED, vy: EMBER_SPEED, wobble: 3, alpha: 0.9, pulse: 0.5 }),
    ...spawnKind(plan.snow, ctx, { ...wrapAll, texture: dotTexture(1), tint: light, additive: false, vx: WIDE_SPEED, vy: SNOW_SPEED, wobble: 3, alpha: 0.7, pulse: 0 }),
    ...spawnKind(plan.glints, ctx, { ...wrapAll, texture: dotTexture(1), tint: WHITE_TINT, additive: true, vx: NO_SPEED, vy: NO_SPEED, wobble: 0, alpha: 1, pulse: 0.8 }),
    ...spawnKind(plan.rain, ctx, { ...wrapAll, y: [-LIFE_DESIGN.height, LIFE_DESIGN.height], texture: streakTexture(), tint: light, additive: false, vx: RAIN_DRIFT, vy: RAIN_SPEED, wobble: 0, alpha: 0.25, pulse: 0 }),
  ];
}

/** Slow particles for the rest: spores, ink wisps, motes and the caustic net on the floor. */
function drifters(plan: LifePlan, ctx: SpawnContext): LifeActor[] {
  const light = toNumber(ctx.colors.light);
  const wrapAll = { mode: DriftMode.Wrap, homeY: 0 };
  return [
    ...spawnKind(plan.spores, ctx, { ...wrapAll, y: [0, LIFE_DESIGN.height], texture: dotTexture(2), tint: toNumber(ctx.colors.accent), additive: true, vx: WIDE_SPEED, vy: SPORE_SPEED, wobble: 2, alpha: 0.9, pulse: 2.5 }),
    ...spawnKind(plan.ink, ctx, { ...wrapAll, y: [0, LIFE_DESIGN.height], texture: blobTexture(), tint: toNumber(ctx.colors.deep), additive: false, vx: INK_DRIFT, vy: [-1, 1], wobble: 3, alpha: 0.4, pulse: 0 }),
    ...spawnKind(plan.motes, ctx, { ...wrapAll, y: [0, LIFE_DESIGN.height], texture: dotTexture(1), tint: light, additive: false, vx: WIDE_SPEED, vy: [-2, 2], wobble: 1, alpha: 0.45, pulse: 0 }),
    ...spawnKind(plan.caustics, ctx, { ...wrapAll, y: [CAUSTICS.minY, CAUSTICS.maxY], texture: netTexture(), tint: light, additive: true, vx: [0.5, 0.8], vy: NO_SPEED, wobble: 0, alpha: CAUSTICS.alpha, pulse: CAUSTICS.pulseSeconds }),
  ];
}

/** All particle actors for a plan. */
export function spawnAmbient(plan: LifePlan, ctx: SpawnContext): LifeActor[] {
  return [...bubbles(plan, ctx), ...fallers(plan, ctx), ...drifters(plan, ctx)];
}
