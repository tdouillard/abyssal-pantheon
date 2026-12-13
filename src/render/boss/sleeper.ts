// Sleeper arena: a colossal sleeping face fills the top half, its lower face becomes a curtain of tentacles, and stars show inside the silhouette.
import { backlight, billow, calmZone, depthHaze, framing, lairGradient, specks } from './backdrop';
import { blobsIn, fogMask, polyMaskBox, ribbonMask, ribbonSamples, scales, taper, volumePart, type Hide } from './anatomy';
import { rampOf } from './palette';
import { dottedPath, domePoints, frameOf, polyGlow, spotsIn, type Frame } from './shapes';
import type { ArenaEnv, BossPainter, BossPalette } from './types';

const FACE = { x: 320, y: 70, rx: 236, ry: 150 };
const FACE_LIGHT = { x: 0.4, y: -0.6, z: 0.3 };
const BROW = [[170, 120], [240, 104], [320, 110], [400, 104], [470, 120]] as const;
const LIDS = [
  [[196, 150], [236, 172], [290, 166]],
  [[350, 166], [404, 172], [444, 150]],
] as const;
const LASHES = [0, 1, 2, 3, 4, 5] as const;
const TENDRILS = [
  [[196, 196], [186, 250], [200, 310], [176, 360]],
  [[230, 210], [226, 262], [244, 320], [236, 360]],
  [[264, 220], [262, 280], [276, 330], [272, 360]],
  [[296, 226], [300, 290], [292, 340], [300, 360]],
  [[330, 226], [334, 290], [344, 340], [340, 360]],
  [[364, 220], [378, 280], [368, 330], [384, 360]],
  [[398, 210], [412, 262], [400, 320], [416, 360]],
  [[430, 196], [444, 250], [456, 310], [446, 360]],
] as const;
const RUNES = [
  [[300, 24], [312, 40], [324, 24]],
  [[312, 18], [312, 46]],
  [[298, 36], [326, 36]],
  [[288, 52], [336, 52]],
] as const;
const RUNE_BAR = [[296, 58], [328, 58]] as const;
const STARS = ['#e9fff0', '#b6ff3d', '#9ad8ff'] as const;
const NEBULA = ['#4a2a7a', '#2a6a7a'] as const;
const STAR_COUNT = 260;
const NEBULA_COUNT = 90;
const SEA_LIGHT = { x: 0.2, y: -0.8, z: 0.35 } as const;
const ISLANDS = [
  [[30, 330], [70, 300], [120, 308], [150, 336], [120, 360], [40, 360]],
  [[520, 300], [580, 288], [620, 312], [640, 340], [610, 360], [520, 360]],
] as const;

function hide(palette: BossPalette, seed: number): Hide {
  return { ramp: palette.body, rim: palette.rim, outline: palette.outline, seed };
}

function curtain(env: ArenaEnv, F: Frame): void {
  const { width, height, body: ctx, palette } = env;
  TENDRILS.forEach((spine, i) => {
    const mask = ribbonMask(ribbonSamples(F.path(spine), taper(F.r(16), F.r(3), 0.3)), width, height);
    volumePart(ctx, mask, { ...hide(palette, 20 + i), light: SEA_LIGHT });
    if (i % 2 === 0) fogMask(ctx, mask, palette.haze, 0.15);
  });
}

function faceMass(env: ArenaEnv, F: Frame): void {
  const { width, height, body: ctx, palette, rng } = env;
  const mask = polyMaskBox(F.path(domePoints(FACE.x, FACE.y, FACE.rx, FACE.ry, 40)), width, height);
  const dusk = rampOf('#2a1846', palette.rim);
  volumePart(ctx, mask, { ramp: dusk, rim: palette.rim, outline: dusk[0] ?? '#000000', seed: 1, light: FACE_LIGHT, roundness: F.r(90) });
  scales(ctx, mask, 6, dusk[0] ?? '#000000', dusk[3] ?? '#ffffff');
  spotsIn(ctx, mask, rng, NEBULA_COUNT, NEBULA[0] ?? '#000000');
  spotsIn(ctx, mask, rng, STAR_COUNT, STARS[0] ?? '#ffffff');
  spotsIn(ctx, mask, rng, STAR_COUNT, STARS[2] ?? '#ffffff');
}

function browAndLids(env: ArenaEnv, F: Frame): void {
  const { width, height, body: ctx, palette } = env;
  volumePart(ctx, ribbonMask(ribbonSamples(F.path(BROW), taper(F.r(44), F.r(26), 0.3)), width, height), hide(palette, 2));
  for (const lid of LIDS) {
    volumePart(ctx, ribbonMask(ribbonSamples(F.path(lid), taper(F.r(18), F.r(8), 0.2)), width, height), hide(palette, 3));
    for (const i of LASHES) {
      const p = lid[Math.min(lid.length - 1, Math.floor((i / LASHES.length) * lid.length))];
      if (!p) continue;
      const lash = [[p[0], p[1]], [p[0] + (i - 2.5) * 3, p[1] + 14], [p[0] + (i - 2.5) * 5, p[1] + 26]] as const;
      volumePart(ctx, ribbonMask(ribbonSamples(F.path(lash), taper(F.r(4), F.r(1), 0.1)), width, height), hide(palette, 4 + i));
    }
  }
}

function paintBody(env: ArenaEnv): void {
  const F = frameOf(env.width, env.height);
  curtain(env, F);
  faceMass(env, F);
  browAndLids(env, F);
}

function paintGlow(env: ArenaEnv): void {
  const { width, height, glow: ctx, palette } = env;
  const F = frameOf(width, height);
  for (const rune of RUNES) dottedPath(ctx, F.path(rune), palette.glow[2] ?? '#ffffff', 1);
  polyGlow(ctx, F.path(RUNE_BAR), palette.glow[1] ?? '#ffffff', 1);
  blobsIn(ctx, polyMaskBox(F.path(domePoints(FACE.x, FACE.y, FACE.rx, FACE.ry, 40)), width, height), env.rng, 40, [palette.glow[1] ?? '#ffffff']);
}

function paintBack(env: ArenaEnv): void {
  const { width, height, back: ctx, palette, rng } = env;
  const F = frameOf(width, height);
  lairGradient(ctx, width, height, palette.lair);
  backlight(ctx, F.p(FACE.x, 30).x, F.p(FACE.x, 30).y, F.r(260), palette.halo, 0.9);
  specks(ctx, width, height, rng, 200, STARS);
  billow(ctx, width, height, F.p(120, 200).x, F.p(120, 200).y, F.r(160), F.r(60), 10, palette.haze);
  billow(ctx, width, height, F.p(540, 190).x, F.p(540, 190).y, F.r(150), F.r(56), 10, palette.haze);
  depthHaze(ctx, width, height, palette.haze, height * 0.4, 0.35);
  for (const island of ISLANDS) framing(ctx, width, height, F.path(island), palette.lair[1] ?? '#000000');
  calmZone(ctx, width, height, palette.lair[2] ?? '#000000');
}

/** The dreaming void is indigo: the acid-green runes and starlight are the only bright things in it. */
function tune(palette: BossPalette): BossPalette {
  return { ...palette, lair: ['#1a1036', '#0c0620', '#030109'], haze: '#2a1a4e' };
}

/** Sleeper painter: back, body and glow layers for the Sleeper's Threshold arena. */
export const sleeper: BossPainter = { back: paintBack, body: paintBody, glow: paintGlow, tune };
