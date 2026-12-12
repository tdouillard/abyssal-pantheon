// Paints the sea (dithered depth bands, streaks and glints) and the hull (planks, then the bulwark rails on each side).
import { DECK } from '../../config/deck';
import type { Rgb } from '../../utils/color';
import { hash } from './hash';
import { type DeckPalette, type PixelBuffer } from './deckBuffer';
import { hullHalfWidth, type DeckHull } from './deckGeometry';
import { plankColour } from './deckPlanks';
import { paintRails } from './deckRails';

const DITHER_CELLS = DECK.ditherSize * DECK.ditherSize;
const UNIT = 1;
/** Sea colour used only if the palette is broken. */
const FALLBACK_RGB: Rgb = [0, 0, 0];

/** Fills the whole buffer with the sea, then adds deep streaks and glints below the horizon. */
export function paintSea(buf: PixelBuffer, palette: DeckPalette): void {
  for (let y = 0; y < buf.height; y++) {
    for (let x = 0; x < buf.width; x++) buf.put(x, y, seaColour(palette.sea, x, y, buf.height));
  }
  paintTroughs(buf, palette);
  paintGlints(buf, palette);
}

/** Sea colour at a pixel: its depth band, or the next band where an ordered dither says so. */
function seaColour(ramp: readonly Rgb[], x: number, y: number, height: number): Rgb {
  const t = Math.min(1, y / (height * DECK.seaDepthShare)) * (ramp.length - UNIT);
  const band = Math.min(Math.floor(t), ramp.length - UNIT - UNIT);
  const cell = (y % DECK.ditherSize) * DECK.ditherSize + (x % DECK.ditherSize);
  const next = (t - band) * DITHER_CELLS > (DECK.bayer[cell] ?? 0);
  return ramp[next ? band + UNIT : band] ?? FALLBACK_RGB;
}

/** Short dark streaks in the water: they give the depth a grain before the moving crests are added. */
function paintTroughs(buf: PixelBuffer, palette: DeckPalette): void {
  for (let y = DECK.glintTop; y < buf.height; y++) {
    for (let x0 = 0; x0 < buf.width; x0 += DECK.troughCell) {
      if (hash(x0 / DECK.troughCell, y) >= DECK.troughChance) continue;
      const start = x0 + Math.floor(hash(y, x0) * DECK.troughCell);
      for (let k = 0; k < DECK.troughLength; k++) buf.put(start + k, y, palette.seaTrough, DECK.troughAlpha);
    }
  }
}

/** Sparse light glints below the horizon row. */
function paintGlints(buf: PixelBuffer, palette: DeckPalette): void {
  for (let y = DECK.glintTop + UNIT; y < buf.height; y++) {
    for (let x = 0; x < buf.width; x++) {
      if (hash(Math.floor(x / DECK.glintCell), y) >= DECK.glintChance) continue;
      for (let k = 0; k < DECK.glintLength; k++) buf.put(x + k, y, palette.seaGlint);
    }
  }
}

/** Paints each row of the deck inside the hull, plus the bulwark just outside its edges. */
export function paintHull(buf: PixelBuffer, hull: DeckHull, palette: DeckPalette): void {
  for (let y = Math.max(0, hull.tip); y < buf.height; y++) {
    const half = hullHalfWidth(hull, y);
    if (half < 0) continue;
    for (let x = Math.ceil(hull.centre - half); x <= Math.floor(hull.centre + half); x++) {
      buf.put(x, y, plankColour(hull, x, y, palette));
    }
    paintRails(buf, hull, y, half, palette);
  }
}
