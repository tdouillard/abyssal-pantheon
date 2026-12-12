// Plank surface of the deck: tone per plank joint, dark seams with lit lips, grain, knots, nail heads, worn paths and stains.
import { DECK } from '../../config/deck';
import { type Rgb } from '../../utils/color';
import { hash } from './hash';
import { woodTone, type DeckPalette, type PixelBuffer } from './deckBuffer';
import { inHull, plankCell, type DeckHull, type PlankCell } from './deckGeometry';

/** Plank-tone indices into the six-step ramp (0 darkest, 2 base, 5 specular). */
const SEAM_TONE = 0;
const GRAIN_TONE = 1;
const LIP_TONE = 3;
const KNOT_LIT_TONE = 3;
const WORN_LIFT = 1;
/** Squared radii (in pixels) of a knot's dark core and its darker ring. */
const KNOT_CORE_D2 = 1;
const KNOT_RING_D2 = 4;
const KNOT_MARGIN = 6;
const LIP_ROW = 1;
const LIP_COLUMN = 1;
const DARK_EDGE_COLUMN = 0;
const UNIT = 1;

/** Colour of one deck pixel: nail heads, seams and joints, lit lips, knots, grain, then the plank's own tone. */
export function plankColour(hull: DeckHull, x: number, y: number, palette: DeckPalette): Rgb {
  const cell = plankCell(hull, x, y);
  if (isNailHead(cell)) return palette.nail;
  const joint = hash(cell.plank, cell.joint + DECK.jointSeed) < DECK.jointShare;
  if (cell.lx === DARK_EDGE_COLUMN && hash(cell.plank, DECK.seamSeed) < DECK.seamShare) return woodTone(palette, SEAM_TONE);
  if (joint && cell.ly === 0) return woodTone(palette, SEAM_TONE);
  if (joint && cell.ly === LIP_ROW) return woodTone(palette, LIP_TONE);
  if (cell.lx === DARK_EDGE_COLUMN) return woodTone(palette, GRAIN_TONE);
  const knot = knotColour(cell, palette);
  if (knot) return knot;
  if (cell.lx === LIP_COLUMN) return woodTone(palette, LIP_TONE);
  if (grainLine(cell, y)) return woodTone(palette, GRAIN_TONE);
  return woodTone(palette, plankTone(hull, cell, x));
}

/** Nail heads sit inset from both plank edges, on a few joints. */
function isNailHead(cell: PlankCell): boolean {
  const spot = DECK.nailSpot;
  const onRow = cell.ly >= spot.top && cell.ly < spot.bottom;
  const onEdge = cell.lx === spot.inset || cell.lx === DECK.plankWidth - spot.inset;
  return onRow && onEdge && hash(cell.plank + DECK.nailSeed, cell.joint) < DECK.nailShare;
}

/** Base tone of a plank joint, one step lighter on the worn centre path. */
function plankTone(hull: DeckHull, cell: PlankCell, x: number): number {
  const { low, high } = DECK.plankTones;
  const base = low + Math.floor(hash(cell.plank, cell.joint) * (high - low + UNIT));
  const worn = Math.abs(x - hull.centre) < DECK.wornPathHalf;
  return base + (worn ? WORN_LIFT : 0);
}

/** One grain line per plank, broken into runs of grainRun pixels; each run carries a line on grainShare. */
function grainLine(cell: PlankCell, y: number): boolean {
  const column = 2 + Math.floor(hash(cell.plank, DECK.grainSeed) * 3);
  if (cell.lx !== column) return false;
  return hash(cell.plank + DECK.grainSeed, Math.floor(y / DECK.grainRun)) < DECK.grainShare;
}

/** A knot in some joints: a dark core, a darker ring, and a lit lower lip. */
function knotColour(cell: PlankCell, palette: DeckPalette): Rgb | null {
  if (hash(cell.plank + DECK.knotSeed, cell.joint) >= DECK.knotShare) return null;
  const span = DECK.jointSpacing - KNOT_MARGIN * 2;
  const cy = KNOT_MARGIN + Math.floor(hash(cell.plank, cell.joint + DECK.knotSeed) * span);
  const cx = Math.floor(DECK.plankWidth / 2);
  const dx = cell.lx - cx;
  const dy = cell.ly - cy;
  const d2 = dx * dx + dy * dy;
  if (d2 <= KNOT_CORE_D2) return woodTone(palette, SEAM_TONE);
  if (d2 <= KNOT_RING_D2) return woodTone(palette, GRAIN_TONE);
  if (d2 <= KNOT_RING_D2 + UNIT + UNIT && dy > 0) return woodTone(palette, KNOT_LIT_TONE);
  return null;
}

/** Dark stains: a few blotches per grid cell, blended over the planks and clipped to the hull. */
export function paintStains(buf: PixelBuffer, hull: DeckHull, palette: DeckPalette): void {
  const cell = DECK.stainCell;
  for (let row = Math.max(0, Math.floor(hull.tip / cell)); row * cell < buf.height; row++) {
    for (let col = 0; col * cell < hull.right - hull.left; col++) {
      if (hash(col + DECK.stainSeed, row) >= DECK.stainShare) continue;
      const cx = hull.left + col * cell + Math.floor(hash(col, row + UNIT) * cell);
      const cy = row * cell + Math.floor(hash(col + UNIT, row) * cell);
      const radius = DECK.stainRadius + Math.floor(hash(row, col) * (DECK.stainSpread + UNIT));
      paintBlotch(buf, hull, cx, cy, radius, palette.stain);
    }
  }
}

function paintBlotch(buf: PixelBuffer, hull: DeckHull, cx: number, cy: number, radius: number, colour: Rgb): void {
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      if (dx * dx + dy * dy > radius * radius) continue;
      if (inHull(hull, cx + dx, cy + dy)) buf.put(cx + dx, cy + dy, colour, DECK.stainAlpha);
    }
  }
}
