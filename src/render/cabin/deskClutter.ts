// Painted once: the desk's loose clutter around the log: unrolled map under stones, stacked books, coins, letters, tankard, sextant and spyglass.
import { tone } from './cabinPalette';
import { litBox, litEllipse, rimmedDisc } from './litShapes';
import type { Pixels } from './pixels';

const MAP = { x: 150, y: 282, w: 56, h: 26 } as const;
const COINS = { x: 430, y: 306 } as const;
const SEXTANT = { x: 520, y: 294, r: 9 } as const;

/** Every loose object on the desk top, back to front. */
export function paintDeskClutter(px: Pixels): void {
  paintMap(px);
  paintBooks(px);
  paintLetters(px);
  paintCoins(px);
  paintTankard(px);
  paintSextant(px);
  paintSpyglass(px);
}

/** Unrolled sea chart with a coastline, a red X and four iron stones holding its corners. */
function paintMap(px: Pixels): void {
  litBox(px, MAP.x, MAP.y, MAP.w, MAP.h, 'parchment', false);
  px.fill(MAP.x + 1, MAP.y + 1, MAP.w - 2, 1, tone('parchmentDark', 3));
  px.line(MAP.x + 6, MAP.y + 16, MAP.x + 16, MAP.y + 9, tone('ink', 1));
  px.line(MAP.x + 16, MAP.y + 9, MAP.x + 26, MAP.y + 16, tone('ink', 1));
  px.line(MAP.x + 26, MAP.y + 16, MAP.x + 38, MAP.y + 8, tone('ink', 1));
  px.line(MAP.x + 38, MAP.y + 8, MAP.x + 49, MAP.y + 14, tone('ink', 1));
  px.fill(MAP.x + 40, MAP.y + 17, 3, 3, tone('alertRed', 2));
  for (const [sx, sy] of [[MAP.x, MAP.y], [MAP.x + MAP.w, MAP.y], [MAP.x, MAP.y + MAP.h], [MAP.x + MAP.w, MAP.y + MAP.h]] as const) {
    rimmedDisc(px, sx, sy, 3, 'ironLight', 'iron');
  }
}

/** Three books stacked on the right of the log, each with a coloured spine line. */
function paintBooks(px: Pixels): void {
  litBox(px, 354, 304, 24, 8, 'cloth');
  litBox(px, 357, 297, 20, 7, 'clay');
  litBox(px, 355, 290, 22, 7, 'bandana');
  px.fill(355, 304, 24, 1, tone('cream', 3));
  px.fill(358, 297, 20, 1, tone('gold', 3));
}

/** Two letters and a red wax seal on the desk, one half-under the other. */
function paintLetters(px: Pixels): void {
  litBox(px, 440, 284, 10, 7, 'parchment', false);
  px.line(442, 287, 448, 287, tone('ink', 1));
  px.line(442, 289, 447, 289, tone('ink', 1));
  litBox(px, 443, 292, 9, 6, 'cream', false);
  px.fill(448, 293, 3, 3, tone('alertRed', 2));
}

/** A small mound of gold coins on the desk. */
function paintCoins(px: Pixels): void {
  litEllipse(px, COINS.x, COINS.y, 11, 4, 'gold');
  for (const [cx, cy] of [[424, 303], [432, 301], [438, 304], [428, 306]] as const) rimmedDisc(px, cx, cy, 2, 'gold', 'brassDark');
  px.fill(COINS.x - 4, COINS.y + 3, 9, 1, tone('brassDark', 1));
}

/** Pewter tankard with brass bands, a cream foam line and a handle. */
function paintTankard(px: Pixels): void {
  litBox(px, 458, 294, 12, 18, 'woodLight');
  px.fill(458, 292, 12, 2, tone('cream', 3));
  px.fill(458, 298, 12, 1, tone('brass', 3));
  px.fill(458, 306, 12, 1, tone('brass', 3));
  px.line(470, 298, 474, 298, tone('woodDark', 1));
  px.line(474, 298, 474, 306, tone('woodDark', 1));
  px.line(474, 306, 470, 306, tone('woodDark', 1));
}

/** Brass sextant: a rimmed dial with an index arm and a telescope. */
function paintSextant(px: Pixels): void {
  const { x, y, r } = SEXTANT;
  rimmedDisc(px, x, y, r, 'brass', 'brassDark');
  px.disc(x, y, r - 3, () => tone('woodDark', 2));
  for (let k = 0; k < 6; k++) {
    const a = (k * Math.PI) / 5 - Math.PI / 2;
    px.set(Math.round(x + (r - 2) * Math.cos(a)), Math.round(y + (r - 2) * Math.sin(a)), tone('brass', 5));
  }
  px.line(x, y, x + 7, y + 5, tone('brass', 4));
  px.line(x - 6, y - 5, x, y, tone('brassDark', 2));
}

/** A brass spyglass lying across the desk: tube, two rings and a dark lens end. */
function paintSpyglass(px: Pixels): void {
  px.stroke(538, 306, 574, 300, tone('brass', 3));
  px.line(538, 305, 574, 299, tone('brass', 5));
  px.fill(556, 302, 3, 3, tone('brassDark', 2));
  px.fill(572, 298, 3, 3, tone('ink', 1));
  px.set(538, 306, tone('ink', 0));
}
