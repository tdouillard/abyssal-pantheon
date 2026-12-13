// Jormungandr arena: the Hadal Trench with no sky; volumetric walls veined with light, a green abyss glow behind the horizon, and a serpent whose coils arc from the walls to a head rearing top-centre.
import { mixHex } from '../../utils/color';
import { ditherGlow, ditherGradient, hazeBox } from '../hub/kit';
import { fogMask, polyMaskBox, ribbonMask, ribbonSamples, scales, taper, volumePart, type Hide, type Sample } from './anatomy';
import { calmZone, specks } from './backdrop';
import { eyeGlow, eyeSocket, type Eye } from './eyes';
import { rampOf } from './palette';
import { paintSea } from './sea';
import { domePoints, dottedPath, fillMask, frameOf, lineGlow, polyMask, type Frame } from './shapes';
import type { ArenaEnv, BossPainter, BossPalette } from './types';

type Spine = ReadonlyArray<readonly [number, number]>;
const HORIZON = 150;
const WALL_LEFT: Spine = [[0, 0], [70, 0], [110, 60], [96, 120], [130, 180], [104, 250], [120, 320], [70, 360], [0, 360]];
const VEIN_LEFT: Spine = [[30, 30], [70, 90], [50, 160], [96, 210], [70, 280], [100, 340]];
const COIL_FAR: Spine = [[-10, 240], [40, 120], [150, 40], [320, 22], [490, 40], [600, 120], [650, 240]];
const COIL_LEFT: Spine = [[40, 372], [18, 300], [52, 236], [100, 196], [116, 150], [92, 118]];
const NECK: Spine = [[330, 250], [324, 190], [316, 150], [314, 118]];
const CRANIUM = { x: 316, y: 96, rx: 74, ry: 44 };
const SNOUT: Spine = [[300, 102], [246, 88], [196, 84], [150, 94]];
const MOUTH: Spine = [[300, 100], [150, 92], [160, 128], [298, 124]];
const LOWER_JAW: Spine = [[298, 118], [246, 132], [196, 138], [160, 134]];
const FANGS_UP: ReadonlyArray<readonly [number, number]> = [[266, 96], [236, 94], [206, 92], [176, 92]];
const FANGS_DOWN: ReadonlyArray<readonly [number, number]> = [[250, 130], [220, 134], [190, 134]];
const HORNS: readonly Spine[] = [
  [[352, 72], [404, 34], [456, 6]],
  [[344, 60], [392, 40], [436, 36]],
];
const BROW: Spine = [[268, 62], [304, 52], [336, 58]];
const EYES: readonly Eye[] = [
  { x: 290, y: 96, rx: 15, ry: 9, slit: true },
  { x: 342, y: 94, rx: 15, ry: 9, slit: true },
];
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

function paintHead(env: ArenaEnv, F: Frame): void {
  const { width, height, body: ctx, palette } = env;
  const neck = ribbonMask(ribbonSamples(F.path(NECK), taper(F.r(66), F.r(52), 0.3)), width, height);
  volumePart(ctx, neck, hide(palette, 7));
  scales(ctx, neck, 5, palette.body[0] ?? '#000000', palette.body[4] ?? '#000000');
  const cranium = polyMaskBox(F.path(domePoints(CRANIUM.x, CRANIUM.y, CRANIUM.rx, CRANIUM.ry, 32)), width, height);
  volumePart(ctx, cranium, { ...hide(palette, 8), roundness: F.r(24) });
  for (const horn of HORNS) volumePart(ctx, ribbonMask(ribbonSamples(F.path(horn), taper(F.r(24), F.r(2), 0.2)), width, height), hide(palette, 9));
  volumePart(ctx, ribbonMask(ribbonSamples(F.path(BROW), taper(F.r(18), F.r(8), 0.3)), width, height), hide(palette, 10));
  const snout = ribbonMask(ribbonSamples(F.path(SNOUT), taper(F.r(44), F.r(16), 0.2)), width, height);
  volumePart(ctx, snout, hide(palette, 11));
  fillMask(ctx, polyMask(width, height, F.path(MOUTH)), '#030504');
  volumePart(ctx, ribbonMask(ribbonSamples(F.path(LOWER_JAW), taper(F.r(24), F.r(8), 0.2)), width, height), hide(palette, 12));
  for (const fang of FANGS_UP) fillMask(ctx, polyMask(width, height, F.path([[fang[0] - 3, fang[1]], [fang[0] + 3, fang[1]], [fang[0], fang[1] + 9]])), palette.body[5] ?? '#ffffff');
  for (const fang of FANGS_DOWN) fillMask(ctx, polyMask(width, height, F.path([[fang[0] - 3, fang[1]], [fang[0] + 3, fang[1]], [fang[0], fang[1] - 8]])), palette.body[5] ?? '#ffffff');
  for (const eye of EYES) eyeSocket(ctx, width, height, F, eye, '#020704');
}

function paintBody(env: ArenaEnv): void {
  const F = frameOf(env.width, env.height);
  paintCoil(env, F, COIL_FAR, 20, true);
  paintCoil(env, F, COIL_LEFT, 21, false);
  paintCoil(env, F, mirror(COIL_LEFT), 22, false);
  paintHead(env, F);
  submerge(env, F);
}

/** Everything below the horizon sinks into the abyss: the neck and coil ends fade into the water. */
function submerge(env: ArenaEnv, F: Frame): void {
  const { width, height, body: ctx, palette } = env;
  const top = F.p(0, HORIZON).y;
  hazeBox(ctx, 0, Math.floor(top), width, height - Math.floor(top), palette.lair[1] ?? '#000000', () => SUBMERGE);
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
  for (const eye of EYES) eyeGlow(ctx, F, eye, palette.glow);
  for (const vein of [VEIN_LEFT, mirror(VEIN_LEFT)]) dottedPath(ctx, F.path(vein), palette.glow[1] ?? '#000000', 3);
  for (const fang of FANGS_DOWN) dottedPath(ctx, F.path([[fang[0], fang[1] - 8], [fang[0] - 1, fang[1] + 16], [fang[0] - 3, fang[1] + 30]]), palette.glow[1] ?? '#000000', 2);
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
