// Tiamat arena: two dragon heads (salt-white and crimson) on long necks, a scaled coil churning in brine, and faceted salt spires under a red sky.
import { mixHex } from '../../utils/color';
import { backlight, calmZone, depthHaze, lairGradient, silhouette } from './backdrop';
import { polyMaskBox, ribbonMask, ribbonSamples, scales, taper, volumePart, type Hide } from './anatomy';
import { rampOf } from './palette';
import { domePoints, dottedPath, eyeGlowAt, frameOf, polyGlow, type Frame } from './shapes';
import type { ArenaEnv, BossPainter, BossPalette } from './types';

const DESIGN_W = 640;
const SALT_HUE = '#e8dfcc';
const SALT_HEAD = { x: 176, y: 76, rx: 62, ry: 40 };
const SALT_NECK = [[250, 280], [196, 240], [222, 180], [186, 124], [190, 100]] as const;
const SNOUT = [[190, 80], [130, 86], [92, 100]] as const;
const HORNS = [
  [[150, 56], [132, 14], [168, 44]],
  [[176, 40], [176, -8], [200, 40]],
] as const;
const EYE_DX = 30;
const EYE_Y = 70;
const EYE = { rx: 8, ry: 5 };
const COIL = { from: 30, to: 610, y: 300, wave: 26, humps: 2.5, steps: 60 };
const SPIRES = [
  { x: 30, base: 352, h: 170, w: 44 },
  { x: 96, base: 362, h: 110, w: 34 },
  { x: 560, base: 352, h: 180, w: 46 },
  { x: 616, base: 362, h: 120, w: 34 },
] as const;

function mirrored(points: ReadonlyArray<readonly [number, number]>): Array<readonly [number, number]> {
  return points.map(([x, y]) => [DESIGN_W - x, y] as const);
}

function hide(ramp: readonly string[], palette: BossPalette, seed: number): Hide {
  return { ramp, rim: palette.rim, outline: ramp[0] ?? '#000000', seed };
}

/** One salt spire as two facets: the lit left face is pale, the shadowed right face is darker. */
function spire(s: (typeof SPIRES)[number]): { lit: Array<readonly [number, number]>; dark: Array<readonly [number, number]> } {
  return {
    lit: [[s.x - s.w / 2, s.base], [s.x, s.base - s.h], [s.x, s.base]],
    dark: [[s.x, s.base - s.h], [s.x + s.w / 2, s.base], [s.x, s.base]],
  };
}

function paintSpires(env: ArenaEnv, F: Frame): void {
  const { width, height, back: ctx, palette } = env;
  const lit = mixHex(palette.halo[2] ?? '#ffffff', '#ffffff', 0.2);
  const shade = mixHex(palette.halo[1] ?? '#000000', palette.haze, 0.4);
  for (const s of SPIRES) {
    const facets = spire(s);
    silhouette(ctx, width, height, F.path(facets.lit), lit);
    silhouette(ctx, width, height, F.path(facets.dark), shade);
    polyGlow(env.glow, F.path([facets.lit[1] ?? [0, 0], facets.lit[2] ?? [0, 0]]), palette.glow[2] ?? '#ffffff', 1);
  }
}

function paintBackdrop(env: ArenaEnv): void {
  const { width, height, back: ctx, palette } = env;
  const F = frameOf(width, height);
  const sun = F.p(320, 40);
  lairGradient(ctx, width, height, palette.lair);
  backlight(ctx, sun.x, sun.y, F.r(260), palette.halo, 1);
  paintSpires(env, F);
  for (let k = 0; k < 4; k++) {
    const crest = Array.from({ length: 40 }, (_, i) => [i * 16, 330 + 10 * Math.sin(i * 0.9 + k) + k * 8] as const);
    dottedPath(ctx, F.path(crest), palette.glow[1] ?? '#ffffff', 2);
  }
  depthHaze(ctx, width, height, palette.haze, height * 0.5, 0.35);
  calmZone(ctx, width, height, palette.lair[2] ?? '#000000');
}

function paintHeads(env: ArenaEnv, F: Frame): void {
  const { width, height, body: ctx, palette } = env;
  const salt = rampOf(SALT_HUE, palette.rim);
  const heads = [
    { ramp: salt, neck: SALT_NECK, snout: SNOUT, horns: HORNS, ex: SALT_HEAD.x },
    { ramp: palette.body, neck: mirrored(SALT_NECK), snout: mirrored(SNOUT), horns: HORNS.map(mirrored), ex: DESIGN_W - SALT_HEAD.x },
  ];
  heads.forEach((h, i) => {
    volumePart(ctx, ribbonMask(ribbonSamples(F.path(h.neck), taper(F.r(64), F.r(38), 0.4)), width, height), hide(h.ramp, palette, 10 + i));
    volumePart(ctx, polyMaskBox(F.path(domePoints(h.ex, SALT_HEAD.y, SALT_HEAD.rx, SALT_HEAD.ry, 28)), width, height), hide(h.ramp, palette, 12 + i));
    volumePart(ctx, ribbonMask(ribbonSamples(F.path(h.snout), taper(F.r(40), F.r(16), 0.2)), width, height), hide(h.ramp, palette, 14 + i));
    for (const horn of h.horns) silhouette(ctx, width, height, F.path(horn), rampOf(SALT_HUE, palette.rim)[5] ?? '#ffffff');
  });
}

function paintCoil(env: ArenaEnv, F: Frame): void {
  const { width, height, body: ctx, palette } = env;
  const spine = Array.from({ length: COIL.steps }, (_, i) => {
    const t = i / (COIL.steps - 1);
    return [COIL.from + (COIL.to - COIL.from) * t, COIL.y + COIL.wave * Math.sin(t * COIL.humps * Math.PI * 2)] as const;
  });
  const samples = ribbonSamples(F.path(spine), taper(F.r(54), F.r(34), 0.3));
  const mask = ribbonMask(samples, width, height);
  volumePart(ctx, mask, { ...hide(palette.body, palette, 30), roundness: F.r(10) });
  scales(ctx, mask, 5, palette.body[0] ?? '#000000', palette.body[5] ?? '#ffffff');
}

function paintBody(env: ArenaEnv): void {
  const F = frameOf(env.width, env.height);
  paintCoil(env, F);
  paintHeads(env, F);
}

function paintGlow(env: ArenaEnv): void {
  const { width, height, glow: ctx, palette } = env;
  const F = frameOf(width, height);
  for (const x of [SALT_HEAD.x, DESIGN_W - SALT_HEAD.x]) {
    for (const side of [-1, 1]) {
      const c = F.p(x + side * EYE_DX, EYE_Y);
      eyeGlowAt(ctx, c.x, c.y, F.r(EYE.rx), F.r(EYE.ry), palette.glow, { rx: F.r(1), ry: F.r(EYE.ry) });
    }
  }
}

/** Brine is pale and crimson-stained: the bone-white head and crimson head both read against the dark sea. */
function tune(palette: BossPalette): BossPalette {
  return { ...palette, lair: ['#2a1218', '#170a0e', '#060204'], haze: '#4a3a44' };
}

/** Tiamat painter: back, body and glow layers for the Primordial Brine arena. */
export const tiamat: BossPainter = { back: paintBackdrop, body: paintBody, glow: paintGlow, tune };
