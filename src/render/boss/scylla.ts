// Scylla arena: volumetric sea-cliffs with cracks and ledges frame the strait; a gaunt hag, rim-lit by the sun, rises from the water with bent arms gripping the cliff tops; six finned eel-hound necks rise from the sea, each ending in a profile head.
import { mixHex } from '../../utils/color';
import { ditherGlow, ditherGradient, hazeBox } from '../hub/kit';
import { blobsIn, polyMaskBox, ribbonMask, ribbonSamples, taper, volumePart, type Hide, type Sample } from './anatomy';
import { calmZone, silhouette } from './backdrop';
import { eyeGlow, type Eye } from './eyes';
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
/** The hag: a dark silhouette, lit only on the edges facing the sun behind her. */
const HAG_LIGHT = { x: 0, y: -1, z: -0.3 } as const;
const HAG_RIM = '#ffd27a';
const LIGHT = { x: 0.3, y: -0.9, z: 0.4 } as const;
const TORSO: Spine = [[320, 166], [318, 120], [320, 86]];
const SHOULDERS: Spine = [[268, 90], [320, 80], [372, 90]];
const RIBS = [112, 126, 140] as const;
const HEAD = { x: 320, y: 50, rx: 19, ry: 23 };
/** Hair from a parting at the top centre, falling over the sides of the head. */
const HAIR: readonly Spine[] = [
  [[318, 26], [296, 50], [286, 96], [290, 150]],
  [[322, 26], [344, 50], [354, 96], [350, 150]],
];
const ARMS: readonly Spine[] = [
  [[292, 92], [246, 118], [204, 100], [180, 58]],
  [[348, 92], [394, 118], [436, 100], [460, 58]],
];
const CLAWS: ReadonlyArray<ReadonlyArray<readonly [number, number]>> = [
  [[180, 58], [168, 46], [176, 44]],
  [[460, 58], [472, 46], [464, 44]],
];
const EYES: readonly Eye[] = [
  { x: 310, y: 56, rx: 5, ry: 3.5, slit: true },
  { x: 330, y: 56, rx: 5, ry: 3.5, slit: true },
];
const NECK_ROOT = 22;
const NECK_TIP = 9;
const NECKS: readonly Spine[] = [
  [[250, 168], [222, 146], [200, 112], [172, 92], [146, 82]],
  [[236, 176], [196, 170], [158, 156], [122, 140], [92, 132]],
  [[200, 190], [162, 208], [124, 222], [96, 232], [70, 238]],
];
const FIN = { every: 6, height: 9 };
const HEAD_ORIGIN = 6;
const SUBMERGE = 0.6;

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

/** The hag: a rim-lit dark silhouette with bony shoulders, a ribcage, bent arms with claws on the cliff tops, and hair over her head. */
function paintHag(env: ArenaEnv, F: Frame): void {
  const { width, height, body: ctx, palette } = env;
  const dark = ['#010304', '#020608', '#03090b', '#050d10', palette.lair[1] ?? '#000000', HAG_RIM];
  const shade = hide(dark, palette, 3, HAG_LIGHT);
  volumePart(ctx, ribbonMask(ribbonSamples(F.path(TORSO), taper(F.r(26), F.r(36), 0.2)), width, height), { ...shade, roundness: F.r(10) });
  volumePart(ctx, ribbonMask(ribbonSamples(F.path(SHOULDERS), taper(F.r(16), F.r(12), 0.2)), width, height), { ...shade, seed: 4 });
  for (const y of RIBS) dottedPath(ctx, F.path([[292, y], [320, y + 4], [348, y]]), dark[2] ?? '#000000', 1);
  volumePart(ctx, polyMaskBox(F.path(domePoints(HEAD.x, HEAD.y, HEAD.rx, HEAD.ry, 22)), width, height), { ...shade, seed: 5, roundness: F.r(8) });
  for (const arm of ARMS) volumePart(ctx, ribbonMask(ribbonSamples(F.path(arm), taper(F.r(10), F.r(4), 0.2)), width, height), { ...shade, seed: 6 });
  for (const claw of CLAWS) silhouette(ctx, width, height, F.path(claw), HAG_RIM);
  for (const strand of HAIR) volumePart(ctx, ribbonMask(ribbonSamples(F.path(strand), taper(F.r(20), F.r(6), 0.2)), width, height), { ...shade, seed: 7 });
}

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

/** The six eel-hound necks: thick S-ribbons with dorsal fins, each ending in a profile head facing outward. */
function paintNecks(env: ArenaEnv, F: Frame): void {
  const { width, height, body: ctx, palette } = env;
  const ramp = rampOf('#2a5a52', palette.rim);
  const ink = hound(palette, ramp);
  NECKS.forEach((spine, i) => {
    const spec = neckHead(spine, i);
    for (const side of [0, 1] as const) {
      const s = side === 0 ? spine : mirror(spine);
      const head = side === 0 ? spec : mirrorSpec(spec);
      const samples = ribbonSamples(F.path(s), taper(F.r(NECK_ROOT), F.r(NECK_TIP), 0.2));
      volumePart(ctx, ribbonMask(samples, width, height), hide(ramp, palette, 60 + i * 2 + side));
      fins(ctx, samples, ramp[0] ?? '#000000');
      paintHead(ctx, F, width, height, head, ink);
    }
  });
}

function hound(palette: BossPalette, ramp: readonly string[]): HeadInk {
  return { hide: hide(ramp, palette, 80), horn: hide(ramp, palette, 81), mouth: '#1a0508', tooth: '#e8f0d0', scaleDark: ramp[0] ?? '#000000', scaleLight: ramp[4] ?? '#ffffff' };
}

/** The profile head for one neck: placed at its tip, facing outward, snout tilted up for the top neck and down for the low one. */
function neckHead(spine: Spine, i: number): HeadSpec {
  const last = spine[spine.length - 1] ?? [0, 0];
  const tilts = [-0.35, 0.05, 0.3] as const;
  return { x: last[0] + HEAD_ORIGIN, y: last[1], length: 50, height: 20, facing: -1, tilt: tilts[i] ?? 0, open: 0.75, horns: [], scale: 0 };
}

function mirrorSpec(spec: HeadSpec): HeadSpec {
  return { ...spec, x: DESIGN_W - spec.x, facing: 1 };
}

function submerge(env: ArenaEnv, F: Frame): void {
  const { width, height, body: ctx, palette } = env;
  const top = F.p(0, HORIZON).y;
  hazeBox(ctx, 0, Math.floor(top), width, height - Math.floor(top), palette.lair[1] ?? '#000000', (_x, y) => Math.min(SUBMERGE, ((y - top) / F.r(60)) * SUBMERGE));
}

function paintBody(env: ArenaEnv): void {
  const F = frameOf(env.width, env.height);
  paintHag(env, F);
  paintNecks(env, F);
  submerge(env, F);
}

/** The hag's two pinpoint eyes through her hair, and the eel-hounds' eyes. */
function paintGlow(env: ArenaEnv): void {
  const { glow: ctx, palette } = env;
  const F = frameOf(env.width, env.height);
  for (const eye of EYES) eyeGlow(ctx, F, eye, palette.glow);
  NECKS.forEach((spine, i) => {
    const spec = neckHead(spine, i);
    headEyeGlow(ctx, F, headEye(spec), palette.glow);
    headEyeGlow(ctx, F, headEye(mirrorSpec(spec)), palette.glow);
  });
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
  const hag = F.p(320, 60);
  ditherGlow(ctx, hag.x, hag.y, F.r(200), palette.halo, 0.9);
  paintCliffs(env, F);
  paintSea(ctx, width, height, F, { horizon: HORIZON, stops: [palette.haze, palette.lair[1] ?? '#000000', palette.lair[0] ?? '#000000', palette.lair[0] ?? '#000000'], glitter: palette.halo[2] ?? '#ffffff', lightX: 320 }, rng);
  paintWhirl(env, F);
  calmZone(ctx, width, height, palette.lair[0] ?? '#000000');
}

/** Warm amber against deep teal: the dark hag is rim-lit by the amber sun, and the eel-hounds glow amber in the glow layer. */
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
