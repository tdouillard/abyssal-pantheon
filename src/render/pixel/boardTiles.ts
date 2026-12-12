// Pixel hex board: bevelled flagstones with grout, cracks and moss, toned per world and tinted per half.
import { BOARD } from '../../config/balance';
import type { WorldDef } from '../../core/content/world';
import { mixHex } from '../../utils/color';
import { makeCanvas } from '../color';
import { hexToScreen, TILT, type BoardLayout } from '../layout';
import { TEAM_COLOR } from '../unitArt';
import { hash } from './hash';
import { rampOf, toneOf } from './ramp';

const SQRT3 = Math.sqrt(3);
const TILE_INSET = 0.96;
/** Crisp dark rim one pixel wide, then a lit or shaded bevel up to BEVEL_PX deep. */
const RIM_PX = 1;
const BEVEL_PX = 3;
const RIM_DARKEN = 1.5;
const BASE_TONE = 2;
const TILE_ALPHA = 225;
const GROUT_ALPHA = 235;
const TEAM_TINT = 0.08;
const MOSS_SHARE = 0.06;
/** Share of 4x2 pixel clusters a shade darker: stone texture without noise. */
const SPECKLE = 0.08;
const CRACK_SHARE = 0.35;
const BLACK = '#000000';

interface Hit {
  col: number;
  row: number;
  dx: number;
  dy: number;
  edge: number;
}

/** Which hex a pixel falls in (with how far it is from that hex's edge), or null for grout. */
function hexAt(layout: BoardLayout, x: number, y: number): Hit | null {
  const r = layout.radius * TILE_INSET;
  const rowGuess = Math.round((y - layout.originY) / (1.5 * layout.radius * TILT));
  for (let row = rowGuess - 1; row <= rowGuess + 1; row++) {
    if (row < 0 || row >= BOARD.totalRows) continue;
    const colGuess = Math.round((x - layout.originX - (row % 2 ? (SQRT3 * layout.radius) / 2 : 0)) / (SQRT3 * layout.radius));
    for (let col = colGuess - 1; col <= colGuess + 1; col++) {
      if (col < 0 || col >= BOARD.cols) continue;
      const c = hexToScreen(layout, { col, row });
      const dx = x + 0.5 - c.x;
      const dy = (y + 0.5 - c.y) / TILT;
      const edge = Math.min((SQRT3 / 2) * r - Math.abs(dx), r - Math.abs(dy) - Math.abs(dx) / SQRT3);
      if (edge >= 0) return { col, row, dx, dy, edge };
    }
  }
  return null;
}

/** Hairline crack: a pixel lies on it when it is close to a slanted line through the tile. */
function onCrack(hit: Hit, seed: number): boolean {
  const angle = seed * Math.PI;
  const offset = (seed - 0.5) * 6;
  return Math.abs(hit.dx * Math.sin(angle) - hit.dy * Math.cos(angle) - offset) < 0.5 && Math.abs(hit.dy) < 6;
}

/** Tone of one tile pixel: rim, bevel light from the top-left, a faint inner texture and per-tile variation. */
function tileTone(hit: Hit, x: number, y: number): number {
  const seed = hash(hit.col * 31 + 7, hit.row * 17 + 3);
  let tone = BASE_TONE + (hash(x >> 1, y >> 1) < SPECKLE ? -1 : 0) + (seed < 0.3 ? -0.6 : seed > 0.8 ? 0.6 : 0);
  if (hit.edge < RIM_PX) return tone - RIM_DARKEN;
  if (hit.edge < BEVEL_PX) tone += hit.dx + hit.dy * 1.5 < 0 ? 1 : -1;
  if (seed < CRACK_SHARE && onCrack(hit, hash(hit.row, hit.col))) tone -= 1.5;
  return tone;
}

/** Paints the board at native size; transparent outside the hexes' surroundings. */
export function paintBoardTiles(layout: BoardLayout, world: WorldDef, width: number, height: number): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(width, height);
  const image = ctx.createImageData(canvas.width, canvas.height);
  const stone = mixHex(world.palette.mid, world.palette.base, 0.45);
  const halves = [rampOf(mixHex(stone, TEAM_COLOR.enemy, TEAM_TINT)), rampOf(mixHex(stone, TEAM_COLOR.player, TEAM_TINT))];
  const grout = rampOf(mixHex(stone, BLACK, 0.4));
  const moss = rampOf(mixHex(world.palette.accentB, stone, 0.5));
  const top = Math.floor(hexToScreen(layout, { col: 0, row: 0 }).y - layout.radius * TILT - 2);
  const bottom = Math.ceil(hexToScreen(layout, { col: 0, row: BOARD.totalRows - 1 }).y + layout.radius * TILT + 2);
  const left = Math.floor(layout.originX - layout.radius * SQRT3 * 0.5 - 2);
  const right = Math.ceil(layout.originX + layout.radius * SQRT3 * BOARD.cols + 2);
  for (let y = Math.max(0, top); y < Math.min(canvas.height, bottom); y++) {
    for (let x = Math.max(0, left); x < Math.min(canvas.width, right); x++) {
      const hit = hexAt(layout, x, y);
      const i = (y * canvas.width + x) * 4;
      if (!hit) {
        const near = hexAt({ ...layout, radius: layout.radius / TILE_INSET }, x, y);
        if (!near) continue;
        const c = toneOf(hash(x, y) < MOSS_SHARE ? moss : grout, 1);
        image.data.set([c[0], c[1], c[2], GROUT_ALPHA], i);
        continue;
      }
      const c = toneOf(halves[hit.row >= BOARD.playerRows ? 1 : 0] ?? grout, tileTone(hit, x, y));
      image.data.set([c[0], c[1], c[2], TILE_ALPHA], i);
    }
  }
  ctx.putImageData(image, 0, 0);
  return canvas;
}
