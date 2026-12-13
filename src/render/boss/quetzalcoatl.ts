// Quetzalcoatl arena: a storm sky with a sunburst behind a long plumed head, a stepped temple on the horizon, a serpent coiling up from the sea, and layered wings framing the board.
import { mixHex } from '../../utils/color';
import { ditherGlow, ditherGradient, hazeBox } from '../hub/kit';
import { fogMask, grainLines, polyMaskBox, ribbonMask, ribbonSamples, scales, taper, volumePart, type Hide } from './anatomy';
import { billow, calmZone, silhouette, specks } from './backdrop';
import { eyeGlow, eyeSocket, type Eye } from './eyes';
import { rampOf } from './palette';
import { paintSea } from './sea';
import { domePoints, dottedPath, frameOf, polyGlow, type Frame } from './shapes';
import type { ArenaEnv, BossPainter, BossPalette } from './types';

type Spine = ReadonlyArray<readonly [number, number]>;
const HORIZON = 150;
const SUN = { x: 316, y: 96 };
const TEMPLE: ReadonlyArray<Spine> = [
  [[246, 150], [394, 150], [394, 128], [246, 128]],
  [[264, 128], [376, 128], [376, 108], [264, 108]],
  [[290, 108], [350, 108], [350, 88], [290, 88]],
];
const DOORWAY: Spine = [[312, 150], [326, 150], [326, 124], [312, 124]];
const SERPENT_FAR: Spine = [[226, 200], [200, 170], [214, 136], [262, 116], [300, 110]];
const SERPENT_FAR_R: Spine = [[414, 200], [440, 170], [426, 136], [378, 116], [340, 110]];
const HEAD = { x: 316, y: 84, rx: 56, ry: 38 };
const SNOUT: Spine = [[290, 88], [246, 90], [208, 96], [176, 106]];
const BEAK: Spine = [[284, 110], [240, 116], [204, 124], [186, 136]];
const EYES: readonly Eye[] = [
  { x: 296, y: 82, rx: 9, ry: 6, slit: true },
  { x: 334, y: 80, rx: 9, ry: 6, slit: true },
];
const BOLTS: readonly Spine[] = [
  [[120, 0], [100, 50], [130, 90], [96, 140], [120, 190], [70, 260]],
  [[530, 0], [556, 56], [520, 110], [560, 160], [536, 220], [580, 280]],
];
const FAN = { count: 13, near: 24, long: 150 };
const FAN_HUES = ['#1f9a7a', '#2fd6d0', '#d9a441'] as const;
const WING_ROWS = [
  { shoulder: [40, 250] as const, reach: 110, feathers: 7, root: 30, tip: 4, far: true },
  { shoulder: [40, 250] as const, reach: 140, feathers: 7, root: 26, tip: 3, far: false },
];
const LIGHT = { x: 0.2, y: -0.8, z: 0.35 } as const;

function hide(palette: BossPalette, seed: number, ramp: readonly string[] = palette.body): Hide {
  return { ramp, rim: palette.rim, outline: palette.outline, seed, light: LIGHT };
}

/** The temple on the horizon: stepped tiers in cold haze, with a warm doorway. */
function paintTemple(env: ArenaEnv, F: Frame): void {
  const { width, height, back: ctx, palette } = env;
  const stone = mixHex(palette.haze, '#8fb8e0', 0.3);
  for (const tier of TEMPLE) silhouette(ctx, width, height, F.path(tier), stone);
  silhouette(ctx, width, height, F.path(DOORWAY), mixHex(palette.glow[1] ?? '#000000', '#ffd27a', 0.4));
}

function paintSunburst(env: ArenaEnv, F: Frame): void {
  const { back: ctx, width, height, palette } = env;
  const c = F.p(SUN.x, SUN.y);
  for (let i = 0; i < FAN.count * 2; i++) {
    const a = (i / (FAN.count * 2)) * Math.PI * 2;
    const spread = Math.PI / 52;
    const far = F.r(260);
    silhouette(ctx, width, height, [c, { x: c.x + Math.cos(a - spread) * far, y: c.y + Math.sin(a - spread) * far }, { x: c.x + Math.cos(a + spread) * far, y: c.y + Math.sin(a + spread) * far }], palette.halo[1] ?? '#000000');
  }
}

/** One feather of the sun-fan: a tapered ribbon with a shaft line and barbs, in a jade, turquoise or gold ramp. */
function fanFeather(env: ArenaEnv, F: Frame, index: number): void {
  const { width, height, body: ctx, palette } = env;
  const a = Math.PI * (-0.95 + (0.9 * index) / (FAN.count - 1));
  const len = FAN.long - 20 * Math.abs(Math.cos(a)) + (index % 2) * 12;
  const root = [SUN.x + Math.cos(a) * FAN.near, SUN.y + Math.sin(a) * FAN.near] as const;
  const tip = [SUN.x + Math.cos(a) * len, SUN.y + Math.sin(a) * len] as const;
  const spine = F.path([root, [(root[0] + tip[0]) / 2, (root[1] + tip[1]) / 2], tip]);
  const samples = ribbonSamples(spine, taper(F.r(12), F.r(2), 0.3));
  const mask = ribbonMask(samples, width, height);
  const ramp = rampOf(FAN_HUES[index % FAN_HUES.length] ?? palette.rim, palette.rim);
  volumePart(ctx, mask, { ...hide(palette, 60 + index, ramp), roundness: F.r(4) });
  grainLines(ctx, mask, 3, ramp[5] ?? '#ffffff');
  polyGlow(ctx, spine, ramp[0] ?? '#000000', 1);
}

/** Wings: rows of tapered feathers from a shoulder fanning up and out, framing the board's left and right edges. */
function paintWing(env: ArenaEnv, F: Frame, side: 1 | -1): void {
  const { width, height, body: ctx, palette } = env;
  WING_ROWS.forEach((row, r) => {
    for (let f = 0; f < row.feathers; f++) {
      const a = Math.PI * (-0.75 + (0.4 * f) / (row.feathers - 1));
      const sx = side === 1 ? 640 - row.shoulder[0] : row.shoulder[0];
      const tip = [sx + side * Math.cos(a) * row.reach, row.shoulder[1] + Math.sin(a) * row.reach] as const;
      const spine = F.path([[sx, row.shoulder[1]], [(sx + tip[0]) / 2, (row.shoulder[1] + tip[1]) / 2 - 6], tip]);
      const samples = ribbonSamples(spine, taper(F.r(row.root), F.r(row.tip), 0.2));
      const mask = ribbonMask(samples, width, height);
      const ramp = rampOf(FAN_HUES[(f + r) % FAN_HUES.length] ?? palette.rim, palette.rim);
      volumePart(ctx, mask, hide(palette, 80 + r * 10 + f, ramp));
      grainLines(ctx, mask, 3, ramp[5] ?? '#ffffff');
      if (row.far) fogMask(ctx, mask, palette.haze, 0.3);
    }
  });
}

function paintSerpentFar(env: ArenaEnv, F: Frame): void {
  const { width, height, body: ctx, palette } = env;
  for (const spine of [SERPENT_FAR, SERPENT_FAR_R]) {
    const samples = ribbonSamples(F.path(spine), taper(F.r(46), F.r(30), 0.3));
    const mask = ribbonMask(samples, width, height);
    const jade = rampOf('#1f7a62', palette.rim);
    volumePart(ctx, mask, hide(palette, 40, jade));
    scales(ctx, mask, 5, jade[0] ?? '#000000', jade[4] ?? '#ffffff');
    fogMask(ctx, mask, palette.haze, 0.35);
  }
}

function paintHead(env: ArenaEnv, F: Frame): void {
  const { width, height, body: ctx, palette } = env;
  const jade = rampOf('#1f7a62', palette.rim);
  volumePart(ctx, polyMaskBox(F.path(domePoints(HEAD.x, HEAD.y, HEAD.rx, HEAD.ry, 32)), width, height), hide(palette, 90, jade));
  volumePart(ctx, ribbonMask(ribbonSamples(F.path(SNOUT), taper(F.r(40), F.r(14), 0.2)), width, height), hide(palette, 91, jade));
  volumePart(ctx, ribbonMask(ribbonSamples(F.path(BEAK), taper(F.r(18), F.r(4), 0.2)), width, height), hide(palette, 92, jade));
  for (const eye of EYES) eyeSocket(ctx, width, height, F, eye, '#021418');
}

function paintBody(env: ArenaEnv): void {
  const F = frameOf(env.width, env.height);
  paintSunburst(env, F);
  for (let i = 0; i < FAN.count; i++) fanFeather(env, F, i);
  paintSerpentFar(env, F);
  paintWing(env, F, -1);
  paintWing(env, F, 1);
  paintHead(env, F);
}

function paintGlow(env: ArenaEnv): void {
  const { glow: ctx, palette } = env;
  const F = frameOf(env.width, env.height);
  for (const eye of EYES) eyeGlow(ctx, F, eye, palette.glow);
  for (const bolt of BOLTS) polyGlow(ctx, F.path(bolt), palette.glow[2] ?? '#ffffff', 1);
  dottedPath(ctx, F.path([[SUN.x, SUN.y - 20], [SUN.x, 0]]), palette.glow[1] ?? '#ffffff', 4);
}

function back(env: ArenaEnv): void {
  const { width, height, back: ctx, palette, rng } = env;
  const F = frameOf(width, height);
  const top = F.p(0, HORIZON).y;
  ditherGradient(ctx, 0, 0, width, top + 1, [
    [0, palette.lair[0] ?? '#000000'],
    [0.7, palette.lair[1] ?? '#000000'],
    [1, palette.haze],
  ]);
  const sun = F.p(SUN.x, SUN.y);
  ditherGlow(ctx, sun.x, sun.y, F.r(230), palette.halo, 0.9);
  ditherGlow(ctx, sun.x, sun.y, F.r(70), palette.halo, 1);
  billow(ctx, width, height, F.p(80, 50).x, F.p(80, 50).y, F.r(120), F.r(40), 9, palette.lair[1] ?? '#000000');
  billow(ctx, width, height, F.p(580, 60).x, F.p(580, 60).y, F.r(110), F.r(36), 10, palette.lair[1] ?? '#000000');
  specks(ctx, width, top, rng, 40, [palette.glow[2] ?? '#ffffff']);
  paintTemple(env, F);
  paintSea(ctx, width, height, F, { horizon: HORIZON, stops: [palette.haze, palette.lair[1] ?? '#000000', palette.lair[0] ?? '#000000', palette.lair[0] ?? '#000000'], glitter: palette.glow[1] ?? '#ffffff', lightX: SUN.x }, rng);
  hazeBox(ctx, 0, 0, width, height, palette.haze, (_x, y) => (y > top ? 0.1 : 0));
  calmZone(ctx, width, height, palette.lair[0] ?? '#000000');
}

/** The storm sky is deep violet: the turquoise plumage and gold fan stand apart from it. */
function tune(palette: BossPalette): BossPalette {
  return { ...palette, lair: ['#2a1c5c', '#150c30', '#070413'], haze: '#24406e', halo: ['#2a4a7a', '#5fd8e8', '#fff0b0'], glow: ['#3a8ab0', '#8ff0ff', '#ffffff'] };
}

/** Quetzalcoatl painter: back, body and glow layers for the Storm Domain arena. */
export const quetzalcoatl: BossPainter = { back, body: paintBody, glow: paintGlow, tune };
