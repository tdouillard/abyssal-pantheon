// A message bottle bobbing by the quay: an 8x16 pixel sprite with a dark outline, bright glass edge and paper roll, tilting slowly.
import { HUB_PIECES, type HubPalette } from '../types';
import type { WaterFrame } from './frame';
import { BOTTLE } from './tuning';

/** Sprite rows (8 wide); '.' is empty. Keys: c cork, o dark outline, G glass shade, g glass, h bright glass edge, p paper, r paper shade. */
const SPRITE: readonly string[] = [
  '  cccc  ',
  '  cccc  ',
  '  ohGo  ',
  '  ohGo  ',
  '  ohGo  ',
  ' ooGGoo ',
  'ohGGGGGo',
  'ohpppGGo',
  'ohprrGGo',
  'ohpppGGo',
  'ohGGGGgo',
  'ohGGGGgo',
  'ohGGGGgo',
  ' oGGGGo ',
  '  oooo  ',
  '   oo   ',
];
const GLINT_KEYS = 'hgG';
const SPRITE_WIDTH = 8;

/** Draws the bottle at its place: bobbing, tilting, and a glint running up the glass when reacted. */
export function drawBottle(frame: WaterFrame): void {
  const { x } = HUB_PIECES.bottle;
  const rows = SPRITE.length;
  const mid = (rows - 1) / 2;
  const bob = Math.round(Math.sin(frame.time * BOTTLE.bobRate) * BOTTLE.bob);
  const tilt = Math.sin(frame.time * BOTTLE.tiltRate);
  const glint = frame.react('bottle');
  const glintRow = glint === null ? -1 : Math.round(glint * (rows - 1));
  SPRITE.forEach((line, row) => {
    const shift = Math.round((tilt * (row - mid)) / mid);
    for (let col = 0; col < SPRITE_WIDTH; col++) {
      const key = line[col] ?? '.';
      if (key === '.') continue;
      const lit = row === glintRow && GLINT_KEYS.includes(key);
      frame.ctx.fillStyle = lit ? frame.palette.glow[2] : inkOf(key, frame.palette);
      frame.ctx.fillRect(x + col + shift, BOTTLE.top + row + bob, 1, 1);
    }
  });
}

/** Colour of a sprite key from the mood palette. */
function inkOf(key: string, palette: HubPalette): string {
  switch (key) {
    case 'c':
      return palette.brass[1];
    case 'o':
      return palette.water[2];
    case 'G':
      return palette.glow[0];
    case 'h':
      return palette.glow[2];
    case 'p':
      return palette.brass[2];
    case 'r':
      return palette.brass[1];
    default:
      return palette.glow[1];
  }
}
