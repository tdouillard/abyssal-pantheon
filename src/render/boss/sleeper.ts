// Sleeper arena: a colossal violet cephalopod mantle rises from the mist with brow folds, one huge closed eye with bulging lids, small closed eyes, thick suckered tentacles curling into the mist, and ruined pillars floating in the void.
import { ditherGlow, ditherGradient, hazeBox } from '../hub/kit';
import { fogMask, polyMaskBox, ribbonMask, ribbonSamples, suckerRow, taper, volumePart, type Hide } from './anatomy';
import { billow, lairGradient, specks } from './backdrop';
import { rampOf } from './palette';
import { paintSea } from './sea';
import { domePoints, dottedPath, frameOf, polyGlow, spotsIn, type Frame } from './shapes';
import type { ArenaEnv, BossPainter, BossPalette } from './types';

type Spine = ReadonlyArray<readonly [number, number]>;
const HORIZON = 150;
const MANTLE = { x: 320, y: 20, rx: 232, ry: 160 };
const MANTLE_LIGHT = { x: -0.3, y: -0.5, z: 0.6 } as const;
const MANTLE_ROUND = 80;
const MANTLE_RIM = '#9ad8ff';
const MANTLE_RAMP = ['#2a2440', '#3c3660', '#55507e', '#6e6898', '#8a84b4', '#b0aad8'] as const;
const FOLDS: readonly Spine[] = [
  [[150, 52], [220, 30], [320, 22], [420, 30], [490, 52]],
  [[134, 84], [210, 62], [320, 54], [430, 62], [506, 84]],
  [[140, 114], [214, 96], [320, 92], [426, 96], [500, 114]],
  [[170, 144], [232, 132], [320, 128], [408, 132], [470, 144]],
];
const FOLD_WIDTH = 12;
const UPPER_LID: Spine = [[200, 118], [248, 70], [320, 56], [392, 70], [440, 118]];
const LOWER_LID: Spine = [[200, 118], [248, 166], [320, 180], [392, 166], [440, 118]];
const LID_ROUND = 22;
const LASH_COUNT = 11;
const LASH = { length: 22, root: 6, tip: 1 };
/** The seam where the lids meet: the upper lid covers about 60% of the almond, the lower lid the rest. */
const SEAM: Spine = [[200, 118], [260, 126], [320, 130], [380, 126], [440, 118]];
const UPPER_LID_RAMP = rampOf('#1a1430', '#5a4a90');
const SEAM_BLEED = 2;
interface LidCurves {
  readonly upper: Spine;
  readonly seam: Spine;
  readonly lower: Spine;
}
const SMALL_EYES: ReadonlyArray<{ x: number; y: number; r: number }> = [
  { x: 176, y: 96, r: 22 },
  { x: 466, y: 100, r: 20 },
  { x: 250, y: 36, r: 16 },
  { x: 396, y: 34, r: 16 },
];
const RUNES: readonly Spine[] = [
  [[304, 4], [316, 16], [328, 4]],
  [[316, -2], [316, 22]],
];
/** Tentacles: thick, suckered, curling at the tips; the last two drape over the horizon mist. */
const BEARD: ReadonlyArray<Spine> = [
  [[120, 150], [96, 210], [130, 262], [104, 300], [132, 332]],
  [[160, 160], [140, 220], [176, 280], [150, 320], [182, 346]],
  [[196, 170], [186, 230], [216, 286], [206, 326]],
  [[444, 170], [454, 230], [424, 286], [434, 326]],
  [[480, 160], [500, 220], [464, 280], [490, 320], [458, 346]],
  [[520, 150], [544, 210], [510, 262], [536, 300], [508, 332]],
  [[124, 150], [60, 166], [40, 130], [70, 112]],
  [[516, 150], [580, 166], [600, 130], [570, 112]],
];
const BEARD_ROOT = 40;
const BEARD_TIP = 8;
const STAR_COUNT = 50;
const NEBULA = ['#4a2a7a', '#2a6a7a'] as const;
const NEBULA_COUNT = 80;
const PILLARS: ReadonlyArray<Spine> = [
  [[22, 340], [24, 210], [30, 196], [36, 206], [40, 190], [48, 200], [52, 340]],
  [[588, 330], [592, 200], [598, 186], [604, 198], [610, 184], [618, 330]],
  [[56, 120], [60, 60], [66, 48], [72, 62], [78, 50], [86, 120]],
  [[540, 110], [546, 40], [552, 28], [558, 42], [566, 30], [574, 110]],
];
const ISLANDS: ReadonlyArray<Spine> = [
  [[0, 340], [40, 326], [110, 330], [130, 360], [0, 360]],
  [[500, 360], [520, 336], [600, 332], [640, 352], [640, 360]],
];
const MIST = { band: 26, strength: 0.6 };

function hide(palette: BossPalette, seed: number, ramp: readonly string[] = palette.body): Hide {
  return { ramp, rim: palette.rim, outline: ramp[0] ?? '#000000', seed };
}

/** The mantle: a tall volume-shaded dome, mid-value violet, lit cool from the nebula behind. */
function paintMantle(env: ArenaEnv, F: Frame): void {
  const { width, height, body: ctx, palette, rng } = env;
  const mask = polyMaskBox(F.path(domePoints(MANTLE.x, MANTLE.y, MANTLE.rx, MANTLE.ry, 48)), width, height);
  volumePart(ctx, mask, { ...hide(palette, 1, MANTLE_RAMP), light: MANTLE_LIGHT, rim: MANTLE_RIM, roundness: F.r(MANTLE_ROUND) });
  spotsIn(ctx, mask, rng, NEBULA_COUNT, NEBULA[0] ?? '#000000');
  spotsIn(ctx, mask, rng, STAR_COUNT, '#e9fff0');
}

/** Deep wrinkle folds across the brow: curved ridges, each a dark groove lit on its upper lip. */
function paintFolds(env: ArenaEnv, F: Frame): void {
  const { width, height, body: ctx } = env;
  const groove = MANTLE_RAMP[0] ?? '#000000';
  FOLDS.forEach((fold, i) => {
    volumePart(ctx, ribbonMask(ribbonSamples(F.path(fold), taper(F.r(FOLD_WIDTH), F.r(FOLD_WIDTH * 0.6), 0.2)), width, height), { ramp: [groove, groove, MANTLE_RAMP[2] ?? groove, MANTLE_RAMP[4] ?? groove], rim: MANTLE_RIM, outline: groove, seed: 30 + i, roundness: F.r(5) });
  });
}

/** An almond closed lid: a dark socket between two thick, bulging lids lashed with tiny tentacles. */
/** A closed eye: the whole almond is lid flesh; the upper lid (darker) covers the top share, the lower lid the rest, meeting at the seam. */
function paintClosedEye(env: ArenaEnv, F: Frame, eye: LidCurves, lashes: number, seed: number, roundness: number): void {
  const { width, height, body: ctx, palette } = env;
  const upperLid = polyMaskBox(F.path([...eye.upper, ...[...eye.seam].reverse()]), width, height);
  const lowerLid = polyMaskBox(F.path([...eye.seam, ...[...eye.lower].reverse()]), width, height);
  volumePart(ctx, upperLid, { ramp: UPPER_LID_RAMP, rim: palette.rim, outline: UPPER_LID_RAMP[0] ?? '#000000', seed, roundness: F.r(roundness) });
  volumePart(ctx, lowerLid, { ...hide(palette, seed + 1), roundness: F.r(roundness) });
  for (let i = 0; i < lashes; i++) {
    const t = i / (lashes - 1);
    const p = pointOn(eye.upper, t);
    const lash = [p, [p[0] + (t - 0.5) * 12, p[1] - LASH.length * 0.6], [p[0] + (t - 0.5) * 18, p[1] - LASH.length]] as const;
    volumePart(ctx, ribbonMask(ribbonSamples(F.path(lash), taper(F.r(LASH.root), F.r(LASH.tip), 0.1)), width, height), hide(palette, seed + 10 + i));
  }
}

function pointOn(spine: Spine, t: number): readonly [number, number] {
  const idx = Math.min(spine.length - 1, Math.floor(t * (spine.length - 1)));
  return spine[idx] ?? [0, 0];
}

function paintEyes(env: ArenaEnv, F: Frame): void {
  paintClosedEye(env, F, { upper: UPPER_LID, seam: SEAM, lower: LOWER_LID }, LASH_COUNT, 50, LID_ROUND);
  for (const [i, e] of SMALL_EYES.entries()) {
    const r = e.r;
    const upper: Spine = [[e.x - r, e.y], [e.x, e.y - r * 0.6], [e.x + r, e.y]];
    const seam: Spine = [[e.x - r, e.y], [e.x, e.y + r * 0.1], [e.x + r, e.y]];
    const lower: Spine = [[e.x - r, e.y], [e.x, e.y + r * 0.6], [e.x + r, e.y]];
    paintClosedEye(env, F, { upper, seam, lower }, 4, 60 + i * 4, 4);
  }
}

/** Thick suckered tentacles from under the mantle, curling at their tips; some drape over the horizon mist. */
function paintBeard(env: ArenaEnv, F: Frame): void {
  const { width, height, body: ctx, palette } = env;
  const ramp = rampOf('#2a2446', '#8a7ad0');
  BEARD.forEach((spine, i) => {
    const samples = ribbonSamples(F.path(spine), taper(F.r(BEARD_ROOT), F.r(BEARD_TIP), 0.3));
    const mask = ribbonMask(samples, width, height);
    volumePart(ctx, mask, { ...hide(palette, 20 + i, ramp), roundness: F.r(12) });
    suckerRow(ctx, samples, spine[0]?.[0] !== undefined && spine[0][0] < 320 ? 1 : -1, 3, 2, ramp[0] ?? '#000000', ramp[4] ?? '#ffffff');
    fogMask(ctx, mask, palette.haze, 0.15);
  });
}

/** Mist lies over the horizon: a soft band that swallows the lower tentacles. */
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
  paintFolds(env, F);
  paintEyes(env, F);
  paintMist(env, F);
}

/** Acid-green seams of the eyes and the runes on the brow. */
function paintGlow(env: ArenaEnv): void {
  const { glow: ctx, palette } = env;
  const F = frameOf(env.width, env.height);
  polyGlow(ctx, F.path(SEAM), palette.glow[2] ?? '#ffffff', 1);
  for (const dy of [-SEAM_BLEED, SEAM_BLEED]) dottedPath(ctx, F.path(SEAM.map(([x, y]) => [x, y + dy] as const)), palette.glow[1] ?? '#ffffff', 2);
  for (const e of SMALL_EYES) {
    const seam: Spine = [[e.x - e.r, e.y], [e.x, e.y + e.r * 0.1], [e.x + e.r, e.y]];
    polyGlow(ctx, F.path(seam), palette.glow[2] ?? '#ffffff', 1);
  }
  for (const rune of RUNES) polyGlow(ctx, F.path(rune), palette.glow[1] ?? '#ffffff', 2);
}

/** Ruined pillars and islands in the void, each with a cool rim. */
function paintRuins(env: ArenaEnv, F: Frame): void {
  const { width, height, back: ctx } = env;
  const stone = rampOf('#1a1830', '#6a78b0');
  for (const pillar of [...PILLARS, ...ISLANDS]) {
    volumePart(ctx, polyMaskBox(F.path(pillar), width, height), { ramp: stone, rim: '#9ac0ff', outline: stone[0] ?? '#000000', seed: 70, roundness: F.r(6) });
  }
}

function back(env: ArenaEnv): void {
  const { width, height, back: ctx, palette, rng } = env;
  const F = frameOf(width, height);
  const top = F.p(0, HORIZON).y;
  lairGradient(ctx, width, top + 1, palette.lair);
  const halo = F.p(MANTLE.x, MANTLE.y + 40);
  ditherGlow(ctx, halo.x, halo.y, F.r(280), palette.halo, 0.9);
  ditherGlow(ctx, F.p(160, 80).x, F.p(160, 80).y, F.r(170), palette.halo, 0.5);
  ditherGlow(ctx, F.p(480, 70).x, F.p(480, 70).y, F.r(160), palette.halo, 0.45);
  specks(ctx, width, top, rng, 160, ['#e9fff0', '#9ad8ff']);
  billow(ctx, width, height, F.p(90, 230).x, F.p(90, 230).y, F.r(70), F.r(16), 7, palette.haze);
  billow(ctx, width, height, F.p(560, 210).x, F.p(560, 210).y, F.r(64), F.r(14), 7, palette.haze);
  paintRuins(env, F);
  paintSea(ctx, width, height, F, { horizon: HORIZON, stops: [palette.haze, palette.lair[1] ?? '#000000', palette.lair[0] ?? '#000000', palette.lair[0] ?? '#000000'], glitter: palette.halo[2] ?? '#ffffff', lightX: 320 }, rng);
  ditherGradient(ctx, 0, top - 14, width, 28, [[0, palette.lair[0] ?? '#000000'], [0.5, palette.haze], [1, palette.lair[0] ?? '#000000']]);
}

/** The void is indigo; the mid-violet mantle is lit cool by the nebula, and acid green marks its seams and runes. */
function tune(palette: BossPalette): BossPalette {
  return {
    ...palette,
    body: rampOf('#2a2440', '#8a84b4'),
    rim: '#9ad8ff',
    lair: ['#1a1036', '#0c0620', '#030109'],
    haze: '#2a1a4e',
    halo: ['#2a1a60', '#6a4ac0', '#b6ff3d'],
  };
}

/** Sleeper painter: back, body and glow layers for the Sleeper's Threshold arena. */
export const sleeper: BossPainter = { back, body: paintBody, glow: paintGlow, tune };
