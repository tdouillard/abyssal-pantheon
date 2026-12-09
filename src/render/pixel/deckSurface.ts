// Paints the sea (dithered depth bands with glints) and the hull (planks, joints, nails and bulwark rails).
import { DECK } from '../../config/deck';
import type { Rgb } from '../../utils/color';
import { hash } from './hash';
import { type DeckPalette, type PixelBuffer } from './deckBuffer';
import { hullHalfWidth, plankCell, type DeckHull } from './deckGeometry';

const DITHER_CELLS = DECK.ditherSize * DECK.ditherSize;
/** One index step (next sea band, plank tone, rail edge). */
const UNIT = 1;
/** Plank tone used when a palette index is missing: only reachable with a broken palette. */
const FALLBACK_RGB: Rgb = [0, 0, 0];

/** Fills the whole buffer with the sea, then sprinkles glints below the horizon. */
export function paintSea(buf: PixelBuffer, palette: DeckPalette): void {
  for (let y = 0; y < buf.height; y++) {
    for (let x = 0; x < buf.width; x++) {
      buf.put(x, y, seaColour(palette.sea, x, y, buf.height));
      if (y > DECK.glintTop && hash(Math.floor(x / DECK.glintCell), y) < DECK.glintChance) {
        for (let k = 0; k < DECK.glintLength; k++) buf.put(x + k, y, palette.seaGlint);
      }
    }
  }
}

/** Sea colour at a pixel: its depth band, or the next band where an ordered dither says so. */
function seaColour(ramp: readonly Rgb[], x: number, y: number, height: number): Rgb {
  const t = Math.min(1, y / (height * DECK.seaDepthShare)) * (ramp.length - UNIT);
  const band = Math.min(Math.floor(t), ramp.length - UNIT - UNIT);
  const cell = (y % DECK.ditherSize) * DECK.ditherSize + (x % DECK.ditherSize);
  const next = (t - band) * DITHER_CELLS > (DECK.bayer[cell] ?? 0);
  return ramp[next ? band + UNIT : band] ?? FALLBACK_RGB;
}

/** Paints each row of the deck inside the hull, plus the rails just outside its edges. */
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

/**
 * Colour of one deck pixel. Most plank edges and joints are left out (hash-gated), so planks read as soft value
 * bands. Order: nail heads, seams and joints, the faint lit edge, grain, then the plank's own tone.
 */
function plankColour(hull: DeckHull, x: number, y: number, palette: DeckPalette): Rgb {
  const cell = plankCell(hull, x, y);
  const spot = DECK.nailSpot;
  const onNailRow = cell.ly >= spot.top && cell.ly < spot.bottom && (cell.lx === spot.inset || cell.lx === DECK.plankWidth - spot.inset);
  if (onNailRow && hash(cell.plank + DECK.nailSeed, cell.joint) < DECK.nailShare) return palette.nail;
  if (cell.lx === 0 && hash(cell.plank, DECK.seamSeed) < DECK.seamShare) return palette.plankSeam;
  if (cell.ly < UNIT && hash(cell.plank, cell.joint + DECK.jointSeed) < DECK.jointShare) return palette.plankSeam;
  if (cell.lx === UNIT) return palette.plankEdge;
  if (hash(Math.floor(x / DECK.grainCell), y) < DECK.grainShare) return palette.wood[0] ?? palette.seam;
  const tone = 1 + Math.floor(hash(cell.plank, cell.joint) * (palette.wood.length - UNIT));
  return palette.wood[tone] ?? palette.seam;
}

/** Dark rail just outside each side of the hull: a seam line inside, a lit top edge outside. */
function paintRails(buf: PixelBuffer, hull: DeckHull, y: number, half: number, palette: DeckPalette): void {
  for (const side of [-1, 1]) {
    for (let k = 0; k < DECK.railWidth; k++) {
      const colour = k === 0 ? palette.seam : k === DECK.railWidth - UNIT ? palette.highlight : palette.rail;
      buf.put(Math.round(hull.centre + side * (half + k)), y, colour);
    }
  }
}
