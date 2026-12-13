// Boss arena backdrops: lair gradient, dithered backlight, depth haze and the calm dark zone behind the board.
import { BOSS_ZONE } from '../../config/art';
import { ditherGlow, ditherGradient, hazeBox, Mask } from '../hub/kit';
import type { Point } from '../layout';
import { polyMaskBox } from './anatomy';
import { fillMask, polyMask } from './shapes';
import type { Ctx2D, Tones3 } from './types';

const LAIR_MID = 0.5;
const TWO_PI = Math.PI * 2;
const LOBE_SCALE = 0.45;

/** A scalloped billow (ink cloud, storm bank): a core ellipse with round lobes along its edge. */
export function billow(ctx: Ctx2D, width: number, height: number, cx: number, cy: number, rx: number, ry: number, lobes: number, colour: string): void {
  const x0 = Math.max(0, Math.floor(cx - rx * 1.3));
  const y0 = Math.max(0, Math.floor(cy - ry * 1.5));
  const x1 = Math.min(width, Math.ceil(cx + rx * 1.3));
  const y1 = Math.min(height, Math.ceil(cy + ry * 1.5));
  const mask = Mask.draw(x0, y0, Math.max(1, x1 - x0), Math.max(1, y1 - y0), (c) => {
    c.beginPath();
    c.ellipse(cx, cy, rx, ry, 0, 0, TWO_PI);
    c.fill();
    for (let i = 0; i < lobes; i++) {
      const a = (i / lobes) * TWO_PI;
      const lr = Math.min(rx, ry) * (LOBE_SCALE + 0.15 * Math.sin(i * 2.7));
      c.beginPath();
      c.arc(cx + Math.cos(a) * rx * 0.9, cy + Math.sin(a) * ry * 0.9, lr, 0, TWO_PI);
      c.fill();
    }
  });
  fillMask(ctx, mask, colour);
}

/** A jagged foreground rock or timber in the bottom corners: crisp, dark, the nearest layer of the arena. */
export function framing(ctx: Ctx2D, width: number, height: number, points: readonly Point[], colour: string): void {
  fillMask(ctx, polyMaskBox(points, width, height), colour);
}

/** Fills the whole arena with the lair gradient (top, middle, bottom stops). */
export function lairGradient(ctx: Ctx2D, width: number, height: number, lair: readonly [string, string, string]): void {
  ditherGradient(ctx, 0, 0, width, height, [
    [0, lair[0]],
    [LAIR_MID, lair[1]],
    [1, lair[2]],
  ]);
}

/** A big dithered light source behind the boss, centred at (cx, cy) with radius r. */
export function backlight(ctx: Ctx2D, cx: number, cy: number, r: number, halo: Tones3, strength = 1): void {
  ditherGlow(ctx, cx, cy, r, halo, strength);
}

/** Pushes everything below `fromY` toward the fog colour, deeper toward the bottom (depth haze). */
export function depthHaze(ctx: Ctx2D, width: number, height: number, colour: string, fromY: number, strength: number): void {
  hazeBox(ctx, 0, 0, width, height, colour, (_x, y) => (y <= fromY ? 0 : strength * ((y - fromY) / Math.max(1, height - fromY))));
}

/** Haze over the whole arena at a constant strength (for mid-distance layers). */
export function hazeAll(ctx: Ctx2D, width: number, height: number, colour: string, strength: number): void {
  hazeBox(ctx, 0, 0, width, height, colour, () => strength);
}

/** Darkens the board zone with a soft edge, so tiny units read against the calm area. */
export function calmZone(ctx: Ctx2D, width: number, height: number, colour: string): void {
  const { x0, x1, y0, y1, edge, strength } = BOSS_ZONE;
  hazeBox(ctx, 0, 0, width, height, colour, (x, y) => {
    const dx = Math.max(x0 - x, 0, x - x1);
    const dy = Math.max(y0 - y, 0, y - y1);
    return strength * Math.max(0, 1 - Math.hypot(dx, dy) / edge);
  });
}

/** Solid silhouette filled from a polygon, crisp (no antialiasing). */
export function silhouette(ctx: Ctx2D, width: number, height: number, points: readonly Point[], colour: string): void {
  fillMask(ctx, polyMask(width, height, points), colour);
}

/** Scatters single pixels (stars, marine snow, plankton) across the arena, from a seeded source. */
export function specks(ctx: Ctx2D, width: number, height: number, rng: () => number, count: number, colours: readonly string[]): void {
  for (let i = 0; i < count; i++) {
    ctx.fillStyle = colours[Math.floor(rng() * colours.length)] ?? colours[0] ?? '#ffffff';
    ctx.fillRect(Math.floor(rng() * width), Math.floor(rng() * height), 1, 1);
  }
}
