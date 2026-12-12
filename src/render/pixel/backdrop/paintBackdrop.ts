// Pixel backdrop: paints a zone soft at native size (sky, far band, rays, cave, flank landmarks, water, debris), then reduces colours.
import type { WorldDef } from '../../../core/content/world';
import { COLOR_BUDGET } from '../../../config/art';
import { DESIGN, LIGHT, NEAR_DITHER } from '../../../config/backdrop';
import { hashString, makeCanvas, paintRng } from '../../color';
import { paintCeiling, paintCliff } from './cave';
import { paintDebris } from './debris';
import { MOTIFS } from './motifs';
import { quantize } from './quantize';
import { paintRays } from './rays';
import { paintLightCore, paintSky, paintVignette } from './sky';
import type { LampPoint, Rand } from './shapes';
import { paintWater } from './water';
import type { Env, MotifPainter, Paint } from './types';
import { zoneColors, type ZoneColors } from './zone';

export { DESIGN } from '../../../config/backdrop';

export interface Backdrop {
  readonly far: HTMLCanvasElement;
  readonly near: HTMLCanvasElement;
  /** Flickering lights and water glints, in native pixels. */
  readonly lamps: readonly LampPoint[];
  readonly glints: readonly LampPoint[];
  readonly lampColor: number;
  readonly glintColor: number;
}

/** Shared state for one world's paint: everything except the per-pass light. */
interface Base {
  readonly z: ZoneColors;
  readonly rand: Rand;
  readonly lamps: LampPoint[];
}

const toHexNumber = (c: readonly number[]): number => (Math.round(c[0] ?? 0) << 16) | (Math.round(c[1] ?? 0) << 8) | Math.round(c[2] ?? 0);
const SIDES = [false, true] as const;

/** Runs a paint in the left flank's local space, or mirrored into the right flank. */
function onSide(ctx: CanvasRenderingContext2D, mirror: boolean, paint: () => void): void {
  ctx.save();
  if (mirror) {
    ctx.translate(DESIGN.width, 0);
    ctx.scale(-1, 1);
  }
  paint();
  ctx.restore();
}

/** The environment for one side: the focal light is mirrored along with the flank. */
function envFor(base: Base, mirror: boolean): Env {
  const x = mirror ? DESIGN.width - LIGHT.x : LIGHT.x;
  return { z: base.z, rand: base.rand, lamps: base.lamps, light: { x, y: LIGHT.y, radius: LIGHT.radius } };
}

/** Runs one paint on the left flank and again mirrored on the right. */
function flankPasses(ctx: CanvasRenderingContext2D, base: Base, paint: Paint): void {
  for (const mirror of SIDES) onSide(ctx, mirror, () => paint(ctx, envFor(base, mirror)));
}

/** The far layer: sky and distant band, light, cave and flanks, water, then the floor debris. */
function paintFar(ctx: CanvasRenderingContext2D, base: Base, motif: MotifPainter, scaleY: number, glints: LampPoint[]): void {
  paintSky(ctx, base.z);
  motif.far(ctx, envFor(base, false));
  paintLightCore(ctx, base.z);
  paintRays(ctx, base.z, base.rand);
  paintCeiling(ctx, base.z, base.rand);
  flankPasses(ctx, base, (c, e) => {
    paintCliff(c, e);
    motif.flank(c, e);
  });
  paintWater(ctx, base.z, base.rand, scaleY, glints);
  flankPasses(ctx, base, paintDebris);
  paintVignette(ctx);
  quantize(ctx, COLOR_BUDGET.backgroundFar);
}

/** Paints both layers for a world at a native size. */
export function paintBackdrop(world: WorldDef, width: number, height: number): Backdrop {
  const z = zoneColors(world);
  const base: Base = { z, rand: paintRng(hashString(world.id)), lamps: [] };
  const glints: LampPoint[] = [];
  const motif = MOTIFS[world.motif];
  const far = makeCanvas(width, height);
  far.ctx.scale(width / DESIGN.width, height / DESIGN.height);
  paintFar(far.ctx, base, motif, height / DESIGN.height, glints);
  const near = makeCanvas(width, height);
  near.ctx.scale(width / DESIGN.width, height / DESIGN.height);
  flankPasses(near.ctx, base, motif.near);
  quantize(near.ctx, COLOR_BUDGET.backgroundNear, NEAR_DITHER);
  return { far: far.canvas, near: near.canvas, lamps: base.lamps, glints, lampColor: toHexNumber(z.warm), glintColor: toHexNumber(z.light) };
}
