// Sky events of the hub: a shooting star and a lightning-lit giant behind the clouds, and a ghost ship drawn translucent over the town.
import { dot, ditherGlow } from '../kit';
import { plotDisc, rect } from '../near/paint';
import { AmbientKind, HUB_LINES, type AmbientEvent, type HubPalette } from '../types';

const GHOST = { fromX: -20, toX: 660, y: HUB_LINES.horizon - 2, mastH: 8, alpha: 0.85 } as const;
const STAR = { x0: 60, x1: 260, y0: 34, drop: 40, run: 90, tail: 6 } as const;
const GIANT = { x: 452, y: 58 } as const;
const GIANT_BLOBS: readonly { readonly dx: number; readonly dy: number; readonly r: number }[] = [
  { dx: 0, dy: 0, r: 16 },
  { dx: 0, dy: 36, r: 28 },
];
/** Lightning flashes as progress windows on the giant's lit silhouette. */
const FLASHES: readonly (readonly [number, number])[] = [
  [0.12, 0.16],
  [0.3, 0.33],
];
const GIANT_EYE_X = 7;
const GIANT_EYE_Y = 2;
const GIANT_EYE_R = 3;

/** Draws the sky events that are running. Called after the far life, before the harbour, so the town covers them. */
export function drawFarEvents(ctx: CanvasRenderingContext2D, p: HubPalette, events: readonly AmbientEvent[]): void {
  for (const event of events) {
    if (event.kind === AmbientKind.ShootingStar) shootingStar(ctx, p, event);
    if (event.kind === AmbientKind.StormGiant) stormGiant(ctx, p, event);
  }
}

/** The ghost ship passes over the town, translucent, with a green light at bow and stern. Drawn after the harbour. */
export function drawGhostShip(ctx: CanvasRenderingContext2D, p: HubPalette, events: readonly AmbientEvent[]): void {
  for (const event of events) {
    if (event.kind === AmbientKind.GhostShip) ghostShip(ctx, p, event);
  }
}

/** The ghost ship sails across the picture at the horizon line, faintly, so the town shows through it. */
function ghostShip(ctx: CanvasRenderingContext2D, p: HubPalette, event: AmbientEvent): void {
  const x = Math.round(GHOST.fromX + (GHOST.toX - GHOST.fromX) * event.progress);
  const y = GHOST.y;
  ctx.save();
  ctx.globalAlpha = GHOST.alpha;
  rect(ctx, x - 5, y, 11, 2, p.colossus[2]);
  rect(ctx, x, y - GHOST.mastH, 1, GHOST.mastH, p.colossus[2]);
  rect(ctx, x + 1, y - GHOST.mastH + 1, 4, 5, p.cloud[4]);
  ditherGlow(ctx, x - 5, y, 3, p.glow, 0.9);
  ditherGlow(ctx, x + 5, y, 3, p.glow, 0.9);
  ctx.restore();
}

/** A shooting star: a bright head with a short dotted tail, running down across the dusk sky. */
function shootingStar(ctx: CanvasRenderingContext2D, p: HubPalette, event: AmbientEvent): void {
  const hx = STAR.x0 + (STAR.x1 - STAR.x0) * event.seed + STAR.run * event.progress;
  const hy = STAR.y0 + STAR.drop * event.progress;
  for (let k = 0; k < STAR.tail; k++) {
    if (k % 2 === 1) continue;
    dot(ctx, hx - k * 2, hy - k, p.moon);
  }
  dot(ctx, hx, hy, p.stars);
}

/** A giant's head and shoulders in the storm clouds; lightning lights its silhouette and flashes its eyes. */
function stormGiant(ctx: CanvasRenderingContext2D, p: HubPalette, event: AmbientEvent): void {
  const lit = FLASHES.some(([from, to]) => event.progress >= from && event.progress < to);
  const body = lit ? p.cloud[3] : p.cloud[0];
  for (const blob of GIANT_BLOBS) plotDisc(ctx, GIANT.x + blob.dx, GIANT.y + blob.dy, blob.r, body);
  if (lit) {
    ditherGlow(ctx, GIANT.x - GIANT_EYE_X, GIANT.y + GIANT_EYE_Y, GIANT_EYE_R, p.glow, 1);
    ditherGlow(ctx, GIANT.x + GIANT_EYE_X, GIANT.y + GIANT_EYE_Y, GIANT_EYE_R, p.glow, 1);
  }
}

