// The back row of the town: small houses on the quay's rim that peek between the foreground pieces and are hazed to sit behind them.
import { hazeBox } from '../kit';
import { HUB_NATIVE, type HubPalette } from '../types';
import { masonry, slate } from './masonry';
import { polyMask, rect, rectMask, solid, tone, type Ctx } from './paint';

const SEED = 900;
const HAZE_BAND = { y: 130, h: 84 } as const;
const HAZE_LEVEL = 0.25;
const ROOF_OVERHANG = 1;
const WINDOW_OFFSET = 3;
const WINDOW_W = 2;
const WINDOW_H = 3;
const WINDOW_TOP = 4;

interface House {
  readonly x: number;
  readonly w: number;
  readonly apex: number;
  readonly eave: number;
  readonly wood: boolean;
  readonly lit: number;
}

const HOUSES: readonly House[] = [
  { x: 80, w: 16, apex: 158, eave: 172, wood: true, lit: 1 },
  { x: 156, w: 40, apex: 146, eave: 170, wood: false, lit: 2 },
  { x: 356, w: 10, apex: 164, eave: 180, wood: true, lit: 0 },
  { x: 416, w: 16, apex: 158, eave: 174, wood: false, lit: 1 },
];

/** Paints the town's rear houses, then hazes their band toward the sky so they recede. Call first, on an empty canvas. */
export function paintTown(ctx: Ctx, p: HubPalette, storm: boolean): void {
  HOUSES.forEach((house, i) => drawHouse(ctx, p, house, storm, SEED + i * 10));
  hazeBox(ctx, 0, HAZE_BAND.y, HUB_NATIVE.width, HAZE_BAND.h, p.haze, () => HAZE_LEVEL);
}

/** One house: a wall (timber or stone), a slate roof and its lit windows. */
function drawHouse(ctx: Ctx, p: HubPalette, h: House, storm: boolean, seed: number): void {
  const body = rectMask(h.x, h.eave, h.w, 214 - h.eave);
  if (h.wood) solid(ctx, body, p.wood, seed);
  else masonry(ctx, body, p.stone, seed);
  const roof = polyMask([
    [h.x - ROOF_OVERHANG, h.eave],
    [h.x + h.w / 2, h.apex],
    [h.x + h.w + ROOF_OVERHANG, h.eave],
  ]);
  slate(ctx, roof, p.roof, p.moss, seed + 1, storm);
  for (let k = 0; k < h.lit; k++) {
    const wx = k === 0 ? h.x + WINDOW_OFFSET : h.x + h.w - WINDOW_OFFSET - WINDOW_W;
    rect(ctx, wx, h.eave + WINDOW_TOP, WINDOW_W, WINDOW_H, tone(p.lamp, 1));
  }
}
