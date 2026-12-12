// Animated water beside the hull: crest dashes rolling along each open-sea row, and foam flecks along the bulwark.
import { DECK } from '../../config/deck';
import { type DeckPalette, type PixelBuffer } from './deckBuffer';
import { hullHalfWidth, isSea, type DeckHull } from './deckGeometry';
import { hash } from './hash';

const UNIT = 1;
const SIDES = [-1, 1] as const;
const FOAM_JITTER = 2;

/** Crest dashes that roll along each open-sea row, alternating direction by band. `time` is in seconds. */
export function paintWaves(buf: PixelBuffer, hull: DeckHull, palette: DeckPalette, time: number): void {
  const { rowStep, speed, speedSpread } = DECK.waves;
  for (let y = DECK.glintTop; y < buf.height; y += rowStep) {
    const band = Math.floor(y / rowStep);
    const direction = band % 2 === 0 ? UNIT : -UNIT;
    const rate = speed * (UNIT + (hash(band, 3) - 0.5) * speedSpread) * direction;
    paintCrestRow(buf, hull, palette, y, band, Math.floor(time * rate));
  }
}

/** One row of crests: a dash every `cell` pixels, shifted by `shift`, on the cells that a hash picks. */
function paintCrestRow(buf: PixelBuffer, hull: DeckHull, palette: DeckPalette, y: number, band: number, shift: number): void {
  const cell = DECK.waves.cell;
  for (let x = 0; x < buf.width; x++) {
    if (!isSea(hull, x, y)) continue;
    const u = x + shift;
    const index = Math.floor(u / cell);
    const within = u - index * cell;
    if (within < DECK.waves.dash && hash(index, band) < DECK.waves.share) {
      buf.stamp(x, y, palette.seaGlint, DECK.waves.alpha);
    }
  }
}

/** Foam flecks just outside each rail, flickering frame to frame on a share of the rows. */
export function paintFoam(buf: PixelBuffer, hull: DeckHull, palette: DeckPalette, frame: number): void {
  for (let y = Math.max(0, hull.tip); y < buf.height; y++) {
    const half = hullHalfWidth(hull, y);
    if (half < 0 || hash(y, frame) > DECK.foamShare) continue;
    const edge = half + DECK.railWidth + DECK.foamGap + Math.floor(hash(frame, y) * FOAM_JITTER);
    for (const side of SIDES) buf.stamp(hull.centre + side * edge, y, palette.foam, DECK.foamAlpha);
  }
}
