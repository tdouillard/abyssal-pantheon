// Scylla arena: volumetric sea-cliffs frame the strait and the sun backlights a matriarch eel-hound whose thick neck rises from the whirlpool, its kelp mane hanging behind it, with six smaller finned necks fanning out of the water.
import { mixHex } from '../../utils/color';
import { ditherGlow, ditherGradient, hazeBox } from '../hub/kit';
import { blobsIn, polyMaskBox, ribbonMask, ribbonSamples, taper, volumePart, type Hide, type Sample } from './anatomy';
import { calmZone, silhouette } from './backdrop';
import { headEye, headEyeGlow, paintHead, type HeadInk, type HeadSpec } from './head';
import { rampOf } from './palette';
import { paintSea } from './sea';
import { domePoints, dottedPath, frameOf, polyGlow, type Frame } from './shapes';
import type { ArenaEnv, BossPainter, BossPalette } from './types';

type Spine = ReadonlyArray<readonly [number, number]>;
const DESIGN_W = 640;
const HORIZON = 150;
const CLIFF: Spine = [[0, 0], [176, 0], [190, 70], [160, 140], [196, 220], [170, 290], [120, 360], [0, 360]];
const CRACKS: ReadonlyArray<Spine> = [
  [[60, 40], [70, 90], [56, 130], [72, 170]],
  [[110, 200], [120, 250], [104, 290]],
  [[30, 230], [40, 280]],
];
const LEDGES: ReadonlyArray<Spine> = [
  [[0, 118], [90, 122], [120, 118], [0, 116]],
  [[0, 262], [80, 266], [60, 262]],
];
const NESTS: ReadonlyArray<readonly [number, number]> = [[60, 120], [120, 206], [40, 296], [150, 270]];
const WHIRL = { x: 320, y: 232, rings: 8, rx: 30, ry: 8, step: 14, squash: 0.3 };
const SUBMERGE = 0.6;
const LIGHT = { x: 0.3, y: -0.9, z: 0.4 } as const;

/** The matriarch: a large profile head rising from the whirlpool, facing left, with a thick neck and a kelp mane. */
const MATRIARCH: HeadSpec = {
  x: 404,
  y: 70,
  length: 200,
  height: 78,
  facing: -1,
  tilt: 0.1,
  open: 0.7,
  horns: [{ at: 0.4, length: 0.3, lift: 0.5, root: 0.18 }],
  scale: 5,
};
const MATRIARCH_NECK: Spine = [[330, 250], [364, 204], [392, 150], [400, 100]];
const MATRIARCH_NECK_ROOT = 70;
const MATRIARCH_NECK_TIP = 56;
const MANE: readonly Spine[] = [
  [[396, 60], [420, 90], [424, 140], [412, 200]],
  [[404, 58], [436, 84], [444, 130], [434, 186]],
  [[412, 60], [440, 100], [452, 150], [446, 214]],
  [[388, 62], [400, 110], [396, 170], [384, 224]],
  [[380, 66], [372, 120], [360, 170], [352, 214]],
];
const TROPHIES: ReadonlyArray<{ x: number; y: number; r: number }> = [
  { x: 380, y: 170, r: 6 },
  { x: 402, y: 196, r: 5 },
  { x: 362, y: 210, r: 5 },
];
const BONE = '#e8e0c0';

interface NeckSpec {
  readonly spine: Spine;
  readonly head: HeadSpec;
}
/** Three necks on the left, three on the right; the last one arches high over the board's top. */
const NECKS: readonly NeckSpec[] = [
  { spine: [[250, 168], [222, 146], [200, 112], [172, 92], [146, 82]], head: { x: 140, y: 82, length: 50, height: 20, facing: -1, tilt: -0.35, open: 0.75, horns: [], scale: 0 } },
  { spine: [[236, 176], [196, 170], [158, 156], [122, 140], [92, 132]], head: { x: 86, y: 132, length: 40, height: 16, facing: -1, tilt: 0.05, open: 0.9, horns: [], scale: 0 } },
  { spine: [[200, 190], [162, 208], [124, 222], [96, 232], [70, 238]], head: { x: 64, y: 238, length: 56, height: 24, facing: -1, tilt: 0.3, open: 0.6, horns: [{ at: 0.3, length: 0.2, lift: 0.3, root: 0.2 }], scale: 0 } },
  { spine: [[430, 172], [470, 150], [486, 110], [474, 62]], head: { x: 470, y: 58, length: 44, height: 18, facing: 1, tilt: -0.2, open: 0.7, horns: [], scale: 0 } },
  { spine: [[450, 190], [500, 200], [540, 228], [570, 240]], head: { x: 576, y: 240, length: 52, height: 22, facing: 1, tilt: 0.25, open: 0.8, horns: [], scale: 0 } },
  { spine: [[470, 170], [530, 140], [560, 110], [540, 60], [500, 20], [450, 6]], head: { x: 444, y: 6, length: 46, height: 19, facing: -1, tilt: 0.15, open: 0.65, horns: [], scale: 0 } },
];

function mirror(spine: Spine): Spine {
  return spine.map(([x, y]) => [DESIGN_W - x, y] as const);
}

function hide(ramp: readonly string[], palette: BossPalette, seed: number, light: Hide['light'] = LIGHT): Hide {
  return { ramp, rim: palette.rim, outline: ramp[0] ?? '#000000', seed, light };
}

/** Cliffs: volumetric rock with cracks, ledges with nests, and tonal patches so the faces don't read as flat slabs. */
function paintCliffs(env: ArenaEnv, F: Frame): void {
  const { width, height, back: ctx, palette, rng } = env;
  const rock = rampOf(mixHex(palette.haze, '#4a7a80', 0.5), palette.rim);
  for (const side of [CLIFF, mirror(CLIFF)]) {
    const mask = polyMaskBox(F.path(side), width, height);
    volumePart(ctx, mask, { ...hide(rock, palette, 40), roundness: F.r(30) });
    blobsIn(ctx, mask, rng, 260, [rock[0] ?? '#000000', rock[4] ?? '#ffffff']);
  }
  for (const crack of CRACKS) polyGlow(ctx, F.path(crack), rock[0] ?? '#000000', 2);
  for (const ledge of LEDGES) silhouette(ctx, width, height, F.path(ledge), rock[3] ?? '#ffffff');
  for (const nest of NESTS) silhouette(ctx, width, height, F.path(domePoints(nest[0], nest[1], 9, 4, 14)), palette.lair[0] ?? '#000000');
}

function paintWhirl(env: ArenaEnv, F: Frame): void {
  for (let ring = 1; ring <= WHIRL.rings; ring++) {
    const rx = WHIRL.rx + ring * WHIRL.step;
    const ry = WHIRL.ry + ring * WHIRL.step * WHIRL.squash;
    const points = Array.from({ length: 96 }, (_, i) => {
      const a = (i / 96) * Math.PI * 2;
      return [WHIRL.x + Math.cos(a) * rx, WHIRL.y + Math.sin(a) * ry] as const;
    });
    dottedPath(env.back, F.path(points), env.palette.halo[0] ?? '#000000', 2);
  }
}

function matriarchInk(palette: BossPalette): HeadInk {
  const ramp = rampOf('#2a5a52', palette.rim);
  return { hide: hide(ramp, palette, 90), horn: hide(rampOf('#4a4030', BONE), palette, 91), mouth: '#14060a', tooth: BONE, scaleDark: ramp[0] ?? '#000000', scaleLight: ramp[4] ?? '#ffffff' };
}

/** The kelp mane: long tapered strands hanging behind the matriarch's skull and down her neck, painted before her. */
function paintMane(env: ArenaEnv, F: Frame): void {
  const { width, height, body: ctx, palette } = env;
  const kelp = rampOf('#4a9a50', '#c8f080');
  for (const strand of MANE) volumePart(ctx, ribbonMask(ribbonSamples(F.path(strand), taper(F.r(14), F.r(3), 0.3)), width, height), hide(kelp, palette, 50));
}

/** The matriarch's thick neck from the whirlpool, with bone and shell trophies tied on it. */
function paintMatriarchNeck(env: ArenaEnv, F: Frame): void {
  const { width, height, body: ctx, palette } = env;
  const ramp = rampOf('#2a5a52', palette.rim);
  const mask = ribbonMask(ribbonSamples(F.path(MATRIARCH_NECK), taper(F.r(MATRIARCH_NECK_ROOT), F.r(MATRIARCH_NECK_TIP), 0.2)), width, height);
  volumePart(ctx, mask, { ...hide(ramp, palette, 92), roundness: F.r(34) });
  for (const t of TROPHIES) silhouette(ctx, width, height, F.path(domePoints(t.x, t.y, t.r, t.r * 0.6, 12)), BONE);
}

/** The six smaller eel-hound necks: thick S-ribbons with dorsal fins, each ending in a profile head with its own size and angle. */
function paintNecks(env: ArenaEnv, F: Frame): void {
  const { width, height, body: ctx, palette } = env;
  const ramp = rampOf('#2a5a52', palette.rim);
  const ink = hound(palette, ramp);
  NECKS.forEach((neck, i) => {
    const samples = ribbonSamples(F.path(neck.spine), taper(F.r(22), F.r(9), 0.2));
    volumePart(ctx, ribbonMask(samples, width, height), hide(ramp, palette, 60 + i));
    fins(ctx, samples, ramp[0] ?? '#000000');
    paintHead(ctx, F, width, height, neck.head, ink);
  });
}

function hound(palette: BossPalette, ramp: readonly string[]): HeadInk {
  return { hide: hide(ramp, palette, 80), horn: hide(ramp, palette, 81), mouth: '#1a0508', tooth: '#e8f0d0', scaleDark: ramp[0] ?? '#000000', scaleLight: ramp[4] ?? '#ffffff' };
}

const FIN = { every: 6, height: 9 };

/** Fins along a neck's upper edge: small dark triangles every few samples, like eel dorsal fins. */
function fins(ctx: ArenaEnv['body'], samples: readonly Sample[], colour: string): void {
  ctx.fillStyle = colour;
  for (let i = 2; i < samples.length - 2; i += FIN.every) {
    const s = samples[i];
    if (!s) continue;
    const sign = s.ny > 0 ? -1 : 1;
    const nx = s.nx * sign;
    const ny = s.ny * sign;
    const base = s.w / 2;
    ctx.beginPath();
    ctx.moveTo(s.x + nx * base * 0.8, s.y + ny * base * 0.8);
    ctx.lineTo(s.x + nx * (base + FIN.height), s.y + ny * (base + FIN.height));
    ctx.lineTo(s.x - ny * 3, s.y + nx * 3);
    ctx.fill();
  }
}

function submerge(env: ArenaEnv, F: Frame): void {
  const { width, height, body: ctx, palette } = env;
  const top = F.p(0, HORIZON).y;
  hazeBox(ctx, 0, Math.floor(top), width, height - Math.floor(top), palette.lair[1] ?? '#000000', (_x, y) => Math.min(SUBMERGE, ((y - top) / F.r(60)) * SUBMERGE));
}

function paintBody(env: ArenaEnv): void {
  const F = frameOf(env.width, env.height);
  paintMane(env, F);
  paintMatriarchNeck(env, F);
  paintHead(env.body, F, env.width, env.height, MATRIARCH, matriarchInk(env.palette));
  paintNecks(env, F);
  submerge(env, F);
}

/** The matriarch's eye and the eel-hounds' eyes. */
function paintGlow(env: ArenaEnv): void {
  const { glow: ctx, palette } = env;
  const F = frameOf(env.width, env.height);
  headEyeGlow(ctx, F, headEye(MATRIARCH), palette.glow);
  for (const neck of NECKS) headEyeGlow(ctx, F, headEye(neck.head), palette.glow);
}

function back(env: ArenaEnv): void {
  const { width, height, back: ctx, palette, rng } = env;
  const F = frameOf(width, height);
  const top = F.p(0, HORIZON).y;
  ditherGradient(ctx, 0, 0, width, top + 1, [
    [0, palette.lair[0] ?? '#000000'],
    [0.6, palette.haze],
    [1, palette.lair[1] ?? '#000000'],
  ]);
  const sun = F.p(320, 40);
  ditherGlow(ctx, sun.x, sun.y, F.r(220), palette.halo, 0.9);
  paintCliffs(env, F);
  paintSea(ctx, width, height, F, { horizon: HORIZON, stops: [palette.haze, palette.lair[1] ?? '#000000', palette.lair[0] ?? '#000000', palette.lair[0] ?? '#000000'], glitter: palette.halo[2] ?? '#ffffff', lightX: 320 }, rng);
  paintWhirl(env, F);
  calmZone(ctx, width, height, palette.lair[0] ?? '#000000');
}

/** Warm amber against deep teal: the amber sun backlights the matriarch, and the eel-hounds glow amber in the glow layer. */
function tune(palette: BossPalette): BossPalette {
  return {
    ...palette,
    lair: ['#0b2a34', '#071a22', '#02080c'],
    haze: '#14404a',
    halo: ['#4a2a10', '#c0702a', '#ffc27a'],
    glow: ['#7a3a00', '#ffb030', '#fff0b0'],
  };
}

/** Scylla painter: back, body and glow layers for the Strait of Teeth arena. */
export const scylla: BossPainter = { back, body: paintBody, glow: paintGlow, tune };
