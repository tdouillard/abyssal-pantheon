// Water events of the hub: a whale breaching by the quay, a serpent's back cresting, flying fish skipping across the surface, and jellies rising from the abyss.
import { dot, ditherGlow, noise } from '../kit';
import { AmbientKind, type AmbientEvent } from '../types';
import { fadeDot, type WaterFrame } from './frame';
import { WATER_BOTTOM, WATER_TOP, WATER_WIDTH } from './tuning';

const FISH = { margin: 8, hops: 3, height: 7, count: 2, splashShare: 0.2 } as const;
const JELLY = { count: 14, x0: 40, width: 560, bottom: WATER_BOTTOM - 20, top: WATER_TOP + 14, rise: 1.6, radius: 2, strength: 0.9 } as const;
const JELLY_SEED = 401;
const SPLASH_ROW = 1;
const SPAN = 2;
const WHALE = { minX: 24, maxX: 440, base: WATER_TOP + 8, lift: 12, half: 7, radius: 2.5 } as const;
const SERPENT = { width: 120, base: WATER_TOP + 12, height: 8, fin: 6 } as const;
const SPRAY_WINDOW = 0.15;

/** Draws the water events that are running this frame. */
export function drawWaterEvents(frame: WaterFrame, events: readonly AmbientEvent[]): void {
  for (const event of events) {
    if (event.kind === AmbientKind.FlyingFish) flyingFish(frame, event);
    if (event.kind === AmbientKind.JellyBurst) jellyBurst(frame, event);
    if (event.kind === AmbientKind.Whale) whale(frame, event);
    if (event.kind === AmbientKind.Serpent) serpentBack(frame, event);
  }
}

/** A few silver fish leaping from left to right across the surface, each leaving a splash of dots on landing. */
function flyingFish(frame: WaterFrame, event: AmbientEvent): void {
  const span = WATER_WIDTH + FISH.margin * 2;
  for (let k = 0; k < FISH.count; k++) {
    const p = (event.progress + k * FISH.splashShare) % 1;
    const x = -FISH.margin + span * p;
    const hop = Math.abs(Math.sin(p * FISH.hops * Math.PI)) * FISH.height;
    const y = WATER_TOP - 1 - hop;
    dot(frame.ctx, x - 1, y, frame.palette.moonHalo);
    dot(frame.ctx, x, y, frame.palette.moonHalo);
    dot(frame.ctx, x + 1, y, frame.palette.stone[4]);
    if (hop < SPAN) for (let dx = -SPAN; dx <= SPAN; dx += 2) fadeDot(frame.ctx, x + dx, WATER_TOP + SPLASH_ROW, frame.palette.moonHalo, 0.8);
  }
}

/** Jellies lit by the bioluminescence rise together, each on its own column, and fade at the top. */
function jellyBurst(frame: WaterFrame, event: AmbientEvent): void {
  const span = JELLY.bottom - JELLY.top;
  for (let k = 0; k < JELLY.count; k++) {
    const x = JELLY.x0 + noise(k, 0, JELLY_SEED + Math.floor(event.seed * 1000)) * JELLY.width;
    const lag = noise(k, 1, JELLY_SEED + Math.floor(event.seed * 1000)) * 0.5;
    const p = Math.min(1, Math.max(0, event.progress * JELLY.rise - lag));
    const y = JELLY.bottom - span * p;
    ditherGlow(frame.ctx, x, y, JELLY.radius, frame.palette.glow, JELLY.strength * (1 - p * 0.6));
  }
}

/** A whale leaps out of the water by the quay and dives back: an elliptic body with a lit back, and spray at both ends of the leap. */
function whale(frame: WaterFrame, event: AmbientEvent): void {
  const x = Math.round(WHALE.minX + (WHALE.maxX - WHALE.minX) * event.seed);
  const y = Math.round(WHALE.base - Math.sin(event.progress * Math.PI) * WHALE.lift);
  const { ctx, palette } = frame;
  for (let dy = -WHALE.radius; dy <= WHALE.radius; dy++) {
    const half = Math.round(WHALE.half * Math.sqrt(1 - (dy * dy) / (WHALE.radius * WHALE.radius)));
    for (let dx = -half; dx <= half; dx++) dot(ctx, x + dx, y + dy, dy < 0 ? palette.colossus[2] : palette.colossus[1]);
  }
  if (event.progress < SPRAY_WINDOW || event.progress > 1 - SPRAY_WINDOW) {
    dot(ctx, x - WHALE.half, WHALE.base, palette.stars);
    dot(ctx, x + WHALE.half, WHALE.base, palette.stars);
  }
}

/** A sea serpent's back rises in the water, arches and sinks again, with a fin along the ridge. */
function serpentBack(frame: WaterFrame, event: AmbientEvent): void {
  const rise = Math.sin(event.progress * Math.PI);
  const x0 = Math.round((WATER_WIDTH - SERPENT.width) * event.seed);
  for (let dx = 0; dx <= SERPENT.width; dx++) {
    const h = Math.round(SERPENT.height * rise * Math.sin((dx / SERPENT.width) * Math.PI));
    if (h <= 0) continue;
    for (let y = SERPENT.base - h; y <= SERPENT.base; y++) dot(frame.ctx, x0 + dx, y, frame.palette.colossus[1]);
    dot(frame.ctx, x0 + dx, SERPENT.base - h, frame.palette.colossus[2]);
    if (dx % SERPENT.fin === 0) dot(frame.ctx, x0 + dx, SERPENT.base - h - 1, frame.palette.colossus[2]);
  }
}
