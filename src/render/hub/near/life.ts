// Per-frame life of the harbour: flickering windows, chimney smoke, flying gulls, waving cloth, the fire, lamps, bell, visitor, relics and vane.
import { bayer } from '../kit';
import { CabinHotspot, type GullPose, type HubLive, type HubMood, type HubPalette } from '../types';
import { drawCloths } from './banners';
import { drawBell } from './bell';
import { drawCampfire, drawLampGlows, drawLampsDim, drawRelics, drawWeathervane } from './fire';
import { CHIMNEYS, WINDOWS } from './layout';
import { boneRamp, pixel, tone, type Ctx } from './paint';
import { drawVisitor } from './visitor';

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

/** Per-frame harbour life: window flicker, chimney smoke, waving cloth, campfire, lamps, bell, visitor, relics, weathervane and gulls. */
export function drawHarbourLife(ctx: Ctx, mood: HubMood, live: HubLive): void {
  const p = mood.palette;
  const react = live.react;
  flicker(ctx, p, live.time);
  smoke(ctx, p, live.time);
  drawCloths(ctx, p, mood.id, live.time);
  drawCampfire(ctx, p, live.time, react(CabinHotspot.Campfire));
  drawLampsDim(ctx, p, live.lampLit);
  drawLampGlows(ctx, p, live.time, live.lampLit);
  drawBell(ctx, p, react(CabinHotspot.Bell));
  if (live.visitor) drawVisitor(ctx, p, live.visitor);
  drawRelics(ctx, p, mood, live.time, react);
  drawWeathervane(ctx, p, live.time, react);
  gulls(ctx, p, live.time, live.gulls);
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

/** Seagulls on their perches, or in the air when one has been startled; each perched gull now and then lifts its wings. */
function gulls(ctx: Ctx, p: HubPalette, time: number, poses: readonly GullPose[]): void {
  const body = boneRamp(p)[2] ?? p.haze;
  for (const g of poses) {
    const flapping = g.airborne || Math.sin(time * GULL_RATE + g.index * GULL_PHASE) > GULL_FLAP;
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
  }
}
