// Fixed deck props (mast foot, stays, coiled ropes, crates), each placed from the shared anchors.
import { DECK } from '../../config/deck';
import { type Rgb } from '../../utils/color';
import { TILT } from '../layout';
import { woodTone, type DeckPalette, type PixelBuffer } from './deckBuffer';
import { type DeckAnchors, type PropBox } from './deckAnchors';

const TAU = Math.PI * 2;
/** Plank tone of the mast cap: a dark wood, so the cap reads against the lighter planks. */
const CAP_TONE = 1;

/** Dark mast foot: a seam ring with a wood cap that sits slightly higher. */
export function paintMast(buf: PixelBuffer, anchors: DeckAnchors, palette: DeckPalette): void {
  const { radius, capRadius, capRise } = DECK.mast;
  const { x, y } = anchors.mast;
  buf.disc(x, y, radius, palette.seam);
  buf.disc(x, y - capRise, capRadius, woodTone(palette, CAP_TONE));
}

/** Stays from the mast out past the top of the frame, drawn as rope. */
export function paintRigging(buf: PixelBuffer, anchors: DeckAnchors, palette: DeckPalette): void {
  for (const seg of anchors.rigging) {
    buf.line(seg.a.x, seg.a.y, seg.b.x, seg.b.y, palette.rope, DECK.rigging.lineAlpha);
  }
}

/** Three coiled rope rings in the bottom-left corner, squashed by the board tilt, with a shadow under each. */
export function paintRopes(buf: PixelBuffer, anchors: DeckAnchors, palette: DeckPalette): void {
  const { x, y } = anchors.ropes;
  for (const radius of DECK.ringRadii) {
    paintRing(buf, x, y + 1, radius, palette.seam, DECK.ringShadowAlpha);
    paintRing(buf, x, y, radius, palette.rope);
  }
}

function paintRing(buf: PixelBuffer, cx: number, cy: number, radius: number, colour: Rgb, alpha = 1): void {
  for (let a = 0; a < TAU; a += DECK.ringStep) {
    buf.put(cx + Math.cos(a) * radius, cy + Math.sin(a) * radius * TILT, colour, alpha);
  }
}

/** Crates on the right margin, each framed in seam, lit along its top edge. */
export function paintCrates(buf: PixelBuffer, boxes: readonly PropBox[], palette: DeckPalette): void {
  for (const crate of boxes) paintCrate(buf, crate, palette);
}

function paintCrate(buf: PixelBuffer, box: PropBox, palette: DeckPalette): void {
  const inset = DECK.crateInset;
  buf.rect(box.x, box.y, box.w, box.h, palette.seam);
  buf.rect(box.x + inset, box.y + inset, box.w - inset * 2, box.h - inset * 2, palette.crate);
  buf.rect(box.x + inset, box.y + inset, box.w - inset * 2, 1, palette.highlight);
}
