// Tiamat arena: a dark sun over a red primordial sky and a churning brine sea; two dragon necks rise from the sides and their profile heads face each other across the sun, a salt-white head and a crimson head.
import { mixHex } from '../../utils/color';
import { ditherGlow, ditherGradient, hazeBox } from '../hub/kit';
import { ribbonMask, ribbonSamples, scales, taper, volumePart, type Hide, type Sample } from './anatomy';
import { calmZone, silhouette } from './backdrop';
import { headEye, headEyeGlow, paintHead, type HeadInk, type HeadSpec } from './head';
import { rampOf } from './palette';
import { foamLine, paintSea } from './sea';
import { domePoints, dottedPath, frameOf, lineGlow, polyGlow, type Frame } from './shapes';
import type { ArenaEnv, BossPainter, BossPalette } from './types';

type Spine = ReadonlyArray<readonly [number, number]>;
const DESIGN_W = 640;
const HORIZON = 150;
const SUN = { x: 320, y: 62, r: 40 };
const SALT_HUE = '#b9b0a2';
const CRIMSON_HUE = '#7a1e2a';
const SALT_NECK: Spine = [[56, 300], [96, 256], [48, 206], [96, 158], [118, 104]];
const CRIMSON_NECK: Spine = SALT_NECK.map(([x, y]) => [DESIGN_W - x, y] as const);
const SALT_HEAD: HeadSpec = {
  x: 118,
  y: 90,
  length: 150,
  height: 56,
  facing: 1,
  tilt: 0.05,
  open: 0.5,
  horns: [
    { at: 0.25, length: 0.24, lift: 0.8, root: 0.16 },
    { at: 0.45, length: 0.2, lift: 1.0, root: 0.14 },
    { at: 0.62, length: 0.18, lift: 0.7, root: 0.12 },
  ],
  scale: 0,
};
const CRIMSON_HEAD: HeadSpec = {
  x: 522,
  y: 90,
  length: 150,
  height: 56,
  facing: -1,
  tilt: 0.05,
  open: 0.5,
  horns: [
    { at: 0.3, length: 0.75, lift: 0.2, root: 0.3 },
    { at: 0.12, length: 0.6, lift: 0.15, root: 0.26 },
  ],
  scale: 0,
};
const SPIRES = [
  { x: 40, base: 156, h: 120, w: 42 },
  { x: 104, base: 164, h: 84, w: 32 },
  { x: 548, base: 156, h: 124, w: 44 },
  { x: 606, base: 164, h: 90, w: 32 },
] as const;
const COILS: readonly Spine[] = [
  [[-10, 360], [30, 330], [18, 290], [60, 262]],
  [[650, 360], [610, 330], [622, 290], [580, 262]],
];
const CREST_STEP = 16;
const CREST_AMP = 6;
const WAVE_ROWS = [162, 186, 214, 246, 280, 316] as const;
const FOAM_COLOUR = '#f0d8c8';
const LIGHT = { x: 0.2, y: -0.8, z: 0.35 } as const;
const SUBMERGE = 0.35;
const PLATE_EVERY = 7;

function hide(ramp: readonly string[], palette: BossPalette, seed: number): Hide {
  return { ramp, rim: palette.rim, outline: ramp[0] ?? '#000000', seed, light: LIGHT };
}

function saltInk(palette: BossPalette): HeadInk {
  const ramp = rampOf(SALT_HUE, palette.rim);
  return { hide: hide(ramp, palette, 40), horn: hide(ramp, palette, 41), mouth: '#1a0a0a', tooth: '#fff8e8', scaleDark: ramp[0] ?? '#000000', scaleLight: ramp[4] ?? '#ffffff' };
}

function crimsonInk(palette: BossPalette): HeadInk {
  const ramp = rampOf(CRIMSON_HUE, '#ff6a5a');
  const horn = rampOf('#3a0a10', '#c04030');
  return { hide: hide(ramp, palette, 42), horn: hide(horn, palette, 43), mouth: '#14040a', tooth: '#f0d0b0', scaleDark: ramp[0] ?? '#000000', scaleLight: ramp[4] ?? '#ffffff' };
}

/** The dark sun: a black disc inside a dithered crimson corona. */
function paintSun(env: ArenaEnv, F: Frame): void {
  const { width, height, back: ctx, palette } = env;
  const c = F.p(SUN.x, SUN.y);
  ditherGlow(ctx, c.x, c.y, F.r(SUN.r * 3), palette.halo, 0.9);
  silhouette(ctx, width, height, F.path(domePoints(SUN.x, SUN.y, SUN.r, SUN.r, 32)), '#0a0206');
}

/** Salt spires on the horizon: faceted crystals, lit on the left face and shadowed on the right. */
function paintSpires(env: ArenaEnv, F: Frame): void {
  const { width, height, back: ctx, palette } = env;
  const lit = mixHex(palette.glow[2] ?? '#ffffff', '#ffffff', 0.1);
  const shade = mixHex(palette.glow[0] ?? '#000000', palette.haze, 0.4);
  for (const s of SPIRES) {
    silhouette(ctx, width, height, F.path([[s.x - s.w / 2, s.base], [s.x, s.base - s.h], [s.x, s.base]]), lit);
    silhouette(ctx, width, height, F.path([[s.x, s.base - s.h], [s.x + s.w / 2, s.base], [s.x, s.base]]), shade);
    polyGlow(env.glow, F.path([[s.x, s.base - s.h], [s.x, s.base]]), palette.glow[2] ?? '#ffffff', 1);
  }
}

/** Scalloped wave crests with foam, stacked down the brine. */
function paintCrests(env: ArenaEnv, F: Frame): void {
  const { width, back: ctx } = env;
  for (const row of WAVE_ROWS) {
    foamLine(ctx, 0, width, F.p(0, row).y, FOAM_COLOUR);
    const crest = Array.from({ length: Math.ceil(DESIGN_W / CREST_STEP) }, (_, i) => [i * CREST_STEP, row + CREST_AMP * Math.abs(Math.sin(i * 0.8))] as const);
    dottedPath(ctx, F.path(crest), env.palette.halo[1] ?? '#000000', 2);
  }
}

function paintBackdrop(env: ArenaEnv): void {
  const { width, height, back: ctx, palette, rng } = env;
  const F = frameOf(width, height);
  const top = F.p(0, HORIZON).y;
  ditherGradient(ctx, 0, 0, width, top + 1, [
    [0, palette.lair[0] ?? '#000000'],
    [0.7, palette.lair[1] ?? '#000000'],
    [1, palette.haze],
  ]);
  paintSun(env, F);
  paintSpires(env, F);
  paintSea(ctx, width, height, F, { horizon: HORIZON, stops: [palette.halo[1] ?? '#000000', palette.haze, palette.lair[1] ?? '#000000', palette.lair[0] ?? '#000000'], glitter: palette.glow[2] ?? '#ffffff', lightX: 320 }, rng);
  paintCrests(env, F);
  calmZone(ctx, width, height, palette.lair[0] ?? '#000000');
}

/** Belly plates: a light band across a ribbon every few samples, so the necks read as banded scales. */
function plates(ctx: ArenaEnv['body'], samples: readonly Sample[], colour: string): void {
  for (let i = 0; i < samples.length; i += PLATE_EVERY) {
    const s = samples[i];
    if (!s) continue;
    lineGlow(ctx, { x: s.x + (s.nx * s.w) / 2, y: s.y + (s.ny * s.w) / 2 }, { x: s.x - (s.nx * s.w) / 2, y: s.y - (s.ny * s.w) / 2 }, colour, 1);
  }
}

/** A dragon neck: a tapered ribbon with scales and belly plates, rising from the sea to the head. */
function paintNeck(env: ArenaEnv, F: Frame, spine: Spine, ramp: readonly string[], seed: number): void {
  const { width, height, body: ctx, palette } = env;
  const samples = ribbonSamples(F.path(spine), taper(F.r(34), F.r(28), 0.3));
  const mask = ribbonMask(samples, width, height);
  volumePart(ctx, mask, { ...hide(ramp, palette, seed), roundness: F.r(18) });
  scales(ctx, mask, 5, ramp[0] ?? '#000000', ramp[4] ?? '#ffffff');
  plates(ctx, samples, ramp[1] ?? '#000000');
}

function paintBody(env: ArenaEnv): void {
  const { width, height, body: ctx } = env;
  const F = frameOf(width, height);
  const crimson = rampOf(CRIMSON_HUE, '#ff6a5a');
  const salt = rampOf(SALT_HUE, env.palette.rim);
  for (const coil of COILS) paintNeck(env, F, coil, crimson, 30);
  paintNeck(env, F, SALT_NECK, salt, 31);
  paintNeck(env, F, CRIMSON_NECK, crimson, 32);
  paintHead(ctx, F, width, height, SALT_HEAD, saltInk(env.palette));
  paintHead(ctx, F, width, height, CRIMSON_HEAD, crimsonInk(env.palette));
  const top = F.p(0, HORIZON).y;
  hazeBox(ctx, 0, Math.floor(top), width, height - Math.floor(top), env.palette.haze, () => SUBMERGE);
}

function paintGlow(env: ArenaEnv): void {
  const { glow: ctx, palette } = env;
  const F = frameOf(env.width, env.height);
  headEyeGlow(ctx, F, headEye(SALT_HEAD), palette.glow);
  headEyeGlow(ctx, F, headEye(CRIMSON_HEAD), palette.glow);
}

/** A red primordial sky with a dark sun; the bone-white and crimson heads face each other across it. */
function tune(palette: BossPalette): BossPalette {
  return {
    ...palette,
    lair: ['#3a0a14', '#220610', '#0a0206'],
    haze: '#5a2030',
    halo: ['#5a1020', '#b03040', '#ffd0a0'],
    glow: ['#a0602a', '#ffe0a8', '#fff8e0'],
    body: rampOf('#5a1a2a', '#ff6a5a'),
  };
}

/** Tiamat painter: back, body and glow layers for the Primordial Brine arena. */
export const tiamat: BossPainter = { back: paintBackdrop, body: paintBody, glow: paintGlow, tune };
