// Light on the water's surface: the quay's dark edge, lapping foam, moon glitter, lamp streaks and storm rain splashes.
import { noise } from '../kit';
import { HUB_PIECES } from '../types';
import { depthOf, fadeDot, fadeRun, type WaterFrame } from './frame';
import { lampColour, type LampSpot } from './lamps';
import { FOAM, LAMP, MOON, RAIN, WATER_TOP, WATER_WIDTH } from './tuning';

const MOON_X = HUB_PIECES.moon.x + HUB_PIECES.moon.width / 2;

/** Paints the surface layer over the mirrored water. */
export function paintSurface(frame: WaterFrame, lamps: readonly LampSpot[]): void {
  paintEdge(frame);
  paintFoam(frame);
  paintMoonGlitter(frame);
  paintLampStreaks(frame, lamps);
  if (frame.storm) paintRain(frame);
}

/** Wraps an x position into the picture width. */
function wrapX(value: number): number {
  const w = WATER_WIDTH;
  return ((Math.floor(value) % w) + w) % w;
}

/** The dark 1px line where the quay meets the water. */
function paintEdge(frame: WaterFrame): void {
  frame.ctx.fillStyle = frame.palette.stone[0];
  frame.ctx.fillRect(0, WATER_TOP, WATER_WIDTH, 1);
}

/** Light foam dashes lapping along the quay face, moving in opposite directions on two rows. */
function paintFoam(frame: WaterFrame): void {
  const { ctx, palette, time } = frame;
  for (let k = 0; k < FOAM.count; k++) {
    for (let row = 0; row < 2; row++) {
      const speed = row === 0 ? FOAM.speedIn : FOAM.speedOut;
      const x = wrapX(k * FOAM.spacing + time * speed);
      const y = WATER_TOP + 1 + row;
      const len = FOAM.minLen + ((k + row) % 3) * 2;
      fadeRun(ctx, x, y, len, palette.moonHalo, FOAM.visible - depthOf(y) * 0.5);
    }
  }
}

/** Flickering moonlight dashes in a column under the moon, dimming with depth. */
function paintMoonGlitter(frame: WaterFrame): void {
  const { ctx, palette, time } = frame;
  const slot = Math.floor(time * MOON.flicker);
  for (let row = 1; row <= MOON.rows; row++) {
    const y = WATER_TOP + row;
    if (noise(y, slot, MOON.seed) < MOON.chance) continue;
    const d = depthOf(y);
    const spread = (noise(y, slot, MOON.seed + 1) - 0.5) * 2 * MOON.half * (1 - d * 0.5);
    const len = MOON.minLen + Math.floor(noise(y, slot, MOON.seed + 2) * 4);
    fadeRun(ctx, Math.round(MOON_X + spread), y, len, palette.moon, 1 - d * 0.85);
  }
}

/** Shimmering vertical streaks under each lamp, broken into dashes and swaying a pixel. */
function paintLampStreaks(frame: WaterFrame, lamps: readonly LampSpot[]): void {
  const { ctx, palette, time } = frame;
  const slot = Math.floor(time * LAMP.flicker);
  for (const lamp of lamps) {
    if (frame.darkLamps.some((x) => Math.abs(x - lamp.x) <= LAMP.darkReach)) continue;
    for (let row = 1; row <= LAMP.reach; row++) {
      const y = WATER_TOP + row;
      if (noise(lamp.x, y, slot + LAMP.seed) < LAMP.gap) continue;
      const sway = Math.round(Math.sin(y * 0.7 + time * 3 + lamp.x) * 0.6);
      const d = depthOf(y);
      fadeRun(ctx, lamp.x + sway, y, LAMP.width, lampColour(palette, d), 1 - d * 1.1);
    }
  }
}

/** Rain splashes: a pair of lit pixels either side of an impact, appearing at random in the upper water. */
function paintRain(frame: WaterFrame): void {
  const slot = Math.floor(frame.time * RAIN.rate);
  for (let k = 0; k < RAIN.count; k++) {
    if (noise(k, slot, RAIN.seed) < RAIN.chance) continue;
    const x = Math.floor(noise(k, slot, RAIN.seed + 1) * WATER_WIDTH);
    const y = WATER_TOP + 1 + Math.floor(noise(k, slot, RAIN.seed + 2) * RAIN.rows);
    fadeDot(frame.ctx, x - 1, y, frame.palette.stars, RAIN.visible);
    fadeDot(frame.ctx, x + 1, y, frame.palette.stars, RAIN.visible);
  }
}
