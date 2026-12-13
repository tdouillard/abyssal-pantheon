// Per-frame life of the harbour: flickering windows, chimney smoke, gulls, waving cloth, and the fire, lamp, relic and vane layers.
import { bayer } from '../kit';
import type { HubMood, HubPalette, ReactionView } from '../types';
import { drawCloths } from './banners';
import { drawCampfire, drawLampGlows, drawRelics, drawWeathervane } from './fire';
import { CHIMNEYS, GULLS, WINDOWS } from './layout';
import { boneRamp, pixel, tone, type Ctx } from './paint';

const FLICKER_RATE = 3.1;
const FLICKER_PHASE = 2.3;
const FLICKER_THRESHOLD = 0.9;
const PUFFS = 3;
const SMOKE_RATE = 0.22;
const SMOKE_RISE = 22;
const SMOKE_WOBBLE = 5;
const SMOKE_CELL = 2;
const GULL_RATE = 0.9;
const GULL_PHASE = 2.7;
const GULL_FLAP = 0.96;

/** Per-frame harbour life: window flicker, chimney smoke, waving cloth, campfire, lamp halos, relics, weathervane and gulls. */
export function drawHarbourLife(ctx: Ctx, mood: HubMood, time: number, react: ReactionView): void {
  const p = mood.palette;
  flicker(ctx, p, time);
  smoke(ctx, p, time);
  drawCloths(ctx, p, mood.id, time);
  drawCampfire(ctx, p, time);
  drawLampGlows(ctx, p, time);
  drawRelics(ctx, p, mood, time, react);
  drawWeathervane(ctx, p, time, react);
  gulls(ctx, p, time);
}

/** A few lit windows dim by a pixel now and then, out of step with each other. */
function flicker(ctx: Ctx, p: HubPalette, time: number): void {
  WINDOWS.forEach((w, i) => {
    if (Math.sin(time * FLICKER_RATE + i * FLICKER_PHASE) < FLICKER_THRESHOLD) return;
    pixel(ctx, w.x + (i % 2), w.y + 1, tone(p.lamp, 0));
  });
}

/** Chimney smoke: a few 2x2 puffs in haze colour rising and thinning with dithered fade. */
function smoke(ctx: Ctx, p: HubPalette, time: number): void {
  CHIMNEYS.forEach((c, i) => {
    for (let k = 0; k < PUFFS; k++) {
      const phase = (time * SMOKE_RATE + k / PUFFS + i * 0.37) % 1;
      const x = Math.round(c.x + Math.sin(phase * SMOKE_WOBBLE + k) * 2);
      const y = Math.round(c.y - 2 - phase * SMOKE_RISE);
      const fade = 1 - phase;
      for (let dy = 0; dy < SMOKE_CELL; dy++) {
        for (let dx = 0; dx < SMOKE_CELL; dx++) {
          if (bayer(x + dx, y + dy) < fade) pixel(ctx, x + dx, y + dy, p.haze);
        }
      }
    }
  });
}

/** Seagulls perched on yards, lamp heads and battlements; each now and then lifts its wings. */
function gulls(ctx: Ctx, p: HubPalette, time: number): void {
  const body = boneRamp(p)[2] ?? p.haze;
  GULLS.forEach((g, i) => {
    const flapping = Math.sin(time * GULL_RATE + i * GULL_PHASE) > GULL_FLAP;
    pixel(ctx, g.x - 1, g.y - 1, body);
    pixel(ctx, g.x, g.y - 1, body);
    pixel(ctx, g.x + 1, g.y - 2, body);
    pixel(ctx, g.x + 2, g.y - 2, tone(p.lamp, 0));
    pixel(ctx, g.x, g.y, tone(p.wood, 0));
    if (flapping) {
      pixel(ctx, g.x - 1, g.y - 3, body);
      pixel(ctx, g.x, g.y - 3, body);
      pixel(ctx, g.x - 2, g.y - 4, body);
    }
  });
}
