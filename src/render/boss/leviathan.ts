// Leviathan arena: underwater light shafts over the Abyssal Deep; a whale-dragon in profile swims across the top third, its blunt head facing left with a baleen maw, its body trailing right to a fluke, a pectoral fin hanging down the right side.
import { hazeBox, ditherGradient } from '../hub/kit';
import { blobsIn, grainLines, polyMaskBox, ribbonMask, ribbonSamples, taper, volumePart, type Hide, type Sample } from './anatomy';
import { calmZone, specks } from './backdrop';
import { headEye, headEyeGlow, paintHead, type HeadInk, type HeadSpec } from './head';
import { rampOf } from './palette';
import { dottedPath, frameOf, spotRows, type Frame } from './shapes';
import type { ArenaEnv, BossPainter, BossPalette } from './types';

type Spine = ReadonlyArray<readonly [number, number]>;
const SHAFTS: readonly { x: number; width: number; strength: number }[] = [
  { x: 120, width: 40, strength: 0.5 },
  { x: 300, width: 60, strength: 0.6 },
  { x: 480, width: 36, strength: 0.4 },
];
const SHAFT_FADE = 260;
const HEAD: HeadSpec = {
  x: 330,
  y: 82,
  length: 230,
  height: 90,
  facing: -1,
  tilt: 0.05,
  open: 0.35,
  horns: [],
  scale: 0,
};
const BODY: Spine = [[300, 100], [390, 106], [480, 98], [570, 84], [630, 74]];
const BODY_ROOT = 120;
const BODY_TIP = 58;
const FLUKE: Spine = [[612, 72], [648, 40], [640, 72], [648, 104]];
const FIN: Spine = [[520, 110], [548, 170], [580, 230], [598, 290]];
const FIN_ROOT = 64;
const FIN_TIP = 12;
const SPIKE = { every: 9, height: 14 };
const GROOVES: readonly Spine[] = [
  [[120, 118], [180, 124], [240, 128]],
  [[140, 128], [200, 134], [260, 136]],
  [[160, 138], [220, 142], [280, 144]],
];
const FLANK_ROWS = [84, 100, 116] as const;
const BARNACLE_COUNT = 110;
const SNOW_COLOURS = ['#7fe6ff', '#3aa9c9', '#d6f6ff'] as const;
const SNOW_COUNT = 150;
const BALEEN_TOOTH = '#e8e2c8';
const LIGHT = { x: 0.2, y: -0.7, z: 0.45 } as const;

function hide(palette: BossPalette, seed: number, ramp: readonly string[] = palette.body): Hide {
  return { ramp, rim: palette.rim, outline: palette.outline, seed, light: LIGHT };
}

function headInk(palette: BossPalette): HeadInk {
  const ramp = rampOf('#1c2a4a', '#8fe8ff');
  return { hide: hide(palette, 60, ramp), horn: hide(palette, 61, ramp), mouth: '#020508', tooth: BALEEN_TOOTH, scaleDark: ramp[0] ?? '#000000', scaleLight: ramp[4] ?? '#ffffff' };
}

/** Light shafts from the surface: dithered columns of pale light that fade with depth. */
function paintShafts(env: ArenaEnv, F: Frame): void {
  const { width, height, back: ctx, palette } = env;
  const tint = palette.halo[2] ?? '#ffffff';
  hazeBox(ctx, 0, 0, width, height, tint, (x, y) => {
    const depth = Math.max(0, 1 - y / F.p(0, SHAFT_FADE).y);
    let level = 0;
    for (const s of SHAFTS) {
      const d = Math.abs(x - F.p(s.x, 0).x) / F.r(s.width);
      level = Math.max(level, s.strength * Math.max(0, 1 - d) * depth);
    }
    return level;
  });
}

/** Dorsal spikes on a ribbon's upper edge, every few samples, pointing away from the body. */
function spikes(ctx: ArenaEnv['body'], samples: readonly Sample[], colour: string): void {
  ctx.fillStyle = colour;
  for (let i = 2; i < samples.length - 2; i += SPIKE.every) {
    const s = samples[i];
    if (!s) continue;
    const sign = s.ny > 0 ? -1 : 1;
    const nx = s.nx * sign;
    const ny = s.ny * sign;
    const base = s.w / 2;
    ctx.beginPath();
    ctx.moveTo(s.x + nx * base * 0.9, s.y + ny * base * 0.9);
    ctx.lineTo(s.x + nx * (base + SPIKE.height), s.y + ny * (base + SPIKE.height));
    ctx.lineTo(s.x - ny * 4, s.y + nx * 4);
    ctx.fill();
  }
}

function paintBody(env: ArenaEnv, F: Frame): void {
  const { width, height, body: ctx, palette, rng } = env;
  const samples = ribbonSamples(F.path(BODY), taper(F.r(BODY_ROOT), F.r(BODY_TIP), 0.3));
  const mask = ribbonMask(samples, width, height);
  volumePart(ctx, mask, { ...hide(palette, 5), roundness: F.r(30) });
  spikes(ctx, samples, palette.body[4] ?? '#ffffff');
  blobsIn(ctx, mask, rng, BARNACLE_COUNT, [palette.body[4] ?? '#ffffff', palette.body[3] ?? '#ffffff']);
  for (const groove of GROOVES) dottedPath(ctx, F.path(groove), palette.body[0] ?? '#000000', 1);
  volumePart(ctx, polyMaskBox(F.path(FLUKE), width, height), hide(palette, 7));
  const fin = ribbonSamples(F.path(FIN), taper(F.r(FIN_ROOT), F.r(FIN_TIP), 0.2));
  const finMask = ribbonMask(fin, width, height);
  volumePart(ctx, finMask, { ...hide(palette, 6), roundness: F.r(20) });
  grainLines(ctx, finMask, 4, palette.body[4] ?? '#ffffff');
}

function paintGlow(env: ArenaEnv): void {
  const { width, height, glow: ctx, palette } = env;
  const F = frameOf(width, height);
  headEyeGlow(ctx, F, headEye(HEAD), palette.glow);
  const flank = ribbonMask(ribbonSamples(F.path(BODY), taper(F.r(BODY_ROOT), F.r(BODY_TIP), 0.3)), width, height);
  spotRows(ctx, flank, FLANK_ROWS.map((y) => F.p(0, y).y), 8, palette.glow[2] ?? '#ffffff');
}

function paintBackdrop(env: ArenaEnv): void {
  const { width, height, back: ctx, palette, rng } = env;
  const F = frameOf(width, height);
  ditherGradient(ctx, 0, 0, width, height, [
    [0, palette.halo[1] ?? '#000000'],
    [0.35, palette.lair[1] ?? '#000000'],
    [1, palette.lair[0] ?? '#000000'],
  ]);
  paintShafts(env, F);
  specks(ctx, width, height, rng, SNOW_COUNT, SNOW_COLOURS);
  calmZone(ctx, width, height, palette.lair[0] ?? '#000000');
}

function paintWhale(env: ArenaEnv, F: Frame): void {
  paintBody(env, F);
  paintHead(env.body, F, env.width, env.height, HEAD, headInk(env.palette));
}

/** Cold indigo hide against a near-black abyss, with pale cyan light from above: the glow rows read at once. */
function tune(palette: BossPalette): BossPalette {
  return {
    ...palette,
    body: rampOf('#1c2a4a', '#8fe8ff'),
    rim: '#d6f6ff',
    outline: '#050812',
    lair: ['#0a1828', '#060d18', '#020409'],
    haze: '#0f2a3c',
    halo: ['#0f3a52', '#3fb8d8', '#d6f6ff'],
    glow: ['#1f7a9a', '#8fe8ff', '#f0ffff'],
  };
}

/** Leviathan painter: back, body and glow layers for the Abyssal Deep arena. */
export const leviathan: BossPainter = { back: paintBackdrop, body: (env) => paintWhale(env, frameOf(env.width, env.height)), glow: paintGlow, tune };
