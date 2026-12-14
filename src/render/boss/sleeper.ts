// Sleeper arena: a colossal cephalopod mantle rises from the mist, its one enormous closed eye set low, fleshy lids, a thick suckered beard hanging into the mist beside the board, and faint stars inside the dome.
import { ditherGlow, ditherGradient, hazeBox } from '../hub/kit';
import { fogMask, polyMaskBox, ribbonMask, ribbonSamples, suckerRow, taper, volumePart, type Hide } from './anatomy';
import { billow, framing, lairGradient, specks } from './backdrop';
import { rampOf } from './palette';
import { paintSea } from './sea';
import { domePoints, dottedPath, fillMask, frameOf, polyGlow, spotsIn, type Frame } from './shapes';
import type { ArenaEnv, BossPainter, BossPalette } from './types';

type Spine = ReadonlyArray<readonly [number, number]>;
const HORIZON = 150;
const MANTLE = { x: 320, y: 60, rx: 184, ry: 170 };
/** The backlit nebula sits behind the mantle; its light rims the dome's edges. */
const MANTLE_LIGHT = { x: 0.1, y: -0.5, z: -0.5 } as const;
const MANTLE_ROUND = 60;
const FOLDS: readonly Spine[] = [
  [[170, 90], [220, 60], [320, 44], [420, 60], [470, 90]],
  [[160, 140], [210, 112], [320, 100], [430, 112], [480, 140]],
  [[200, 186], [250, 168], [320, 162], [390, 168], [440, 186]],
];
const UPPER_LID: Spine = [[248, 132], [290, 110], [320, 104], [350, 110], [392, 132]];
const LOWER_LID: Spine = [[248, 132], [290, 150], [320, 156], [350, 150], [392, 132]];
const LID_WIDTH = { upper: 30, lower: 24 };
const LASH_COUNT = 9;
const LASH = { length: 18, root: 5, tip: 1 };
const SEAM: Spine = [[262, 132], [320, 131], [378, 132]];
const SOCKET = '#05020a';
const RUNES: readonly Spine[] = [
  [[300, 50], [312, 70], [324, 50]],
  [[312, 42], [312, 76]],
  [[294, 60], [330, 60]],
];
const BEARD = [
  { root: [116, 196], mid: [96, 252], end: [132, 320], curl: [110, 342] },
  { root: [150, 204], mid: [136, 262], end: [166, 318], curl: [146, 344] },
  { root: [184, 210], mid: [180, 266], end: [200, 300], curl: [176, 320] },
  { root: [456, 210], mid: [460, 266], end: [440, 300], curl: [464, 320] },
  { root: [490, 204], mid: [504, 262], end: [474, 318], curl: [494, 344] },
  { root: [524, 196], mid: [544, 252], end: [508, 320], curl: [530, 342] },
] as const;
const BEARD_ROOT = 32;
const BEARD_TIP = 8;
const STARS = ['#e9fff0', '#9ad8ff'] as const;
const STAR_COUNT = 70;
const NEBULA = ['#4a2a7a', '#2a6a7a'] as const;
const NEBULA_COUNT = 90;
const ISLANDS: readonly Spine[] = [
  [[30, 330], [70, 300], [120, 308], [150, 336], [120, 360], [40, 360]],
  [[520, 300], [580, 288], [620, 312], [640, 340], [610, 360], [520, 360]],
];
const MIST = { band: 26, strength: 0.6 };

function hide(palette: BossPalette, seed: number, ramp: readonly string[] = palette.body): Hide {
  return { ramp, rim: palette.rim, outline: ramp[0] ?? '#000000', seed };
}

/** A beard tentacle: thick at the root, tapering, curling at the end, drawn as a kraken-style arm with suckers. */
function beardSamples(F: Frame, b: (typeof BEARD)[number]): ReturnType<typeof ribbonSamples> {
  return ribbonSamples(F.path([b.root, b.mid, b.end, b.curl]), taper(F.r(BEARD_ROOT), F.r(BEARD_TIP), 0.3));
}

/** The mantle: a tall rounded dome, volume-shaded and lit from behind, with wrinkle folds and faint stars inside. */
function paintMantle(env: ArenaEnv, F: Frame): void {
  const { width, height, body: ctx, palette, rng } = env;
  const dusk = rampOf('#120a20', '#3a2a66');
  const mask = polyMaskBox(F.path(domePoints(MANTLE.x, MANTLE.y, MANTLE.rx, MANTLE.ry, 48)), width, height);
  volumePart(ctx, mask, { ...hide(palette, 1, dusk), light: MANTLE_LIGHT, roundness: F.r(MANTLE_ROUND) });
  for (const fold of FOLDS) dottedPath(ctx, F.path(fold), dusk[0] ?? '#000000', 2);
  spotsIn(ctx, mask, rng, NEBULA_COUNT, NEBULA[0] ?? '#000000');
  spotsIn(ctx, mask, rng, STAR_COUNT, STARS[0] ?? '#ffffff');
}

/** The giant closed eye: a dark almond socket between thick, volume-shaded lids, lashed with tiny tentacles. */
function paintEye(env: ArenaEnv, F: Frame): void {
  const { width, height, body: ctx, palette } = env;
  fillMask(ctx, polyMaskBox(F.path([...UPPER_LID, ...[...LOWER_LID].reverse()]), width, height), SOCKET);
  volumePart(ctx, ribbonMask(ribbonSamples(F.path(UPPER_LID), taper(F.r(LID_WIDTH.upper), F.r(14), 0.3)), width, height), { ...hide(palette, 2), roundness: F.r(7) });
  volumePart(ctx, ribbonMask(ribbonSamples(F.path(LOWER_LID), taper(F.r(LID_WIDTH.lower), F.r(12), 0.3)), width, height), { ...hide(palette, 3), roundness: F.r(6) });
  for (let i = 0; i < LASH_COUNT; i++) {
    const t = i / (LASH_COUNT - 1);
    const p = pointOn(UPPER_LID, t);
    const lash = [p, [p[0] + (t - 0.5) * 10, p[1] - LASH.length * 0.6], [p[0] + (t - 0.5) * 16, p[1] - LASH.length]] as const;
    volumePart(ctx, ribbonMask(ribbonSamples(F.path(lash), taper(F.r(LASH.root), F.r(LASH.tip), 0.1)), width, height), hide(palette, 10 + i));
  }
}

function pointOn(spine: Spine, t: number): readonly [number, number] {
  const idx = Math.min(spine.length - 1, Math.floor(t * (spine.length - 1)));
  return spine[idx] ?? [0, 0];
}

/** The beard: six thick suckered tentacles from under the mantle, hanging on both sides of the board into the mist. */
function paintBeard(env: ArenaEnv, F: Frame): void {
  const { width, height, body: ctx, palette } = env;
  const ramp = rampOf('#2a1846', '#7a5ad0');
  BEARD.forEach((b, i) => {
    const samples = beardSamples(F, b);
    const mask = ribbonMask(samples, width, height);
    volumePart(ctx, mask, { ...hide(palette, 20 + i, ramp), roundness: F.r(12) });
    suckerRow(ctx, samples, b.root[0] < 320 ? 1 : -1, 4, 2, ramp[0] ?? '#000000', ramp[4] ?? '#ffffff');
    fogMask(ctx, mask, palette.haze, 0.15);
  });
}

/** Mist lies over the horizon: a soft band that swallows the lower beard. */
function paintMist(env: ArenaEnv, F: Frame): void {
  const { width, height, body: ctx, palette } = env;
  const top = F.p(0, HORIZON).y;
  const band = F.r(MIST.band);
  hazeBox(ctx, 0, Math.floor(top - band / 2), width, Math.ceil(band * 2), palette.haze, (_x, y) => MIST.strength * Math.max(0, 1 - Math.abs(y - top) / band));
  hazeBox(ctx, 0, Math.floor(top), width, height - Math.floor(top), palette.lair[1] ?? '#000000', () => MIST.strength * 0.6);
}

function paintBody(env: ArenaEnv): void {
  const F = frameOf(env.width, env.height);
  paintBeard(env, F);
  paintMantle(env, F);
  paintEye(env, F);
  paintMist(env, F);
}

/** Acid-green seam of the closed eye and the runes on the brow. */
function paintGlow(env: ArenaEnv): void {
  const { glow: ctx, palette } = env;
  const F = frameOf(env.width, env.height);
  polyGlow(ctx, F.path(SEAM), palette.glow[2] ?? '#ffffff', 2);
  for (const rune of RUNES) polyGlow(ctx, F.path(rune), palette.glow[1] ?? '#ffffff', 2);
}

function back(env: ArenaEnv): void {
  const { width, height, back: ctx, palette, rng } = env;
  const F = frameOf(width, height);
  const top = F.p(0, HORIZON).y;
  lairGradient(ctx, width, top + 1, palette.lair);
  const nebulaA = F.p(150, 70);
  const nebulaB = F.p(490, 60);
  ditherGlow(ctx, nebulaA.x, nebulaA.y, F.r(200), palette.halo, 0.6);
  ditherGlow(ctx, nebulaB.x, nebulaB.y, F.r(190), palette.halo, 0.5);
  const rim = F.p(MANTLE.x, MANTLE.y);
  ditherGlow(ctx, rim.x, rim.y, F.r(250), palette.halo, 0.8);
  specks(ctx, width, top, rng, 220, STARS);
  billow(ctx, width, height, F.p(90, 110).x, F.p(90, 110).y, F.r(70), F.r(16), 7, palette.haze);
  billow(ctx, width, height, F.p(560, 100).x, F.p(560, 100).y, F.r(64), F.r(14), 7, palette.haze);
  for (const island of ISLANDS) framing(ctx, width, height, F.path(island), palette.lair[1] ?? '#000000');
  paintSea(ctx, width, height, F, { horizon: HORIZON, stops: [palette.haze, palette.lair[1] ?? '#000000', palette.lair[0] ?? '#000000', palette.lair[0] ?? '#000000'], glitter: palette.halo[2] ?? '#ffffff', lightX: 320 }, rng);
  ditherGradient(ctx, 0, top - 14, width, 28, [[0, palette.lair[0] ?? '#000000'], [0.5, palette.haze], [1, palette.lair[0] ?? '#000000']]);
}

/** The dreaming void is indigo: the nebula rims the mantle, and the acid-green seam and runes are the only bright things on it. */
function tune(palette: BossPalette): BossPalette {
  return {
    ...palette,
    body: rampOf('#1c1030', '#4a3a80'),
    rim: '#c8b8ff',
    lair: ['#1a1036', '#0c0620', '#030109'],
    haze: '#2a1a4e',
    halo: ['#2a1a50', '#5a3aa0', '#b6ff3d'],
  };
}

/** Sleeper painter: back, body and glow layers for the Sleeper's Threshold arena. */
export const sleeper: BossPainter = { back, body: paintBody, glow: paintGlow, tune };
