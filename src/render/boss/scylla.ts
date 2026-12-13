// Scylla arena: sea-cliffs frame the Strait of Teeth, a gaunt sea-hag with kelp hair rises over six eel-hound necks, and a whirlpool turns below.
import { mixHex } from '../../utils/color';
import { backlight, calmZone, depthHaze, lairGradient, silhouette } from './backdrop';
import { polyMaskBox, ribbonMask, ribbonSamples, scales, taper, volumePart, type Hide } from './anatomy';
import { rampOf } from './palette';
import { domePoints, dottedPath, eyeGlowAt, frameOf, type Frame } from './shapes';
import type { ArenaEnv, BossPainter, BossPalette } from './types';

const DESIGN_W = 640;
const CLIFF_LEFT = [[0, 0], [176, 0], [190, 70], [160, 140], [196, 220], [170, 290], [120, 360], [0, 360]] as const;
const LEDGE_NESTS = [[60, 120], [120, 210], [40, 300], [150, 280]] as const;
const WHIRL = { x: 320, y: 300, rings: 9, rx: 26, ry: 8, step: 12 };
const TORSO = { x: 320, y: 108, rx: 52, ry: 62 };
const HEAD = { x: 320, y: 36, rx: 26, ry: 30 };
const TORSO_SPINE = [[320, 170], [318, 120], [320, 70]] as const;
const ARMS = [
  [[300, 86], [240, 120], [196, 176], [170, 240]],
  [[340, 86], [400, 120], [444, 176], [470, 240]],
] as const;
const HAIR = [
  [[300, 30], [268, 40], [230, 80], [214, 140]],
  [[306, 26], [290, 40], [262, 96], [252, 170]],
  [[314, 24], [316, 60], [300, 120], [298, 190]],
  [[326, 24], [340, 60], [358, 120], [366, 190]],
  [[334, 26], [356, 44], [390, 90], [412, 160]],
  [[340, 30], [374, 40], [410, 80], [436, 140]],
] as const;
const SKULLS = [[300, 136], [320, 142], [340, 136], [310, 152], [330, 152]] as const;
const NECKS = [
  [[300, 170], [250, 150], [200, 116], [154, 90]],
  [[296, 180], [232, 196], [170, 214], [96, 186]],
  [[304, 186], [250, 244], [196, 300], [150, 344]],
] as const;
const NECK = { root: 30, tip: 10 } as const;
const JAW_LENGTH = 22;
const JAW_SPREAD = 9;
const CLIFF_LIGHT = { x: 0.3, y: -0.9, z: 0.4 } as const;
const EYES = [{ x: 310, y: 34 }, { x: 330, y: 34 }] as const;
const EYE = { rx: 4, ry: 3, pupil: 1 };

function mirrored(points: ReadonlyArray<readonly [number, number]>): Array<readonly [number, number]> {
  return points.map(([x, y]) => [DESIGN_W - x, y] as const);
}

function hide(palette: BossPalette, seed: number): Hide {
  return { ramp: palette.body, rim: palette.rim, outline: palette.outline, seed };
}

/** An eel-hound head continuing a neck's last direction: a tapered snout spine from the tip (design coordinates). */
function headSpine(path: ReadonlyArray<readonly [number, number]>): Array<readonly [number, number]> {
  const last = path[path.length - 1] ?? [0, 0];
  const prev = path[path.length - 2] ?? last;
  const len = Math.hypot(last[0] - prev[0], last[1] - prev[1]) || 1;
  const ux = (last[0] - prev[0]) / len;
  const uy = (last[1] - prev[1]) / len;
  return [[last[0] - ux * 6, last[1] - uy * 6], [last[0] + ux * JAW_LENGTH, last[1] + uy * JAW_LENGTH]];
}

/** A fang: a small white triangle on the snout's side, spaced along it. */
function teeth(path: ReadonlyArray<readonly [number, number]>, i: number): Array<readonly [number, number]> {
  const last = path[path.length - 1] ?? [0, 0];
  const prev = path[path.length - 2] ?? last;
  const len = Math.hypot(last[0] - prev[0], last[1] - prev[1]) || 1;
  const ux = (last[0] - prev[0]) / len;
  const uy = (last[1] - prev[1]) / len;
  const along = last[0] + ux * (4 + i * 6);
  const across = last[1] + uy * (4 + i * 6);
  return [[along, across + 4], [along + 3, across + 4], [along + 1.5, across - 1]];
}

function paintCliffs(env: ArenaEnv, F: Frame): void {
  const { width, height, back: ctx, palette } = env;
  const rock = mixHex(palette.lair[1] ?? '#000000', palette.haze, 0.35);
  for (const side of [CLIFF_LEFT, mirrored(CLIFF_LEFT)]) {
    const mask = polyMaskBox(F.path(side), width, height);
    volumePart(ctx, mask, { ramp: rampOf(rock, palette.rim), rim: palette.rim, outline: palette.lair[2] ?? '#000000', seed: 40, roundness: F.r(30), light: CLIFF_LIGHT });
    for (let y = 40; y < 360; y += 34) silhouette(ctx, width, height, F.path([[0, y], [200, y + 6], [200, y + 8], [0, y + 2]]), palette.lair[2] ?? '#000000');
  }
  for (const nest of LEDGE_NESTS) silhouette(ctx, width, height, F.path(domePoints(nest[0], nest[1], 9, 4, 14)), palette.lair[2] ?? '#000000');
}

function whirlpool(env: ArenaEnv, F: Frame): void {
  for (let ring = 1; ring <= WHIRL.rings; ring++) {
    const rx = WHIRL.rx + ring * WHIRL.step;
    const ry = WHIRL.ry + ring * WHIRL.step * 0.3;
    const points = Array.from({ length: 80 }, (_, i) => {
      const a = (i / 80) * Math.PI * 2;
      return [WHIRL.x + Math.cos(a) * rx, WHIRL.y + Math.sin(a) * ry] as const;
    });
    dottedPath(env.back, F.path(points), env.palette.halo[0] ?? '#000000', 1);
  }
}

function paintBackdrop(env: ArenaEnv): void {
  const { width, height, back: ctx, palette } = env;
  const F = frameOf(width, height);
  const top = F.p(320, 40);
  lairGradient(ctx, width, height, palette.lair);
  backlight(ctx, top.x, top.y, F.r(220), palette.halo, 1);
  whirlpool(env, F);
  paintCliffs(env, F);
  depthHaze(ctx, width, height, palette.haze, height * 0.5, 0.3);
  calmZone(ctx, width, height, palette.lair[2] ?? '#000000');
}

function paintBody(env: ArenaEnv): void {
  const { width, height, body: ctx, palette } = env;
  const F = frameOf(width, height);
  const kelp = rampOf('#2f7a3a', palette.rim);
  const skin = rampOf(mixHex(palette.body[3] ?? '#000000', '#9fd8c0', 0.2), palette.rim);
  for (const strand of HAIR) {
    const mask = ribbonMask(ribbonSamples(F.path(strand), taper(F.r(12), F.r(2), 0.2)), width, height);
    volumePart(ctx, mask, { ramp: kelp, rim: palette.rim, outline: kelp[0] ?? '#000000', seed: 50 });
  }
  volumePart(ctx, polyMaskBox(F.path(domePoints(HEAD.x, HEAD.y, HEAD.rx, HEAD.ry, 24)), width, height), hide(palette, 2));
  const torso = ribbonMask(ribbonSamples(F.path(TORSO_SPINE), taper(F.r(TORSO.rx), F.r(TORSO.rx * 0.6), 0.3)), width, height);
  volumePart(ctx, torso, { ramp: skin, rim: palette.rim, outline: skin[0] ?? '#000000', seed: 3 });
  scales(ctx, torso, 6, skin[0] ?? '#000000', skin[5] ?? '#ffffff');
  for (const arm of ARMS) volumePart(ctx, ribbonMask(ribbonSamples(F.path(arm), taper(F.r(24), F.r(8), 0.2)), width, height), { ramp: skin, rim: palette.rim, outline: skin[0] ?? '#000000', seed: 4 });
  for (const s of SKULLS) silhouette(ctx, width, height, F.path(domePoints(s[0], s[1], 5, 6, 10)), skin[5] ?? '#ffffff');
  for (const neck of [...NECKS, ...NECKS.map(mirrored)]) {
    const mask = ribbonMask(ribbonSamples(F.path(neck), taper(F.r(NECK.root), F.r(NECK.tip), 0.2)), width, height);
    volumePart(ctx, mask, hide(palette, 9));
    const head = ribbonMask(ribbonSamples(F.path(headSpine(neck)), taper(F.r(JAW_SPREAD * 2.4), F.r(4), 0.1)), width, height);
    volumePart(ctx, head, hide(palette, 10));
    for (let i = 0; i < 3; i++) silhouette(ctx, width, height, F.path(teeth(neck, i)), skin[5] ?? '#ffffff');
  }
}

function paintGlow(env: ArenaEnv): void {
  const { width, height, glow: ctx, palette } = env;
  const F = frameOf(width, height);
  for (const eye of EYES) {
    const c = F.p(eye.x, eye.y);
    eyeGlowAt(ctx, c.x, c.y, F.r(EYE.rx), F.r(EYE.ry), palette.glow, { rx: F.r(EYE.pupil), ry: F.r(EYE.ry) });
  }
}

/** Dark teal water: the hag and her necks stand out by their warm rims and green eyes. */
function tune(palette: BossPalette): BossPalette {
  return { ...palette, lair: ['#0b2a34', '#071a22', '#02080c'], haze: '#14404a' };
}

/** Scylla painter: back, body and glow layers for the Strait of Teeth arena. */
export const scylla: BossPainter = { back: paintBackdrop, body: paintBody, glow: paintGlow, tune };
