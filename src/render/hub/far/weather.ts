// Storm lightning bolts and abyss glow motes: small per-frame sky effects that read the time, not the pixels.
import { noise } from '../kit';
import { HUB_LINES, type HubPalette } from '../types';

const BOLT_PERIOD = 7.5;
const BOLT_JITTER = 0.7;
const BOLT_LIFE = 0.15;
const BOLT_TOP = 60;
const BOLT_SPAN_LEFT = 60;
const BOLT_SPAN = 520;
const BOLT_SWAY = 3;
const BOLT_CORE = '#ffffff';
const BOLT_SEED = 2;
const MOTE_COUNT = 6;
const MOTE_RISE = 6;
const MOTE_WRAP = 150;
const MOTE_TOP = 160;
const MOTE_SPACING = 97;
const MOTE_LEFT = 40;
const MOTE_SWAY = 3;
const MOTE_SIDE_SHIFT = 0.6;

/** Start time of the bolt in cycle k, jittered so the storm is not regular. */
function boltStart(k: number): number {
  return k * BOLT_PERIOD + noise(k, 5, BOLT_SEED) * BOLT_PERIOD * BOLT_JITTER;
}

/** One jagged 1 px bolt from the cloud base to the horizon, with a white core. */
function paintBolt(ctx: CanvasRenderingContext2D, k: number, pal: HubPalette): void {
  let x = BOLT_SPAN_LEFT + noise(k, 9, BOLT_SEED) * BOLT_SPAN;
  for (let y = BOLT_TOP; y < HUB_LINES.horizon; y++) {
    x += (noise(y, k, 4) - 0.5) * BOLT_SWAY;
    const px = Math.round(x);
    ctx.fillStyle = pal.cloud[4];
    ctx.fillRect(px - 1, y, 1, 1);
    ctx.fillRect(px + 1, y, 1, 1);
    ctx.fillStyle = BOLT_CORE;
    ctx.fillRect(px, y, 1, 1);
  }
}

/** Shows a bolt during its short life after its start, if one is active now. */
export function drawBolt(ctx: CanvasRenderingContext2D, pal: HubPalette, time: number): void {
  const cycle = Math.floor(time / BOLT_PERIOD);
  for (const k of [cycle - 1, cycle]) {
    const age = time - boltStart(k);
    if (age >= 0 && age < BOLT_LIFE) {
      paintBolt(ctx, k, pal);
      return;
    }
  }
}

/** Glow motes that drift slowly up through the abyss sky. */
export function drawMotes(ctx: CanvasRenderingContext2D, pal: HubPalette, time: number): void {
  for (let i = 0; i < MOTE_COUNT; i++) {
    const y = MOTE_TOP - ((time * MOTE_RISE + i * 41) % MOTE_WRAP);
    const x = MOTE_LEFT + ((i * MOTE_SPACING) % 600) + Math.sin(time * MOTE_SIDE_SHIFT + i) * MOTE_SWAY;
    ctx.fillStyle = pal.glow[1];
    ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
    ctx.fillStyle = pal.glow[0];
    ctx.fillRect(Math.round(x) + 1, Math.round(y), 1, 1);
  }
}
