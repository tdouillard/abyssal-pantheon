// Per-frame light of the harbour: the campfire's flicker and sparks, dithered lamp halos, relic gems in the shrine and the turning weathervane.
import { bayer, ditherGlow } from '../kit';
import { CabinHotspot, type HubMood, type HubPalette, type ReactionView } from '../types';
import { CAMPFIRE, LAMP_POSTS, LANTERNS, RELIC_NICHES, WEATHERVANE } from './layout';
import { ironRamp, pixel, rect, tone, type Ctx } from './paint';

const FLAME_RATE = 8;
const FLAME_FRAMES = 6;
const TONGUES: readonly number[] = [-6, -4, -2, 0, 2, 4, 6];
const TONGUE_BASE = 5;
const TONGUE_STEP = 2;
const EMBER_HALF = 7;
const SPARKS = 3;
const SPARK_RATE = 0.7;
const SPARK_RISE = 14;
const SPARK_WOBBLE = 3;
const LAMP_HALO_R = 7;
const LANTERN_HALO_R = 5;
const FIRE_HALO_R = 12;
const HALO_BASE = 0.7;
const HALO_PULSE = 0.15;
const HALO_RATE = 2.2;
const RELIC_R = 3;
const RELIC_PULSE = 0.25;
const RELIC_RATE = 2.5;
const RELIC_FLASH = 0.6;
const POLE_TOP = 62;
const POLE_BOTTOM = 86;
const VANE_RADIUS = 4;
const VANE_TAIL = 3;
const VANE_FIN = 1.5;
const VANE_RATE = 0.4;
const VANE_SPIN = 9;
const BURST_SPARKS = 10;
const BURST_REACH = 22;
const BURST_NEAR = 4;
const BURST_FLARE = 0.9;
const DIM_HALF_W = 2;
const DIM_TOP = 5;
const DIM_H = 7;

/** The campfire: a six-frame flame loop of tongues in the lamp ramp, plus sparks rising and fading. A click (burst 0..1) throws a ring of sparks. */
export function drawCampfire(ctx: Ctx, p: HubPalette, time: number, burst: number | null): void {
  if (burst !== null) drawBurst(ctx, p, burst);
  const frame = Math.floor(time * FLAME_RATE) % FLAME_FRAMES;
  for (let x = -EMBER_HALF; x <= EMBER_HALF; x++) pixel(ctx, CAMPFIRE.x + x, CAMPFIRE.y - 1, tone(p.lamp, 1));
  TONGUES.forEach((dx, k) => {
    const height = TONGUE_BASE + ((frame + k * TONGUE_STEP) % 3) * 2 + (k % 2) * 2;
    for (let dy = 0; dy <= height; dy++) {
      const wobble = (dy + frame + k) % 3 === 0 ? 1 : 0;
      const colour = dy < 2 ? tone(p.lamp, 2) : dy < height * 0.6 ? tone(p.lamp, 1) : tone(p.lamp, 0);
      pixel(ctx, CAMPFIRE.x + dx + (dy > height / 2 ? wobble : 0), CAMPFIRE.y - 1 - dy, colour);
    }
  });
  for (let s = 0; s < SPARKS; s++) {
    const t = (time * SPARK_RATE + s / SPARKS) % 1;
    const x = CAMPFIRE.x + Math.sin(time * 3 + s * 2) * SPARK_WOBBLE;
    const y = CAMPFIRE.y - TONGUE_BASE - t * SPARK_RISE;
    pixel(ctx, x, y, tone(p.lamp, t < 0.5 ? 1 : 0));
  }
}

/** Sparks flung out in a ring from the fire, fading as they go, with a short flare of light. */
function drawBurst(ctx: Ctx, p: HubPalette, burst: number): void {
  const fade = 1 - burst;
  ditherGlow(ctx, CAMPFIRE.x, CAMPFIRE.y - 4, FIRE_HALO_R, p.lamp, BURST_FLARE * fade);
  for (let s = 0; s < BURST_SPARKS; s++) {
    const angle = (s / BURST_SPARKS) * Math.PI * 2;
    const reach = BURST_NEAR + Math.sqrt(burst) * BURST_REACH;
    const x = CAMPFIRE.x + Math.cos(angle) * reach;
    const y = CAMPFIRE.y - 4 - Math.abs(Math.sin(angle)) * reach;
    if (bayer(s, Math.round(burst * 10)) < fade) pixel(ctx, x, y, tone(p.lamp, 2));
  }
}

/** Dithered halos around every lit lamp head, lantern and the fire, each breathing slightly. */
export function drawLampGlows(ctx: Ctx, p: HubPalette, time: number, lit: (index: number) => boolean): void {
  LAMP_POSTS.forEach((s, i) => {
    if (lit(i)) ditherGlow(ctx, s.x, s.y, LAMP_HALO_R, p.lamp, HALO_BASE + HALO_PULSE * Math.sin(time * HALO_RATE + i));
  });
  for (const s of LANTERNS) ditherGlow(ctx, s.x, s.y, LANTERN_HALO_R, p.lamp, HALO_BASE);
  ditherGlow(ctx, CAMPFIRE.x, CAMPFIRE.y - 4, FIRE_HALO_R, p.lamp, HALO_BASE + HALO_PULSE * Math.sin(time * HALO_RATE));
}

/** One glowing gem per held relic in the shrine niches; the shelf reaction makes them flash. */
export function drawRelics(ctx: Ctx, p: HubPalette, mood: HubMood, time: number, react: ReactionView): void {
  const shown = Math.min(mood.relics, RELIC_NICHES.length);
  const progress = react(CabinHotspot.RelicShelf);
  const flash = progress === null ? 0 : Math.sin(progress * Math.PI) * RELIC_FLASH;
  RELIC_NICHES.forEach((niche, i) => {
    if (i >= shown) return;
    const pulse = 1 - RELIC_PULSE + RELIC_PULSE * Math.sin(time * RELIC_RATE + i * 1.3);
    const gemY = niche.y + 1;
    ditherGlow(ctx, niche.x, gemY, RELIC_R, p.glow, Math.min(1, pulse + flash));
    pixel(ctx, niche.x, gemY, tone(p.glow, 2));
  });
}

/** The fish weathervane on its pole: it turns slowly, and spins fast while the compass reaction runs. */
export function drawWeathervane(ctx: Ctx, p: HubPalette, time: number, react: ReactionView): void {
  const { x, y } = WEATHERVANE;
  for (let py = POLE_TOP; py <= POLE_BOTTOM; py++) pixel(ctx, x, py, tone(p.brass, 0));
  const spin = react(CabinHotspot.Compass);
  const angle = time * (VANE_RATE + (spin === null ? 0 : VANE_SPIN * spin));
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  for (let t = -VANE_TAIL; t <= VANE_RADIUS; t++) pixel(ctx, x + dx * t, y + dy * t, tone(p.brass, 1));
  pixel(ctx, x + dx * VANE_RADIUS, y + dy * VANE_RADIUS, tone(p.brass, 2));
  pixel(ctx, x - dx * VANE_TAIL - dy * VANE_FIN, y - dy * VANE_TAIL + dx * VANE_FIN, tone(p.brass, 2));
  pixel(ctx, x - dx * VANE_TAIL + dy * VANE_FIN, y - dy * VANE_TAIL - dx * VANE_FIN, tone(p.brass, 2));
  pixel(ctx, x, y, tone(p.brass, 2));
}

/** Switched-off lamps: the glass goes dark iron, so the head reads as unlit. */
export function drawLampsDim(ctx: Ctx, p: HubPalette, lit: (index: number) => boolean): void {
  const iron = ironRamp(p);
  LAMP_POSTS.forEach((s, i) => {
    if (lit(i)) return;
    rect(ctx, s.x - DIM_HALF_W, s.y - DIM_TOP, DIM_HALF_W * 2 + 1, DIM_H, tone(iron, 1));
    rect(ctx, s.x - 1, s.y - 4, 3, 4, tone(iron, 0));
  });
}
