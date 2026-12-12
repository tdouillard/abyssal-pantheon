// The hanging lantern from the beam: a pendulum that sways on a chain and swings harder on a reaction, with a flickering flame.
import { tone } from './cabinPalette';
import { LANTERN_CHAIN, LANTERN_PIVOT } from './cabinLayout';
import type { Point } from './humanoid';
import { litBox } from './litShapes';
import type { Pixels } from './pixels';

const SWAY_BASE = 0.22;
const SWAY_RATE = 1.3;
const SWING_EXTRA = 0.5;
const FLAME_RATE = 11;
const BODY_W = 10;
const BODY_H = 14;
const CAGE_STEP = 3;
const BOX_PAD = 2;

/** Pendulum angle at time t; `swing` in 0..1 adds the harder swing of a reaction. */
export function lanternAngle(t: number, swing: number): number {
  return (SWAY_BASE + swing * SWING_EXTRA) * Math.sin(t * SWAY_RATE);
}

/** Centre of the lantern body for a pendulum angle. */
export function lanternBody(angle: number): Point {
  return {
    x: LANTERN_PIVOT.x + Math.round(LANTERN_CHAIN * Math.sin(angle)),
    y: LANTERN_PIVOT.y + LANTERN_CHAIN + Math.round(LANTERN_CHAIN * (Math.cos(angle) - 1)) + BODY_H / 2,
  };
}

/** Hotspot box covering the chain and the body, in native pixels. */
export function lanternRect(angle: number): { x: number; y: number; width: number; height: number } {
  const body = lanternBody(angle);
  return {
    x: body.x - BODY_W / 2 - BOX_PAD,
    y: LANTERN_PIVOT.y,
    width: BODY_W + BOX_PAD * 2,
    height: body.y + BODY_H / 2 + BOX_PAD - LANTERN_PIVOT.y,
  };
}

/** Draws the chain, the brass cage with its glass and flame, and the cap and base. */
export function drawLantern(px: Pixels, t: number, angle: number): void {
  const body = lanternBody(angle);
  const left = body.x - BODY_W / 2;
  const top = body.y - BODY_H / 2;
  px.line(LANTERN_PIVOT.x, LANTERN_PIVOT.y, body.x, top - 2, tone('iron', 1));
  px.set(body.x, top - 3, tone('brass', 5));
  litBox(px, left, top, BODY_W, BODY_H, 'brass');
  px.fill(left + 2, top + 2, BODY_W - 4, BODY_H - 4, tone('lamp', Math.sin(t * FLAME_RATE) > 0.1 ? 5 : 4));
  px.fill(left + 3, top + 3, BODY_W - 6, 2, tone('white', 0));
  for (let x = left + CAGE_STEP; x < left + BODY_W - 1; x += CAGE_STEP) px.fill(x, top + 1, 1, BODY_H - 2, tone('brassDark', 2));
  litBox(px, left - 1, top - 3, BODY_W + 2, 3, 'brassDark');
  px.fill(left + 1, top + BODY_H, BODY_W - 2, 2, tone('brassDark', 1));
}

/** Warm flicker level (0..1) shared by the light pool and the flame. */
export function lanternFlicker(t: number): number {
  return 0.85 + 0.15 * Math.sin(t * FLAME_RATE * 1.7);
}
