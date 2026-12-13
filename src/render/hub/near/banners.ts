// Waving cloth: banner and pennant sprites, cached per mood and redrawn each frame as columns shifted by a sine wave; their poles are static.
import { hubCanvas, type HubPalette } from '../types';
import { plotDisc, line, rect, tone, type Ctx } from './paint';

export type ClothKind = 'trident' | 'anchor' | 'pennant';

/** A piece of cloth that waves: its top-left corner, size and sigil. */
export interface Cloth {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
  readonly kind: ClothKind;
}

const WAVE_RATE = 2.4;
const WAVE_PHASE = 0.8;
const WAVE_BASE = 0.5;
const WAVE_EDGE = 0.8;
const CLOTH_INDEX_PHASE = 1.9;
const POLE_X = 7;
const POLE_TOP = 150;
const POLE_BOTTOM = 214;
const BAR_Y = 152;
const WING_BARS: readonly number[] = [214, 326];
const WING_BAR_Y = 154;
const WING_BAR_W = 14;

export const CLOTHS: readonly Cloth[] = [
  { x: 9, y: 155, w: 11, h: 27, kind: 'trident' },
  { x: 216, y: 155, w: 10, h: 30, kind: 'anchor' },
  { x: 327, y: 155, w: 10, h: 30, kind: 'anchor' },
  { x: 541, y: 56, w: 8, h: 5, kind: 'pennant' },
];

const cache = new Map<string, readonly HTMLCanvasElement[]>();

/** Static poles, crossbars and hangers that the cloth sprites hang from. */
export function paintClothRigs(ctx: Ctx, p: HubPalette): void {
  rect(ctx, POLE_X, POLE_TOP, 2, POLE_BOTTOM - POLE_TOP, tone(p.wood, 1));
  rect(ctx, POLE_X, POLE_TOP, 1, POLE_BOTTOM - POLE_TOP, tone(p.wood, 3));
  rect(ctx, POLE_X - 2, POLE_BOTTOM - 6, 6, 6, tone(p.stone, 2));
  rect(ctx, 4, BAR_Y, 22, 2, tone(p.wood, 2));
  rect(ctx, 4, BAR_Y, 22, 1, tone(p.wood, 3));
  line(ctx, 22, BAR_Y + 2, 22, BAR_Y + 4, tone(p.wood, 0));
  for (const x of WING_BARS) {
    rect(ctx, x, WING_BAR_Y, WING_BAR_W, 1, tone(p.wood, 2));
    rect(ctx, x, WING_BAR_Y - 1, 1, 1, tone(p.brass, 0));
    rect(ctx, x + WING_BAR_W - 1, WING_BAR_Y - 1, 1, 1, tone(p.brass, 0));
  }
}

/** Redraws every cloth for this frame: each column is copied with a small vertical sine offset. */
export function drawCloths(ctx: Ctx, p: HubPalette, moodId: string, time: number): void {
  const sprites = spritesFor(moodId, p);
  CLOTHS.forEach((cloth, i) => {
    const sprite = sprites[i];
    if (!sprite) return;
    for (let col = 0; col < cloth.w; col++) {
      const edge = WAVE_BASE + (col / cloth.w) * WAVE_EDGE;
      const off = Math.round(Math.sin(time * WAVE_RATE + col * WAVE_PHASE + i * CLOTH_INDEX_PHASE) * edge);
      ctx.drawImage(sprite, col, 0, 1, cloth.h, cloth.x + col, cloth.y + off, 1, cloth.h);
    }
  });
}

function spritesFor(moodId: string, p: HubPalette): readonly HTMLCanvasElement[] {
  const hit = cache.get(moodId);
  if (hit) return hit;
  const made = CLOTHS.map((cloth) => paintCloth(cloth, p));
  cache.set(moodId, made);
  return made;
}

/** One cloth sprite: lit left edge, shaded right, dark hem and the sigil in brass. */
function paintCloth(cloth: Cloth, p: HubPalette): HTMLCanvasElement {
  const { canvas, ctx } = hubCanvas(cloth.w, cloth.h);
  for (let x = 0; x < cloth.w; x++) {
    for (let y = 0; y < cloth.h; y++) {
      const lit = x < cloth.w / 2 ? 2 : 1;
      const hem = y >= cloth.h - 1 || (cloth.kind === 'pennant' && y > cloth.h - 2 - Math.floor(x / 2));
      rect(ctx, x, y, 1, 1, hem ? tone(p.cloth, 0) : tone(p.cloth, lit));
    }
  }
  if (cloth.kind === 'pennant') return canvas;
  const cx = Math.floor(cloth.w / 2);
  if (cloth.kind === 'anchor') anchorSigil(ctx, p, cx, cloth.h);
  else tridentSigil(ctx, p, cx, cloth.h);
  return canvas;
}

/** A brass anchor: ring, shank, stock and curved flukes. */
function anchorSigil(ctx: Ctx, p: HubPalette, cx: number, h: number): void {
  const brass = tone(p.brass, 2);
  plotDisc(ctx, cx, 4, 1, brass);
  line(ctx, cx, 6, cx, h - 8, brass);
  line(ctx, cx - 2, 9, cx + 2, 9, brass);
  line(ctx, cx - 4, h - 9, cx, h - 6, brass);
  line(ctx, cx + 4, h - 9, cx, h - 6, brass);
  line(ctx, cx - 4, h - 9, cx - 4, h - 12, brass);
  line(ctx, cx + 4, h - 9, cx + 4, h - 12, brass);
}

/** A brass trident: three prongs on a shaft with a crossbar. */
function tridentSigil(ctx: Ctx, p: HubPalette, cx: number, h: number): void {
  const brass = tone(p.brass, 2);
  line(ctx, cx, 8, cx, h - 6, brass);
  line(ctx, cx - 3, 4, cx - 3, 8, brass);
  line(ctx, cx + 3, 4, cx + 3, 8, brass);
  line(ctx, cx - 3, 8, cx + 3, 8, brass);
  line(ctx, cx - 2, 12, cx + 2, 12, brass);
}
