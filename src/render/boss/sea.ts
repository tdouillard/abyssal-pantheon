// Shared water for boss arenas: a dithered sea below the horizon, a glitter column under the light, and foam where limbs break the surface.
import { ditherGradient } from '../hub/kit';
import type { Frame } from './shapes';
import type { Ctx2D } from './types';

const GLITTER_STEP = 3;
const GLITTER_BASE = 0.02;
const GLITTER_RATE = 0.35;
const GLITTER_REACH_NEAR = 14;
const GLITTER_REACH_FAR = 70;
const FOAM_SIN = 1.5;

export interface SeaStyle {
  /** Design-space y of the horizon. */
  readonly horizon: number;
  /** Four water stops from the surface down to the deepest colour. */
  readonly stops: readonly [string, string, string, string];
  /** Colour of the glitter column under the light. */
  readonly glitter: string;
  /** Design-space x of the light column. */
  readonly lightX: number;
}

/** Paints the water below the horizon: a dithered gradient, a scattered glitter column, and sparse speckles. */
export function paintSea(ctx: Ctx2D, width: number, height: number, F: Frame, style: SeaStyle, rng: () => number): void {
  const top = F.p(0, style.horizon).y;
  ditherGradient(ctx, 0, top, width, height - top, [
    [0, style.stops[0]],
    [0.25, style.stops[1]],
    [0.7, style.stops[2]],
    [1, style.stops[3]],
  ]);
  const glowX = F.p(style.lightX, 0).x;
  for (let y = Math.ceil(top) + 2; y < height; y += GLITTER_STEP) {
    const depth = (y - top) / Math.max(1, height - top);
    const reach = F.r(GLITTER_REACH_NEAR) + F.r(GLITTER_REACH_FAR) * depth;
    for (let x = 0; x < width; x++) {
      const dx = Math.abs(x - glowX);
      const lit = dx < reach && rng() < GLITTER_RATE * (1 - dx / reach);
      if (lit || rng() < GLITTER_BASE) {
        ctx.fillStyle = lit ? style.glitter : style.stops[3];
        ctx.fillRect(x, y, 1 + Math.floor(rng() * 3), 1);
      }
    }
  }
}

/** A dotted foam line along a wave crest, broken so it reads as spray rather than a stroke. */
export function foamLine(ctx: Ctx2D, x0: number, x1: number, y: number, colour: string): void {
  ctx.fillStyle = colour;
  for (let x = Math.floor(x0); x <= x1; x++) {
    if (((x * 7) % 5) / 5 < 0.35) continue;
    ctx.fillRect(x, Math.round(y + Math.sin(x * 0.9) * FOAM_SIN), 1, 1);
  }
}

/** A foam ring where a limb leaves the water: a dithered arc narrowing from the limb's width. */
export function splash(ctx: Ctx2D, cx: number, cy: number, rx: number, colour: string): void {
  foamLine(ctx, cx - rx, cx + rx, cy, colour);
}
