// Deck props (mast foot, coiled rope, crates) and the chalked hex grid drawn over the planks.
import { BOARD } from '../../config/balance';
import { DECK } from '../../config/deck';
import { type Rgb } from '../../utils/color';
import { hexCorners, TILT, type BoardLayout, type Point } from '../layout';
import { type DeckPalette, type PixelBuffer } from './deckBuffer';
import { type DeckHull } from './deckGeometry';

const TAU = Math.PI * 2;

/** Dark mast foot near the bow: a seam ring with a wood cap that sits slightly higher. */
export function paintMast(buf: PixelBuffer, hull: DeckHull, palette: DeckPalette): void {
  const { drop, radius, capRadius, capRise } = DECK.mast;
  buf.disc(hull.centre, hull.tip + drop, radius, palette.seam);
  buf.disc(hull.centre, hull.tip + drop - capRise, capRadius, palette.wood[0] ?? palette.seam);
}

/** Three coiled rope rings in the bottom-left corner, squashed by the board tilt. */
export function paintRopes(buf: PixelBuffer, hull: DeckHull, palette: DeckPalette): void {
  for (const radius of DECK.ringRadii) {
    paintRing(buf, hull.left + DECK.ringInset, buf.height - DECK.ringDrop, radius, palette.rope);
  }
}

function paintRing(buf: PixelBuffer, cx: number, cy: number, radius: number, colour: Rgb): void {
  for (let a = 0; a < TAU; a += DECK.ringStep) {
    buf.put(cx + Math.cos(a) * radius, cy + Math.sin(a) * radius * TILT, colour);
  }
}

/** Two crates on the right margin, each framed in seam, lit along its top edge. */
export function paintCrates(buf: PixelBuffer, hull: DeckHull, palette: DeckPalette): void {
  for (const crate of DECK.crates) {
    const x = hull.right - crate.right - DECK.crateReach;
    const y = hull.top + crate.down - DECK.crateReach;
    paintCrate(buf, x, y, palette);
  }
}

function paintCrate(buf: PixelBuffer, x: number, y: number, palette: DeckPalette): void {
  const inset = DECK.crateInset;
  const innerW = DECK.crateWidth - inset * 2;
  buf.rect(x, y, DECK.crateWidth, DECK.crateHeight, palette.seam);
  buf.rect(x + inset, y + inset, innerW, DECK.crateHeight - inset * 2, palette.crate);
  buf.rect(x + inset, y + inset, innerW, 1, palette.highlight);
}

/** Chalk outline of every board hex: brighter on the player's half, dashed so it reads as chalk. */
export function paintChalk(buf: PixelBuffer, layout: BoardLayout, palette: DeckPalette): void {
  for (let row = 0; row < BOARD.totalRows; row++) {
    const alpha = row >= BOARD.playerRows ? DECK.chalkAlpha.player : DECK.chalkAlpha.enemy;
    for (let col = 0; col < BOARD.cols; col++) {
      const corners = hexCorners(layout, { col, row }, DECK.chalkInset);
      corners.forEach((corner, i) => chalkEdge(buf, corner, corners[(i + 1) % corners.length] ?? corner, palette.chalk, alpha));
    }
  }
}

/** One dashed edge: every chalkDash-th pixel is skipped. */
function chalkEdge(buf: PixelBuffer, a: Point, b: Point, colour: Rgb, alpha: number): void {
  const steps = Math.max(1, Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y)));
  for (let i = 0; i <= steps; i++) {
    if (i % DECK.chalkDash === DECK.chalkDash - 1) continue;
    const t = i / steps;
    buf.put(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, colour, alpha);
  }
}
