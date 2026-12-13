// Deck life of the brigantine: barrels, a coiled rope, a deck lantern on a post, the cabin door on the stern castle and the ship's wheel on its roof.
import type { HubPalette } from '../types';
import { barrel, lantern } from './props';
import { ropeCoil } from './extras';
import { line, plotDisc, rect, tone, type Ctx } from './paint';

const BARRELS: readonly { readonly x: number; readonly y: number; readonly rx: number; readonly ry: number }[] = [
  { x: 518, y: 186, rx: 3, ry: 4 },
  { x: 528, y: 187, rx: 3, ry: 3.5 },
];
const COIL = { x: 580, y: 191 } as const;
const LANTERN_POST = { x: 560, top: 181, h: 7 } as const;
const LANTERN_AT = { x: 560, y: 178 } as const;
const DOOR = { x: 495, y: 187, w: 4, h: 8 } as const;
const WHEEL = { x: 478, y: 170, r: 4 } as const;
const SPOKES = 8;
const HUB_R = 1;

/** Paints the deck fittings above the rail and the stern castle's door and wheel. */
export function paintDeck(ctx: Ctx, p: HubPalette): void {
  for (const b of BARRELS) barrel(ctx, p, b.x, b.y, b.rx, b.ry);
  ropeCoil(ctx, p, COIL);
  rect(ctx, LANTERN_POST.x, LANTERN_POST.top, 1, LANTERN_POST.h, tone(p.wood, 1));
  lantern(ctx, p, LANTERN_AT.x, LANTERN_AT.y);
  cabinDoor(ctx, p);
  wheel(ctx, p);
}

/** A small plank door on the castle's face, with a brass knob and a light above. */
function cabinDoor(ctx: Ctx, p: HubPalette): void {
  rect(ctx, DOOR.x - 1, DOOR.y - 1, DOOR.w + 2, 1, tone(p.wood, 3));
  rect(ctx, DOOR.x, DOOR.y, DOOR.w, DOOR.h, tone(p.wood, 1));
  rect(ctx, DOOR.x, DOOR.y, 1, DOOR.h, tone(p.wood, 2));
  rect(ctx, DOOR.x + DOOR.w - 1, DOOR.y + 3, 1, 1, tone(p.brass, 2));
}

/** The ship's wheel on the castle roof: a rim ring, eight spokes and a brass hub. */
function wheel(ctx: Ctx, p: HubPalette): void {
  const { x, y, r } = WHEEL;
  rect(ctx, x - 1, y + r, 2, 2, tone(p.wood, 0));
  for (let k = 0; k < SPOKES; k++) {
    const a = (k * Math.PI * 2) / SPOKES;
    line(ctx, x, y, x + Math.cos(a) * (r - 1), y + Math.sin(a) * (r - 1), tone(p.wood, 2));
  }
  for (let dy = -r; dy <= r; dy++) {
    for (let dx = -r; dx <= r; dx++) {
      const d = Math.hypot(dx, dy);
      if (d <= r && d >= r - 1) rect(ctx, x + dx, y + dy, 1, 1, tone(p.wood, 3));
    }
  }
  plotDisc(ctx, x, y, HUB_R, tone(p.brass, 2));
}
