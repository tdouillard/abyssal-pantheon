// Fallback boss arena for ids without a painter: a dark mass with two arms and a glowing eye pair, in the BossDef colours.
import { backlight, calmZone, lairGradient } from './backdrop';
import { ellipseMask, eyeGlow, frameOf, paintPart, tubeMask, tubeSamples } from './shapes';
import type { ArenaEnv, BossPainter } from './types';

const MASS = { x: 320, y: 90, rx: 150, ry: 80 };
const ARMS = [
  [[200, 140], [120, 190], [60, 250], [40, 340]],
  [[440, 140], [520, 190], [580, 250], [600, 340]],
] as const;
const EYES = { dx: 30, y: 96, rx: 14, ry: 7 };
const LIGHT_ABOVE = { dx: 0, dy: -1 };

function back(env: ArenaEnv): void {
  const F = frameOf(env.width, env.height);
  const centre = F.p(320, 70);
  lairGradient(env.back, env.width, env.height, env.palette.lair);
  backlight(env.back, centre.x, centre.y, F.r(240), env.palette.halo, 1);
  calmZone(env.back, env.width, env.height, env.palette.lair[2]);
}

function body(env: ArenaEnv): void {
  const F = frameOf(env.width, env.height);
  const style = { ramp: env.palette.body, outline: env.palette.outline, rim: env.palette.rim, light: LIGHT_ABOVE, seed: 1 };
  for (const arm of ARMS) {
    paintPart(env.body, tubeMask(env.width, env.height, tubeSamples(F.path(arm), F.r(14), F.r(3))), style);
  }
  const c = F.p(MASS.x, MASS.y);
  paintPart(env.body, ellipseMask(env.width, env.height, c.x, c.y, F.r(MASS.rx), F.r(MASS.ry)), style);
}

function glow(env: ArenaEnv): void {
  const F = frameOf(env.width, env.height);
  for (const side of [-1, 1]) {
    const eye = F.p(MASS.x + side * EYES.dx, EYES.y);
    eyeGlow(env.glow, eye.x, eye.y, F.r(EYES.rx), F.r(EYES.ry), env.palette.glow, 0);
  }
}

/** Fallback painter: any boss without its own arena gets this silhouette. */
export const generic: BossPainter = { back, body, glow };
