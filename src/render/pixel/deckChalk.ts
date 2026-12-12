// Chalk outline of every board hex, drawn over the planks: brighter on the player's half, dashed so it reads as chalk.
import { BOARD } from '../../config/balance';
import { DECK } from '../../config/deck';
import { type Rgb } from '../../utils/color';
import { hexCorners, type BoardLayout, type Point } from '../layout';
import { type DeckPalette, type PixelBuffer } from './deckBuffer';

/** Paints the chalk outline of every hex on the board. */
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
