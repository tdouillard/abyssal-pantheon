// Cave ceiling and flank cliffs: the enclosing rock that frames the far layer, lit from the focal light.
import { DESIGN, FOG, LIGHT } from '../../../config/backdrop';
import { facets, jag, line, range, type Pt, type Rand } from './shapes';
import { BLACK_RGB, mixRgb, type ZoneColors } from './zone';
import type { Env } from './types';

const CEILING_STEP = 9;
const CEILING_SHALLOW = 0.35;
const CEILING_NARROW = 200;
const CLIFF_KNOT = 42;
const CLIFF_BASE = 72;
const CLIFF_SWING = 36;
const LEDGE_SHARE = 0.25;

/** How much the ceiling hangs at x: short above the light, deep at the edges. */
function hangAt(x: number, rand: Rand): number {
  const centre = Math.max(0, 1 - Math.abs(x - LIGHT.x) / CEILING_NARROW);
  const weight = 1 - (1 - CEILING_SHALLOW) * centre;
  const spike = rand() < 0.3 ? range(rand, 12, 32) : range(rand, 3, 9);
  return spike * weight;
}

/** Full-width rock ceiling with stalactites, shaded by the focal light. */
export function paintCeiling(ctx: CanvasRenderingContext2D, z: ZoneColors, rand: Rand): void {
  const top: Pt[] = [[0, 0]];
  for (let x = 0; x <= DESIGN.width; x += CEILING_STEP) top.push([x, hangAt(x, rand)]);
  top.push([DESIGN.width, 0]);
  facets(
    ctx,
    jag(top, 2, rand),
    { dark: mixRgb(z.deep, BLACK_RGB, 0.2), lit: z.rockLit, fog: z.fog, fogT: FOG.flank, count: 40 },
    { x: LIGHT.x, y: LIGHT.y, radius: LIGHT.radius },
    rand,
  );
}

/** Left flank cliff in local space: a wall with ledges, faceted and fogged by depth. */
export function paintCliff(ctx: CanvasRenderingContext2D, env: Env): void {
  const { z, rand, light } = env;
  const knots: Pt[] = [[0, 0]];
  for (let y = CLIFF_KNOT; y < DESIGN.height; y += CLIFF_KNOT) knots.push([CLIFF_BASE + range(rand, -CLIFF_SWING / 2, CLIFF_SWING / 2), y]);
  knots.push([0, DESIGN.height]);
  facets(
    ctx,
    jag(knots, 4, rand),
    { dark: mixRgb(z.rock, BLACK_RGB, 0.25), lit: z.rockLit, fog: z.fog, fogT: FOG.flank, count: 30 },
    light,
    rand,
  );
  ledges(ctx, knots, z, rand);
}

/** Lit lips on some wall knots: short ridges where the cliff steps out. */
function ledges(ctx: CanvasRenderingContext2D, knots: readonly Pt[], z: ZoneColors, rand: Rand): void {
  const lip = mixRgb(z.rockLit, z.fog, FOG.flank);
  for (const [x, y] of knots.slice(1, -1)) {
    if (rand() < LEDGE_SHARE) line(ctx, [[0, y], [x, y]], lip, 1);
  }
}
