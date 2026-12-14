// Quetzalcoatl arena: a storm sky with a sunburst behind a profile serpent head and its feather crest, a stepped temple on the horizon, one S-neck rising from the sea, and wings whose arm-bones sweep to the screen edges with feathers hanging from them.
import { mixHex } from '../../utils/color';
import { ditherGlow, ditherGradient, hazeBox } from '../hub/kit';
import { fogMask, grainLines, ribbonMask, ribbonSamples, scales, taper, volumePart, type Hide, type Sample } from './anatomy';
import { billow, calmZone, silhouette, specks } from './backdrop';
import { headEye, headEyeGlow, paintHead, type HeadInk, type HeadSpec } from './head';
import { rampOf } from './palette';
import { paintSea } from './sea';
import { dottedPath, frameOf, polyGlow, type Frame } from './shapes';
import type { ArenaEnv, BossPainter, BossPalette } from './types';

type Spine = ReadonlyArray<readonly [number, number]>;
const HORIZON = 150;
const SUN = { x: 400, y: 92 };
const TEMPLE: ReadonlyArray<Spine> = [
  [[180, 150], [460, 150], [460, 134], [180, 134]],
  [[212, 134], [428, 134], [428, 116], [212, 116]],
  [[244, 116], [396, 116], [396, 98], [244, 98]],
  [[276, 98], [364, 98], [364, 80], [276, 80]],
];
const DOORWAY: Spine = [[310, 150], [328, 150], [328, 122], [310, 122]];
const SUNRAYS = 28;
const RAY_STEPS = 24;
const RAY_NEAR = 40;
const RAY_FAR = 300;
const CREST = { count: 11, near: 14, long: 130 };
const FAN_HUES = ['#1f9a7a', '#2fd6d0', '#d9a441'] as const;
/** One clean S-neck from the sea at centre-right up into the back of the skull. */
const NECK: Spine = [[372, 250], [342, 205], [378, 165], [372, 128], [396, 104]];
const NECK_ROOT = 40;
const NECK_TIP = 50;
const SUBMERGE = 0.6;
const HEAD: HeadSpec = {
  x: 400,
  y: 92,
  length: 200,
  height: 70,
  facing: -1,
  tilt: 0.1,
  open: 0.45,
  horns: [{ at: 0.3, length: 0.3, lift: 0.3, root: 0.2 }],
  scale: 0,
};
/** Each wing: an arm-bone from the shoulder through the elbow and wrist to the edge, and three feather rows hanging from it. */
const WING_BONE: Spine = [[350, 150], [280, 116], [196, 80], [112, 52], [28, 26]];
const WING_BONE_ROOT = 12;
const WING_BONE_TIP = 4;
const FEATHER_ROWS = [
  { from: 0.15, to: 0.45, length: 44, hue: 0 },
  { from: 0.4, to: 0.75, length: 74, hue: 1 },
  { from: 0.7, to: 1, length: 104, hue: 2 },
] as const;
const FEATHER_ROOT = 17;
const FEATHER_TIP = 4;
const FEATHERS_PER_ROW = 10;
const FEATHER_DIR = { x: -0.45, y: 1 } as const;
const BOLTS: readonly Spine[] = [
  [[120, 0], [100, 50], [130, 90], [96, 140], [120, 190], [70, 260]],
  [[530, 0], [556, 56], [520, 110], [560, 160], [536, 220], [580, 280]],
];
const LIGHT = { x: 0.2, y: -0.8, z: 0.35 } as const;

function hide(palette: BossPalette, seed: number, ramp: readonly string[] = palette.body): Hide {
  return { ramp, rim: palette.rim, outline: palette.outline, seed, light: LIGHT };
}

function jade(palette: BossPalette): readonly string[] {
  return rampOf('#1f7a62', palette.rim);
}

/** The head's ink: jade scales, a gold serrated beak, and a dark mouth. */
function headInk(palette: BossPalette): HeadInk {
  const ramp = jade(palette);
  return {
    hide: hide(palette, 90, ramp),
    horn: hide(palette, 91, rampOf('#7a5a20', '#ffd27a')),
    mouth: '#06141a',
    tooth: '#f0d89a',
    scaleDark: ramp[0] ?? '#000000',
    scaleLight: ramp[5] ?? '#ffffff',
  };
}

/** Fine dotted sun rays in the back layer, so the sunburst reads as light rather than solid wedges. */
function paintSunburst(env: ArenaEnv, F: Frame): void {
  const { back: ctx, palette } = env;
  for (let i = 0; i < SUNRAYS; i++) {
    const a = (i / SUNRAYS) * Math.PI * 2;
    const ray = Array.from({ length: RAY_STEPS }, (_, k) => {
      const d = RAY_NEAR + ((RAY_FAR - RAY_NEAR) * k) / (RAY_STEPS - 1);
      return [SUN.x + Math.cos(a) * d, SUN.y + Math.sin(a) * d] as const;
    });
    dottedPath(ctx, F.path(ray), palette.halo[0] ?? '#000000', 2);
  }
}

/** The temple on the horizon: stepped tiers in near-black, with a warm doorway. */
function paintTemple(env: ArenaEnv, F: Frame): void {
  const { width, height, back: ctx, palette } = env;
  const stone = mixHex(palette.lair[0] ?? '#000000', '#000000', 0.2);
  for (const tier of TEMPLE) silhouette(ctx, width, height, F.path(tier), stone);
  silhouette(ctx, width, height, F.path(DOORWAY), mixHex(palette.glow[1] ?? '#000000', '#ffd27a', 0.4));
}

/** The feather crest: tapered plumes radiating from the back of the skull, drawn before the head so the skull overlaps their roots. */
function paintCrest(env: ArenaEnv, F: Frame): void {
  const { width, height, body: ctx, palette } = env;
  for (let i = 0; i < CREST.count; i++) {
    const a = Math.PI * (-0.95 + (0.9 * i) / (CREST.count - 1));
    const len = CREST.long - 14 * Math.abs(Math.cos(a)) + (i % 2) * 10;
    const root = [SUN.x + Math.cos(a) * CREST.near, SUN.y + Math.sin(a) * CREST.near] as const;
    const tip = [SUN.x + Math.cos(a) * len, SUN.y + Math.sin(a) * len] as const;
    const spine = F.path([root, [(root[0] + tip[0]) / 2, (root[1] + tip[1]) / 2], tip]);
    const ramp = rampOf(FAN_HUES[i % FAN_HUES.length] ?? palette.rim, palette.rim);
    const mask = ribbonMask(ribbonSamples(spine, taper(F.r(12), F.r(2), 0.3)), width, height);
    volumePart(ctx, mask, { ...hide(palette, 60 + i, ramp), roundness: F.r(4) });
    grainLines(ctx, mask, 3, ramp[5] ?? '#ffffff');
    polyGlow(ctx, spine, ramp[0] ?? '#000000', 1);
  }
}

/** The neck: a thick feather-scaled S-ribbon from the sea into the back of the skull. */
function paintNeck(env: ArenaEnv, F: Frame): void {
  const { width, height, body: ctx, palette } = env;
  const ramp = jade(palette);
  const mask = ribbonMask(ribbonSamples(F.path(NECK), taper(F.r(NECK_ROOT), F.r(NECK_TIP), 0.3)), width, height);
  volumePart(ctx, mask, { ...hide(palette, 70, ramp), roundness: F.r(20) });
  scales(ctx, mask, 5, ramp[0] ?? '#000000', ramp[5] ?? '#ffffff');
}

/** Where the feathers of one row hang from the arm-bone: a point on the bone, at the row's place along it. */
function bonePoint(samples: readonly Sample[], u: number): Sample | undefined {
  return samples[Math.min(samples.length - 1, Math.floor(u * (samples.length - 1)))];
}

/** One wing: the arm-bone, then three rows of overlapping feathers hanging down and outward from it, long at the wrist and short at the shoulder. */
function paintWing(env: ArenaEnv, F: Frame, side: 1 | -1): void {
  const { width, height, body: ctx, palette } = env;
  const spine = side === 1 ? WING_BONE.map(([x, y]) => [640 - x, y] as const) : WING_BONE;
  const bone = ribbonSamples(F.path(spine), taper(F.r(WING_BONE_ROOT), F.r(WING_BONE_TIP), 0.2));
  volumePart(ctx, ribbonMask(bone, width, height), hide(palette, 100 + side, rampOf('#c8c0a0', palette.rim)));
  FEATHER_ROWS.forEach((row, r) => {
    const ramp = rampOf(FAN_HUES[row.hue] ?? palette.rim, palette.rim);
    for (let f = 0; f < FEATHERS_PER_ROW; f++) {
      const u = row.from + ((row.to - row.from) * f) / (FEATHERS_PER_ROW - 1);
      const p = bonePoint(bone, u);
      if (!p) continue;
      const dirX = side * FEATHER_DIR.x;
      const len = F.r(row.length) * (0.85 + 0.15 * Math.sin(f * 1.7));
      const tipX = p.x + dirX * len * 0.4;
      const tipY = p.y + FEATHER_DIR.y * len;
      const feather = [{ x: p.x, y: p.y }, { x: (p.x + tipX) / 2 + dirX * 6, y: (p.y + tipY) / 2 }, { x: tipX, y: tipY }];
      const mask = ribbonMask(ribbonSamples(feather, taper(F.r(FEATHER_ROOT), F.r(FEATHER_TIP), 0.2)), width, height);
      volumePart(ctx, mask, hide(palette, 110 + side * 30 + r * 8 + f, ramp));
      grainLines(ctx, mask, 3, ramp[5] ?? '#ffffff');
      if (r === 0) fogMask(ctx, mask, palette.haze, 0.3);
    }
  });
}

function paintBody(env: ArenaEnv): void {
  const F = frameOf(env.width, env.height);
  paintCrest(env, F);
  paintWing(env, F, -1);
  paintWing(env, F, 1);
  paintNeck(env, F);
  paintHead(env.body, F, env.width, env.height, HEAD, headInk(env.palette));
  const top = F.p(0, HORIZON).y;
  hazeBox(env.body, 0, Math.floor(top), env.width, env.height - Math.floor(top), env.palette.haze, (_x, y) => Math.min(SUBMERGE, ((y - top) / F.r(60)) * SUBMERGE));
}

function paintGlow(env: ArenaEnv): void {
  const { glow: ctx, palette } = env;
  const F = frameOf(env.width, env.height);
  headEyeGlow(ctx, F, headEye(HEAD), palette.glow);
  for (const bolt of BOLTS) polyGlow(ctx, F.path(bolt), palette.glow[2] ?? '#ffffff', 1);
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
  paintSunburst(env, F);
  billow(ctx, width, height, F.p(80, 50).x, F.p(80, 50).y, F.r(120), F.r(40), 9, palette.lair[1] ?? '#000000');
  billow(ctx, width, height, F.p(580, 60).x, F.p(580, 60).y, F.r(110), F.r(36), 10, palette.lair[1] ?? '#000000');
  specks(ctx, width, top, rng, 40, [palette.glow[2] ?? '#ffffff']);
  paintTemple(env, F);
  paintSea(ctx, width, height, F, { horizon: HORIZON, stops: [palette.haze, palette.lair[1] ?? '#000000', palette.lair[0] ?? '#000000', palette.lair[0] ?? '#000000'], glitter: palette.glow[1] ?? '#ffffff', lightX: 320 }, rng);
  hazeBox(ctx, 0, 0, width, height, palette.haze, (_x, y) => (y > top ? 0.1 : 0));
  calmZone(ctx, width, height, palette.lair[0] ?? '#000000');
}

/** The storm sky is deep violet: the turquoise plumage and gold crest stand apart from it. */
function tune(palette: BossPalette): BossPalette {
  return { ...palette, lair: ['#2a1c5c', '#150c30', '#070413'], haze: '#24406e', halo: ['#2a4a7a', '#5fd8e8', '#fff0b0'], glow: ['#3a8ab0', '#8ff0ff', '#ffffff'] };
}

/** Quetzalcoatl painter: back, body and glow layers for the Storm Domain arena. */
export const quetzalcoatl: BossPainter = { back, body: paintBody, glow: paintGlow, tune };
