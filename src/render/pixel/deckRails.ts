// Bulwark along both sides of the hull: a dark seam, a rail body with balusters crossing it, a lit cap rail and a shadow outside.
import { DECK } from '../../config/deck';
import { type Rgb } from '../../utils/color';
import { type DeckPalette, type PixelBuffer } from './deckBuffer';
import { type DeckHull } from './deckGeometry';

const SIDES = [-1, 1] as const;
/** Pixel offset (from the rail's outer edge) of the lit balusters' highlight column. */
const BALUSTER_LIT = 1;

/** Paints the bulwark on both sides of one row, where the hull is `half` wide. */
export function paintRails(buf: PixelBuffer, hull: DeckHull, y: number, half: number, palette: DeckPalette): void {
  for (const side of SIDES) {
    for (let k = 0; k < DECK.railWidth; k++) {
      buf.put(Math.round(hull.centre + side * (half + k)), y, railColour(k, y, palette));
    }
  }
}

/** Colour of rail pixel k (0 against the hull, railWidth-1 outermost) on row y. */
function railColour(k: number, y: number, palette: DeckPalette): Rgb {
  const last = DECK.railWidth - 1;
  if (k === 0 || k === last) return palette.seam;
  if (k === last - 1) return palette.cap;
  const phase = y % DECK.balusterSpacing;
  if (phase === 0) return palette.baluster;
  if (phase === BALUSTER_LIT && k === 2) return palette.cap;
  return palette.rail;
}
