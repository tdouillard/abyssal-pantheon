// Per-frame desk props and small effects: music box lid and notes, compass needle, bottle glint, candle with drips, and pot steam.
import { tone } from './cabinPalette';
import { BOTTLE, CANDLE, COMPASS, MUSIC_BOX, POT } from './cabinLayout';
import { lightPool, CANDLE_LIGHT } from './lightPool';
import { litBox } from './litShapes';
import type { Pixels } from './pixels';
import { bottleCovers } from './staticDesk';

const LID_MAX_RISE = 8;
const LID_SPEED = 5;
const NOTE_RISE = 16;
const NOTE_COUNT = 3;
const NOTE_SPACING = 0.22;
const NOTE_SWAY = 2;
const NEEDLE_LEN = 5;
const NEEDLE_REST = 0.5;
const SPIN_TURNS = 2;
const GLINT_SPAN = 16;
const GLINT_SLOPE = 0.3;
const CANDLE_RATE = 13;
const CANDLE_LIGHT_R = 26;
const WICK_Y = CANDLE.baseY - 13;
const STEAM_WISPS = 3;
const STEAM_RISE = 22;
const STEAM_RATE = 0.45;
const STEAM_X = POT.x + POT.w / 2;
const STEAM_Y = POT.y - 2;

/** Lid rise in 0..1 for a music box reaction: opens quickly, closes at the end. */
export function lidOpen(progress: number | null): number {
  if (progress === null) return 0;
  return Math.max(0, Math.min(1, progress * LID_SPEED, (1 - progress) * LID_SPEED));
}

/** Music box lid hinged at the back of the box; `open` in 0..1. */
export function drawMusicBoxLid(px: Pixels, open: number): void {
  if (open <= 0) return;
  const { x, y, w } = MUSIC_BOX;
  const lidY = y - Math.round(open * LID_MAX_RISE) - 3;
  px.fill(x + 2, y, w - 4, 1, tone('cloth', 1));
  litBox(px, x + 1, lidY, w - 2, 3, 'woodLight');
  px.fill(x + 4, lidY + 1, w - 8, 1, tone('cloth', 3));
}

/** Little notes rising out of the open music box. */
export function drawMusicNotes(px: Pixels, progress: number | null, t: number): void {
  if (progress === null) return;
  for (let k = 0; k < NOTE_COUNT; k++) {
    const phase = Math.min(1, Math.max(0, progress * (1 + NOTE_COUNT * NOTE_SPACING) - k * NOTE_SPACING));
    if (phase <= 0 || phase >= 1) continue;
    const x = MUSIC_BOX.x + k * 5 + 4 + Math.round(Math.sin(t * 6 + k) * NOTE_SWAY);
    const y = MUSIC_BOX.y - 8 - Math.round(phase * NOTE_RISE);
    px.fill(x, y, 2, 2, tone('notes', 4));
    px.set(x + 1, y - 2, tone('notes', 3));
    px.set(x + 2, y - 1, tone('notes', 3));
  }
}

/** Compass needle: red north, dark south; spins twice on a reaction. */
export function drawCompassNeedle(px: Pixels, progress: number | null): void {
  const turn = progress === null ? 0 : progress * SPIN_TURNS * Math.PI * 2;
  const angle = NEEDLE_REST + turn;
  const dx = Math.round(Math.sin(angle) * NEEDLE_LEN);
  const dy = Math.round(-Math.cos(angle) * NEEDLE_LEN);
  px.line(COMPASS.x, COMPASS.y, COMPASS.x + dx, COMPASS.y + dy, tone('alertRed', 3));
  px.line(COMPASS.x, COMPASS.y, COMPASS.x - dx, COMPASS.y - dy, tone('ink', 0));
  px.set(COMPASS.x, COMPASS.y, tone('brass', 5));
}

/** A diagonal white glint sweeping across the bottle glass during its reaction. */
export function drawBottleGlint(px: Pixels, progress: number | null): void {
  if (progress === null) return;
  const sweep = -GLINT_SPAN / 2 + progress * GLINT_SPAN;
  for (let y = BOTTLE.baseY - 24; y <= BOTTLE.baseY - 3; y++) {
    const x = Math.round(BOTTLE.x + sweep + (y - BOTTLE.baseY) * GLINT_SLOPE);
    if (bottleCovers(x, y)) px.set(x, y, tone('white', 0));
  }
}

/** Candle flame brightness in 0..1, flickering. */
export function candleFlicker(t: number): number {
  return 0.55 + 0.25 * Math.sin(t * CANDLE_RATE) + 0.15 * Math.sin(t * CANDLE_RATE * 0.37);
}

/** The candle on the desk: cream wax with drips, a wick, a flickering flame and a warm light pool. */
export function drawCandle(px: Pixels, t: number): void {
  const { x, baseY } = CANDLE;
  px.fill(x - 2, baseY - 12, 5, 12, tone('candle', 3));
  px.fill(x + 2, baseY - 12, 1, 12, tone('candle', 1));
  px.fill(x - 2, baseY - 8, 1, 4, tone('candle', 4));
  px.fill(x + 1, baseY - 6, 1, 3, tone('candle', 2));
  px.fill(x - 3, baseY - 1, 7, 1, tone('candle', 2));
  px.set(x, WICK_Y, tone('ink', 0));
  const flicker = candleFlicker(t);
  const height = flicker > 0.6 ? 4 : 3;
  px.fill(x - 1, WICK_Y - height, 3, height, tone('flame', 3));
  px.set(x, WICK_Y - height - 1, tone('flame', 5));
  px.set(x, WICK_Y - 1, tone('flame', 1));
  lightPool(px, x, WICK_Y - 2, CANDLE_LIGHT_R, 0.5 * flicker, CANDLE_LIGHT);
}

/** Steam rising from the pot: three slow S-shaped wisps that fade as they climb. */
export function drawSteam(px: Pixels, t: number): void {
  for (let k = 0; k < STEAM_WISPS; k++) {
    const phase = (t * STEAM_RATE + k / STEAM_WISPS) % 1;
    const y = STEAM_Y - Math.round(phase * STEAM_RISE);
    const x = STEAM_X + Math.round(Math.sin(t * 2 + k * 2) * 2 + phase * 2 - 1);
    const shade = phase < 0.6 ? tone('glass', 4) : tone('glass', 2);
    px.set(x, y, shade);
    px.set(x + 1, y - 1, shade);
    px.set(x, y - 2, shade);
  }
}
