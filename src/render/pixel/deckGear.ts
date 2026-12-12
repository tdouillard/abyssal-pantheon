// Ship's gear on the deck: bow hatch, barrels, a rail cannon, the steering wheel, mop, bucket, a fishing net and lanterns.
import { DECK } from '../../config/deck';
import { type Rgb } from '../../utils/color';
import { type Point } from '../layout';
import { type DeckAnchors, type PropBox } from './deckAnchors';
import { rampTone, woodTone, type DeckPalette, type PixelBuffer } from './deckBuffer';
import { hash } from './hash';

const TAU = Math.PI * 2;
const UNIT = 1;
/** Tones used for barrel shading (dark side, base, lit side) and the lit lip. */
const BARREL_DARK = 1;
const BARREL_BASE = 2;
const BARREL_LIT = 4;
const BARREL_LIP = 3;
const CARRIAGE_TONE = 1;
const MOP_STRANDS = 0.35;
const MOP_STICK_TONE = 2;
const FLOAT_SIZE = 2;
const LANTERN_CAP_ROW = -4;
const LANTERN_HOOK_ROW = -5;

/** Every side prop of the deck: hatch, barrels, cannon, wheel, mop, bucket, net and lanterns. */
export function paintGear(buf: PixelBuffer, anchors: DeckAnchors, palette: DeckPalette): void {
  paintHatch(buf, anchors.hatch, palette);
  for (const barrel of anchors.barrels) paintBarrel(buf, barrel, palette);
  paintCannon(buf, anchors.cannon, palette);
  paintWheel(buf, anchors.wheel, palette);
  paintMop(buf, anchors.mop, palette);
  paintBucket(buf, anchors.bucket, palette);
  paintNet(buf, anchors.net, palette);
  for (const lantern of anchors.lanterns) paintLantern(buf, lantern, palette);
}

/** Grated hatch: iron bars over dark holes, with a lit top edge. */
export function paintHatch(buf: PixelBuffer, box: PropBox, palette: DeckPalette): void {
  const bar = DECK.hatch.bar;
  buf.rect(box.x, box.y, box.w, box.h, palette.seam);
  for (let y = box.y + UNIT; y < box.y + box.h - UNIT; y++) {
    for (let x = box.x + UNIT; x < box.x + box.w - UNIT; x++) {
      const onBar = (x - box.x) % bar === 0 || (y - box.y) % bar === 0;
      buf.put(x, y, onBar ? palette.iron : palette.seam);
    }
  }
  buf.rect(box.x + UNIT, box.y + UNIT, box.w - UNIT * 2, UNIT, palette.ironLight);
}

/** A barrel of lighter oak: shaded staves with dark joints, iron hoops, and a lit lip at the top. */
function paintBarrel(buf: PixelBuffer, box: PropBox, palette: DeckPalette): void {
  const oak = (index: number): Rgb => rampTone(palette.barrel, index, palette.seam);
  for (let y = box.y; y < box.y + box.h; y++) {
    for (let x = box.x; x < box.x + box.w; x++) {
      const col = x - box.x;
      const edge = col === 0 || col === box.w - UNIT;
      const stave = col % DECK.barrel.staveEvery === 0;
      const tone = col <= UNIT ? BARREL_DARK : col >= box.w - UNIT - UNIT ? BARREL_LIT : BARREL_BASE;
      buf.put(x, y, edge ? palette.seam : stave ? oak(BARREL_DARK) : oak(tone));
    }
  }
  for (const row of DECK.barrel.hoops) buf.rect(box.x, box.y + row, box.w, UNIT, palette.iron);
  buf.rect(box.x + UNIT, box.y, box.w - UNIT * 2, UNIT, oak(BARREL_LIP));
}

/** A rail cannon: a carriage on the rail with the barrel and muzzle reaching out over the sea. */
function paintCannon(buf: PixelBuffer, box: PropBox, palette: DeckPalette): void {
  const carriage = 5;
  buf.rect(box.x, box.y + 3, carriage, 2, woodTone(palette, CARRIAGE_TONE));
  buf.rect(box.x + carriage - UNIT, box.y + UNIT, box.w - carriage + UNIT, 3, palette.iron);
  buf.rect(box.x + carriage - UNIT, box.y + UNIT, box.w - carriage + UNIT, UNIT, palette.ironLight);
  buf.rect(box.x + box.w - UNIT - UNIT, box.y, UNIT + UNIT, 5, palette.seam);
  buf.disc(box.x + 2, box.y + 5, UNIT, palette.iron);
}

/** The ship's wheel: a lighter rim with a dark outer edge, lit spokes and an iron hub. */
function paintWheel(buf: PixelBuffer, box: PropBox, palette: DeckPalette): void {
  const r = DECK.wheel.radius;
  const cx = box.x + r;
  const cy = box.y + r;
  for (let a = 0; a < TAU; a += DECK.wheel.arcStep) {
    const lit = Math.cos(a) + Math.sin(a) < 0;
    buf.put(cx + Math.cos(a) * r, cy + Math.sin(a) * r, palette.seam);
    buf.put(cx + Math.cos(a) * (r - UNIT), cy + Math.sin(a) * (r - UNIT), lit ? palette.rimLit : palette.rim);
  }
  for (let k = 0; k < DECK.wheel.spokes; k++) {
    const a = (k * TAU) / DECK.wheel.spokes;
    buf.line(cx, cy, cx + Math.cos(a) * (r - UNIT - UNIT), cy + Math.sin(a) * (r - UNIT - UNIT), palette.rim);
  }
  buf.disc(cx, cy, UNIT, palette.iron);
}

/** A mop leaning on the rail: a wooden stick and a frayed cloth head. */
function paintMop(buf: PixelBuffer, box: PropBox, palette: DeckPalette): void {
  const headTop = box.y + box.h - DECK.mop.head;
  for (let y = box.y; y < headTop; y++) buf.put(box.x + 1, y, woodTone(palette, MOP_STICK_TONE));
  for (let y = headTop; y < box.y + box.h; y++) {
    for (let x = box.x; x < box.x + box.w; x++) buf.put(x, y, hash(x, y) < MOP_STRANDS ? palette.seam : palette.cloth);
  }
}

/** A tin bucket: rim highlight, a body that narrows toward the base, and a wire handle. */
function paintBucket(buf: PixelBuffer, box: PropBox, palette: DeckPalette): void {
  const rise = DECK.bucket.handleRise;
  const bodyY = box.y + rise;
  const bodyH = box.h - rise;
  for (let x = box.x + UNIT; x < box.x + box.w - UNIT; x++) buf.put(x, box.y, palette.iron);
  buf.put(box.x, box.y + UNIT, palette.iron);
  buf.put(box.x + box.w - UNIT, box.y + UNIT, palette.iron);
  for (let row = 0; row < bodyH; row++) {
    const inset = Math.floor(row / DECK.bucket.narrowEvery);
    buf.rect(box.x + inset, bodyY + row, box.w - inset * 2, UNIT, palette.tin);
  }
  buf.rect(box.x, bodyY, box.w, UNIT, palette.ironLight);
}

/** A fishing net hung over the side: a square mesh with a float on some knots. */
function paintNet(buf: PixelBuffer, box: PropBox, palette: DeckPalette): void {
  const cell = DECK.net.cell;
  for (let y = box.y; y < box.y + box.h; y++) {
    for (let x = box.x; x < box.x + box.w; x++) {
      if ((x - box.x) % cell === 0 || (y - box.y) % cell === 0) buf.put(x, y, palette.netColour, DECK.net.alpha);
    }
  }
  for (let y = box.y; y < box.y + box.h; y += cell) {
    for (let x = box.x; x < box.x + box.w; x += cell) {
      if (hash(x, y) < DECK.net.floatShare) buf.rect(x, y, FLOAT_SIZE, FLOAT_SIZE, palette.netFloat);
    }
  }
}

/** A hanging lantern: a hook, an iron cage around a glowing glass, and a flame pixel. */
function paintLantern(buf: PixelBuffer, at: Point, palette: DeckPalette): void {
  buf.put(at.x, at.y + LANTERN_HOOK_ROW, palette.rope);
  buf.rect(at.x - 2, at.y + LANTERN_CAP_ROW, 5, UNIT, palette.iron);
  buf.rect(at.x - 2, at.y - 3, 5, 7, palette.iron);
  buf.rect(at.x - UNIT, at.y - 2, 3, 5, palette.glass);
  buf.put(at.x, at.y, palette.flame);
}
