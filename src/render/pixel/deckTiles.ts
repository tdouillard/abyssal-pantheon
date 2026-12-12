// Deck-mode backdrop: paints the sea, hull, props and chalk grid at native size, in a fixed back-to-front order.
import { type BoardLayout } from '../layout';
import { DECK_PALETTE, PixelBuffer } from './deckBuffer';
import { deckScene } from './deckAnchors';
import { paintChalk } from './deckChalk';
import { paintGear } from './deckGear';
import { paintMast, paintCrates, paintRigging, paintRopes } from './deckProps';
import { paintHull, paintSea } from './deckSurface';
import { paintStains } from './deckPlanks';

/** Paints the static deck scene for a board layout at a native size. Deterministic: same inputs, same pixels. */
export function paintDeck(layout: BoardLayout, width: number, height: number): HTMLCanvasElement {
  const buf = new PixelBuffer(width, height);
  const { hull, anchors } = deckScene(layout, width, height);
  paintSea(buf, DECK_PALETTE);
  paintHull(buf, hull, DECK_PALETTE);
  paintStains(buf, hull, DECK_PALETTE);
  paintRigging(buf, anchors, DECK_PALETTE);
  paintMast(buf, anchors, DECK_PALETTE);
  paintRopes(buf, anchors, DECK_PALETTE);
  paintCrates(buf, anchors.crates, DECK_PALETTE);
  paintGear(buf, anchors, DECK_PALETTE);
  paintChalk(buf, layout, DECK_PALETTE);
  return buf.toCanvas();
}
