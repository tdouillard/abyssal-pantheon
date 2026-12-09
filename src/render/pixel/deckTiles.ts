// Deck-mode backdrop: paints the sea, hull, props and chalk grid at native size, in a fixed back-to-front order.
import { type BoardLayout } from '../layout';
import { DECK_PALETTE, PixelBuffer } from './deckBuffer';
import { deckHull } from './deckGeometry';
import { paintChalk, paintCrates, paintMast, paintRopes } from './deckProps';
import { paintHull, paintSea } from './deckSurface';

/** Paints the deck scene for a board layout at a native size. Deterministic: same inputs, same pixels. */
export function paintDeck(layout: BoardLayout, width: number, height: number): HTMLCanvasElement {
  const buf = new PixelBuffer(width, height);
  const hull = deckHull(layout);
  paintSea(buf, DECK_PALETTE);
  paintHull(buf, hull, DECK_PALETTE);
  paintMast(buf, hull, DECK_PALETTE);
  paintRopes(buf, hull, DECK_PALETTE);
  paintCrates(buf, hull, DECK_PALETTE);
  paintChalk(buf, layout, DECK_PALETTE);
  return buf.toCanvas();
}
