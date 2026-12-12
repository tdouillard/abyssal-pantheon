// Animated air over the deck: lantern glow flicker, gulls gliding across the sky band, and rigging shadows swaying over the planks.
import { DECK } from '../../config/deck';
import { type Rgb } from '../../utils/color';
import { type Point } from '../layout';
import { type DeckAnchors } from './deckAnchors';
import { type DeckPalette, type PixelBuffer } from './deckBuffer';
import { isSea, type DeckHull } from './deckGeometry';
import { hash } from './hash';

type Offset = readonly [number, number];
/** Gull silhouettes in two wing positions, as pixel offsets from the body. */
const GULL_FRAMES: readonly (readonly Offset[])[] = [
  [[-3, -2], [-2, -1], [-1, 0], [0, 0], [1, 0], [2, -1], [3, -2]],
  [[-3, 1], [-2, 0], [-1, 0], [0, 0], [1, 0], [2, 0], [3, 1]],
];
const FLAP_FRAMES = 2;
const GULL_MARGIN = 4;
const GULL_BOB = 2;
const LANTERN_FLICKER_MIX = 0.7;
const FLICKER_FPS = 10;
const UNIT = 1;

/** Lantern glows: a warm disc whose strength flickers with a sine and a little per-frame noise. */
export function paintLanterns(buf: PixelBuffer, anchors: DeckAnchors, palette: DeckPalette, time: number): void {
  const cfg = DECK.lantern;
  anchors.lanterns.forEach((lamp, i) => {
    const wave = 0.5 + 0.5 * Math.sin(time * cfg.flickerRate + i * 2.3);
    const noise = hash(Math.floor(time * FLICKER_FPS), i);
    const strength = cfg.glowAlpha + cfg.flicker * (wave * LANTERN_FLICKER_MIX + noise * (UNIT - LANTERN_FLICKER_MIX));
    paintGlow(buf, lamp, cfg.glowRadius, palette.glass, strength);
  });
}

function paintGlow(buf: PixelBuffer, at: Point, radius: number, colour: Rgb, strength: number): void {
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d > radius) continue;
      buf.stamp(at.x + dx, at.y + dy, colour, strength * (UNIT - d / radius));
    }
  }
}

/** Two gulls on their own periods, each gliding across the sky band for `flight` seconds and flapping as it goes. */
export function paintGulls(buf: PixelBuffer, time: number, palette: DeckPalette): void {
  const cfg = DECK.gulls;
  cfg.periods.forEach((period, i) => {
    const cycle = Math.floor(time / period);
    const local = time - cycle * period;
    if (local > cfg.flight) return;
    const x = -GULL_MARGIN + (local / cfg.flight) * (buf.width + GULL_MARGIN * 2);
    const top = buf.height * cfg.bandTop;
    const bottom = buf.height * cfg.bandBottom;
    const y = top + hash(i, cycle) * (bottom - top) + Math.sin((local / cfg.flight) * Math.PI) * -GULL_BOB;
    const frame = GULL_FRAMES[Math.floor(local * cfg.flapRate) % FLAP_FRAMES] ?? GULL_FRAMES[0] ?? [];
    for (const [dx, dy] of frame) buf.stamp(Math.round(x) + dx, Math.round(y) + dy, palette.gull, cfg.alpha);
  });
}

/** Stay shadows across the planks: they sway slowly and land only on the deck, not on the sea. */
export function paintRigShadow(buf: PixelBuffer, hull: DeckHull, anchors: DeckAnchors, palette: DeckPalette, time: number): void {
  const cfg = DECK.rigging;
  const sway = Math.round(Math.sin(time * cfg.swayRate) * cfg.sway);
  const ox = cfg.shadowOffset + sway;
  const oy = cfg.shadowOffset;
  for (const seg of anchors.rigging) {
    const dx = seg.b.x - seg.a.x;
    const dy = seg.b.y - seg.a.y;
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy))));
    for (let i = 0; i <= steps; i++) {
      const x = Math.round(seg.a.x + (dx * i) / steps + ox);
      const y = Math.round(seg.a.y + (dy * i) / steps + oy);
      if (!isSea(hull, x, y)) buf.stamp(x, y, palette.shadow, cfg.shadowAlpha);
    }
  }
}
