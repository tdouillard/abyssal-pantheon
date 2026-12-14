// Jormungandr arena: the Hadal Trench with no sky; volumetric walls veined with light, a green abyss glow behind the horizon, and a serpent whose coils arc from the walls to a head rearing top-centre.
import { mixHex } from '../../utils/color';
import { ditherGlow, ditherGradient, hazeBox } from '../hub/kit';
import { fogMask, polyMaskBox, ribbonMask, ribbonSamples, scales, taper, volumePart, type Hide, type Sample } from './anatomy';
import { calmZone, specks } from './backdrop';
import { headEye, headEyeGlow, paintHead, type HeadEye, type HeadInk, type HeadSpec } from './head';
import { rampOf } from './palette';
import { paintSea } from './sea';
import { frameOf, lineGlow, polyGlow, type Frame } from './shapes';
import type { ArenaEnv, BossPainter, BossPalette } from './types';

type Spine = ReadonlyArray<readonly [number, number]>;
const HORIZON = 150;
const WALL_LEFT: Spine = [[0, 0], [70, 0], [110, 60], [96, 120], [130, 180], [104, 250], [120, 320], [70, 360], [0, 360]];
const VEIN_LEFT: Spine = [[30, 30], [70, 90], [50, 160], [96, 210], [70, 280], [100, 340]];
const COIL_FAR: Spine = [[-10, 240], [40, 120], [150, 40], [320, 22], [490, 40], [600, 120], [650, 240]];
const COIL_LEFT: Spine = [[40, 372], [18, 300], [52, 236], [100, 196], [116, 150], [92, 118]];
const NECK: Spine = [[500, 260], [510, 190], [486, 130], [446, 104]];
/** The head rears over the board's top edge in profile, facing left, jaws wide. */
const HEAD: HeadSpec = {
  x: 430,
  y: 96,
  length: 230,
  height: 84,
  facing: -1,
  tilt: 0.12,
  open: 0.75,
  horns: [
    { at: 0.2, length: 0.55, lift: 0.45, root: 0.34 },
    { at: 0.08, length: 0.42, lift: 0.2, root: 0.26 },
  ],
  scale: 5,
};
const LIGHT = { x: 0.15, y: -0.85, z: 0.3 } as const;
const COIL_ROOT = 42;
const COIL_TIP = 34;
const SUBMERGE = 0.7;

function hide(palette: BossPalette, seed: number, ramp: readonly string[] = palette.body): Hide {
  return { ramp, rim: palette.rim, outline: palette.outline, seed, light: LIGHT };
}

/** Belly plates: a light band across the ribbon every few samples, so the coils read as banded scutes. */
function plates(ctx: ArenaEnv['body'], samples: readonly Sample[], every: number, colour: string): void {
  for (let i = 0; i < samples.length; i += every) {
    const s = samples[i];
    if (!s) continue;
    lineGlow(ctx, { x: s.x + (s.nx * s.w) / 2, y: s.y + (s.ny * s.w) / 2 }, { x: s.x - (s.nx * s.w) / 2, y: s.y - (s.ny * s.w) / 2 }, colour, 1);
  }
}

function paintCoil(env: ArenaEnv, F: Frame, spine: Spine, seed: number, far: boolean): void {
  const { width, height, body: ctx, palette } = env;
  const samples = ribbonSamples(F.path(spine), taper(F.r(COIL_ROOT), F.r(COIL_TIP), 0.3));
  const mask = ribbonMask(samples, width, height);
  volumePart(ctx, mask, { ...hide(palette, seed), roundness: F.r(18) });
  scales(ctx, mask, 5, palette.body[0] ?? '#000000', palette.body[4] ?? '#000000');
  plates(ctx, samples, 7, palette.body[1] ?? '#000000');
  if (far) fogMask(ctx, mask, palette.haze, 0.45);
}

function paintNeckAndHead(env: ArenaEnv, F: Frame): HeadEye {
  const { width, height, body: ctx, palette } = env;
  const neck = ribbonMask(ribbonSamples(F.path(NECK), taper(F.r(76), F.r(62), 0.3)), width, height);
  volumePart(ctx, neck, hide(palette, 7));
  scales(ctx, neck, 5, palette.body[0] ?? '#000000', palette.body[4] ?? '#000000');
  return paintHead(ctx, F, width, height, HEAD, headInk(palette));
}

function headInk(palette: BossPalette): HeadInk {
  return {
    hide: hide(palette, 8),
    horn: hide(palette, 9, rampOf('#3a3a2a', '#e8f0c0')),
    mouth: '#1a0508',
    tooth: '#e8f0d0',
    scaleDark: palette.body[1] ?? '#000000',
    scaleLight: palette.body[4] ?? '#000000',
  };
}

function paintBody(env: ArenaEnv): void {
  const F = frameOf(env.width, env.height);
  paintCoil(env, F, COIL_FAR, 20, true);
  paintCoil(env, F, COIL_LEFT, 21, false);
  paintCoil(env, F, mirror(COIL_LEFT), 22, false);
  paintNeckAndHead(env, F);
  submerge(env, F);
}

/** Everything below the horizon sinks into the abyss: the neck and coil ends fade into the water. */
function submerge(env: ArenaEnv, F: Frame): void {
  const { width, height, body: ctx, palette } = env;
  const top = F.p(0, HORIZON).y;
  hazeBox(ctx, 0, Math.floor(top), width, height - Math.floor(top), palette.lair[1] ?? '#000000', (_x, y) => Math.min(SUBMERGE, ((y - top) / F.r(60)) * SUBMERGE));
}

function mirror(spine: Spine): Spine {
  return spine.map(([x, y]) => [640 - x, y] as const);
}

/** Trench walls: volumetric rock with a dark lit face and vein lines, mirrored left and right. */
function paintWalls(env: ArenaEnv, F: Frame): void {
  const { width, height, back: ctx, palette } = env;
  const rock = rampOf(palette.lair[0] ?? '#000000', palette.rim);
  for (const wall of [WALL_LEFT, mirror(WALL_LEFT)]) {
    const mask = polyMaskBox(F.path(wall), width, height);
    volumePart(ctx, mask, { ramp: rock, rim: palette.rim, outline: rock[0] ?? '#000000', seed: 30, roundness: F.r(40), light: LIGHT });
  }
}

function paintGlow(env: ArenaEnv): void {
  const { glow: ctx, palette } = env;
  const F = frameOf(env.width, env.height);
  headEyeGlow(ctx, F, headEye(HEAD), palette.glow);
  for (const vein of [VEIN_LEFT, mirror(VEIN_LEFT)]) polyGlow(ctx, F.path(vein), palette.glow[1] ?? '#000000', 1);
}

function back(env: ArenaEnv): void {
  const { width, height, back: ctx, palette, rng } = env;
  const F = frameOf(width, height);
  const top = F.p(0, HORIZON).y;
  ditherGradient(ctx, 0, 0, width, top + 1, [
    [0, palette.lair[0] ?? '#000000'],
    [0.6, palette.lair[1] ?? '#000000'],
    [1, mixHex(palette.halo[1] ?? '#000000', palette.lair[1] ?? '#000000', 0.5)],
  ]);
  const abyss = F.p(320, HORIZON);
  ditherGlow(ctx, abyss.x, abyss.y, F.r(280), palette.halo, 0.9);
  ditherGlow(ctx, abyss.x, abyss.y, F.r(100), palette.halo, 1);
  paintWalls(env, F);
  specks(ctx, width, top, rng, 120, [palette.glow[1] ?? '#ffffff']);
  paintSea(ctx, width, height, F, { horizon: HORIZON, stops: [palette.lair[2] ?? '#000000', palette.lair[1] ?? '#000000', palette.lair[0] ?? '#000000', palette.lair[2] ?? '#000000'], glitter: palette.halo[1] ?? '#ffffff', lightX: 320 }, rng);
  calmZone(ctx, width, height, palette.lair[0] ?? '#000000');
}

/** The trench is black-green: the coils' scales and the green eyes separate from the walls. */
function tune(palette: BossPalette): BossPalette {
  return { ...palette, body: rampOf('#16412a', '#39FF9E'), lair: ['#0a2016', '#06110c', '#020503'], haze: '#0f3a2a', halo: ['#0c3a22', '#1f7a4a', '#7dffb0'] };
}

/** Jormungandr painter: back, body and glow layers for the Hadal Trench arena. */
export const jormungandr: BossPainter = { back, body: paintBody, glow: paintGlow, tune };
