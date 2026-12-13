// Kraken arena: the Ink Sea at night; a towering mantle rises behind the board, S-curved arms burst from the water on both sides, one crushing a galleon.
import { mixHex } from '../../utils/color';
import { ditherGlow, ditherGradient, Mask } from '../hub/kit';
import { blobsIn, fogMask, polyMaskBox, ribbonMask, ribbonSamples, suckerRow, taper, volumePart, type Hide } from './anatomy';
import { billow, calmZone, silhouette, specks } from './backdrop';
import { rampOf } from './palette';
import { frameOf, smoothPath, type Frame } from './shapes';
import type { ArenaEnv, BossPainter, BossPalette } from './types';

type Spine = ReadonlyArray<readonly [number, number]>;
interface Arm {
  readonly spine: Spine;
  readonly root: number;
  readonly far: boolean;
  /** Which side of the spine shows the suckers (the inner curve). */
  readonly side: 1 | -1;
}

const HORIZON = 150;
const ARMS: readonly Arm[] = [
  { spine: [[232, 166], [204, 104], [212, 52], [240, 30], [252, 46], [242, 58]], root: 30, far: true, side: 1 },
  { spine: [[410, 166], [440, 104], [432, 52], [404, 30], [392, 46], [402, 58]], root: 30, far: true, side: -1 },
  { spine: [[176, 170], [150, 140], [146, 112], [162, 100], [170, 112]], root: 20, far: true, side: 1 },
  { spine: [[70, 372], [36, 290], [70, 200], [44, 120], [72, 58], [106, 66], [100, 88], [86, 84]], root: 46, far: false, side: -1 },
  { spine: [[572, 372], [606, 290], [572, 200], [598, 128], [588, 96]], root: 46, far: false, side: 1 },
  { spine: [[158, 384], [122, 334], [82, 322], [58, 338], [66, 356]], root: 34, far: false, side: 1 },
  { spine: [[484, 384], [520, 334], [560, 322], [584, 338], [576, 356]], root: 34, far: false, side: -1 },
];
/** The arm that wraps the galleon at the upper right, painted after the ship. */
const GRIP: Arm = { spine: [[548, 180], [566, 120], [604, 86], [606, 50], [574, 34], [548, 48], [556, 66]], root: 34, far: false, side: -1 };
/** Bullet-shaped mantle outline: wide shoulders at the waterline, tapering to a rounded crown off the top edge. */
const MANTLE: Spine = [[236, 158], [242, 110], [256, 50], [274, 0], [292, -40], [330, -40], [352, 0], [372, 50], [390, 110], [402, 158]];
const FINS: readonly Spine[] = [
  [[300, 18], [262, 4], [236, -8]],
  [[312, 18], [350, 2], [378, -6]],
];
const EYES = [
  { x: 262, y: 138 },
  { x: 382, y: 138 },
] as const;
const EYE = { rx: 20, ry: 13 } as const;
const SHIP_HULL: Spine = [[520, 74], [600, 50], [622, 62], [612, 84], [548, 104], [526, 96]];
const SHIP_MAST: Spine = [[566, 66], [552, 10], [557, 9], [571, 64]];
const SHIP_SAIL: Spine = [[553, 16], [590, 12], [584, 26], [596, 40], [560, 44]];
const WRECKS: readonly Spine[] = [
  [[40, 150], [44, 112], [47, 112], [50, 140], [70, 140], [74, 150]],
  [[480, 150], [486, 124], [488, 124], [490, 142], [500, 136], [508, 150]],
  [[600, 150], [603, 130], [605, 130], [608, 150]],
];
const LIGHT = { x: 0.15, y: -0.85, z: 0.3 } as const;
const SEA = ['#03060c', '#08121d', '#0e2030', '#1b3a4c'] as const;
const WOOD = ['#120a0a', '#2a1812', '#4a2c1c', '#6e4428', '#946038'] as const;
const SAILCLOTH = ['#1c1a22', '#3c3640', '#625a60', '#8c8078'] as const;
const FOAM = '#9fc4c8';

function hide(palette: BossPalette, seed: number, ramp: readonly string[] = palette.body): Hide {
  return { ramp, rim: palette.rim, outline: palette.outline, seed, light: LIGHT };
}

function paintArm(env: ArenaEnv, F: Frame, arm: Arm, seed: number): void {
  const { width, height, body: ctx, palette, rng } = env;
  const samples = ribbonSamples(F.path(arm.spine), taper(F.r(arm.root), F.r(4), 0.5));
  const mask = ribbonMask(samples, width, height);
  volumePart(ctx, mask, { ...hide(palette, seed), roundness: F.r(arm.root * 0.45) });
  suckerRow(ctx, samples, arm.side, 3, Math.max(1, Math.round(F.r(arm.root / 14))), palette.body[1] ?? '#000000', palette.body[5] ?? '#ffffff');
  blobsIn(ctx, mask, rng, Math.round(mask.width * mask.height * 0.01), [palette.body[1] ?? '#000000', palette.body[2] ?? '#000000']);
  if (arm.far) fogMask(ctx, mask, palette.haze, 0.4);
  const base = samples[0];
  if (base && base.y < height) foam(ctx, base.x, Math.min(base.y, F.p(0, HORIZON + 14).y), base.w * 0.8);
}

/** A ring of dithered foam where a limb breaks the water. */
function foam(ctx: CanvasRenderingContext2D, cx: number, cy: number, rx: number): void {
  ctx.fillStyle = FOAM;
  for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
    const t = Math.abs(x - cx) / rx;
    if (((x * 7) % 5) / 5 < t * 0.7) continue;
    ctx.fillRect(x, Math.round(cy + Math.sin(x * 0.9) * 1.5), 1, 1);
  }
}

function paintMantle(env: ArenaEnv, F: Frame): void {
  const { width, height, body: ctx, palette, rng } = env;
  for (const fin of FINS) {
    const s = ribbonSamples(F.path(fin), taper(F.r(34), F.r(2), 0.1));
    const m = ribbonMask(s, width, height);
    volumePart(ctx, m, hide(palette, 2));
    fogMask(ctx, m, palette.haze, 0.25);
  }
  const mantle = polyMaskBox(smoothPath(F.path(MANTLE)), width, height);
  volumePart(ctx, mantle, { ...hide(palette, 1), roundness: F.r(46) });
  blobsIn(ctx, mantle, rng, Math.round(mantle.width * mantle.height * 0.02), [palette.body[1] ?? '#000000', palette.body[2] ?? '#000000', palette.body[4] ?? '#000000']);
  ridges(ctx, mantle, palette.body[1] ?? '#000000');
  for (const eye of EYES) paintEyeSocket(env, F, eye.x, eye.y);
  waterline(ctx, F, width);
}

function paintEyeSocket(env: ArenaEnv, F: Frame, x: number, y: number): void {
  const { width, height, body: ctx, palette } = env;
  const c = F.p(x, y);
  const bulge = Mask.draw(0, 0, width, height, (g) => {
    g.beginPath();
    g.ellipse(c.x, c.y, F.r(EYE.rx + 7), F.r(EYE.ry + 6), 0, 0, Math.PI * 2);
    g.fill();
  });
  volumePart(ctx, bulge, { ...hide(palette, 5), light: { x: 0.1, y: -0.6, z: 0.8 }, roundness: F.r(9) });
  ctx.fillStyle = palette.outline;
  ctx.beginPath();
  ctx.ellipse(c.x, c.y, F.r(EYE.rx), F.r(EYE.ry), 0, 0, Math.PI * 2);
  ctx.fill();
  const lid = ribbonSamples(F.path([[x - EYE.rx - 4, y - 4], [x, y - EYE.ry - 5], [x + EYE.rx + 4, y - 4]]), taper(F.r(7), F.r(3), 0.2));
  volumePart(ctx, ribbonMask(lid, width, height), hide(palette, 6));
}

function paintGalleon(env: ArenaEnv, F: Frame): void {
  const { width, height, body: ctx, palette } = env;
  const style = (ramp: readonly string[], seed: number): Hide => ({ ...hide(palette, seed, ramp), rim: mixHex(palette.rim, WOOD[4], 0.5) });
  volumePart(ctx, polyMaskBox(F.path(SHIP_MAST), width, height), style(WOOD, 8));
  volumePart(ctx, polyMaskBox(F.path(SHIP_SAIL), width, height), { ...style(SAILCLOTH, 9), roundness: F.r(6) });
  const hull = polyMaskBox(F.path(SHIP_HULL), width, height);
  volumePart(ctx, hull, { ...style(WOOD, 10), roundness: F.r(8) });
  ctx.fillStyle = WOOD[0];
  hull.each((x, y) => {
    if ((y + Math.floor(x / 3)) % 5 === 0) ctx.fillRect(x, y, 1, 1);
  });
}

function paintBody(env: ArenaEnv): void {
  const F = frameOf(env.width, env.height);
  ARMS.filter((a) => a.far).forEach((arm, i) => paintArm(env, F, arm, 20 + i));
  paintMantle(env, F);
  paintGalleon(env, F);
  paintArm(env, F, GRIP, 40);
  ARMS.filter((a) => !a.far).forEach((arm, i) => paintArm(env, F, arm, 30 + i));
}

function paintGlow(env: ArenaEnv): void {
  const { glow: ctx, palette } = env;
  const F = frameOf(env.width, env.height);
  for (const eye of EYES) {
    const c = F.p(eye.x, eye.y);
    const rx = F.r(EYE.rx - 2);
    const ry = F.r(EYE.ry - 2);
    for (let y = Math.floor(c.y - ry); y <= c.y + ry; y++) {
      for (let x = Math.floor(c.x - rx); x <= c.x + rx; x++) {
        const d = ((x - c.x) / rx) ** 2 + ((y - c.y) / ry) ** 2;
        const pupil = Math.abs(y - c.y) <= F.r(2) && Math.abs(x - c.x) < rx * 0.7;
        const lidded = y < c.y - ry * 0.25;
        if (d > 1 || pupil || lidded) continue;
        ctx.fillStyle = d < 0.2 ? palette.glow[2] : d < 0.65 ? palette.glow[1] : palette.glow[0];
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }
}

function paintSea(env: ArenaEnv, F: Frame): void {
  const { width, height, back: ctx, palette, rng } = env;
  const top = F.p(0, HORIZON).y;
  ditherGradient(ctx, 0, top, width, height - top, [
    [0, SEA[2]],
    [0.25, SEA[1]],
    [1, SEA[0]],
  ]);
  const glowX = F.p(310, 0).x;
  for (let y = Math.ceil(top) + 2; y < height; y += 3) {
    const reach = F.r(14) + F.r(70) * ((y - top) / (height - top));
    for (let x = 0; x < width; x++) {
      const near = Math.abs(x - glowX) < reach && rng() < 0.35 * (1 - Math.abs(x - glowX) / reach);
      if (near || rng() < 0.02) {
        ctx.fillStyle = near ? palette.halo[1] : SEA[3];
        ctx.fillRect(x, y, 1 + Math.floor(rng() * 3), 1);
      }
    }
  }
}

function back(env: ArenaEnv): void {
  const { width, height, back: ctx, palette, rng } = env;
  const F = frameOf(width, height);
  ditherGradient(ctx, 0, 0, width, F.p(0, HORIZON).y + 1, [
    [0, palette.lair[0]],
    [0.6, palette.lair[1]],
    [1, mixHex(palette.halo[1], palette.lair[1], 0.5)],
  ]);
  const sun = F.p(310, 30);
  ditherGlow(ctx, sun.x, sun.y, F.r(230), palette.halo, 0.9);
  ditherGlow(ctx, sun.x, sun.y, F.r(80), palette.halo, 1);
  specks(ctx, width, F.p(0, 90).y, rng, 60, [palette.glow[2]]);
  const ink = mixHex(palette.lair[0], '#000000', 0.4);
  billow(ctx, width, height, F.p(80, 50).x, F.p(80, 50).y, F.r(120), F.r(40), 9, ink);
  billow(ctx, width, height, F.p(580, 60).x, F.p(580, 60).y, F.r(110), F.r(36), 10, ink);
  paintSea(env, F);
  for (const wreck of WRECKS) silhouette(ctx, width, height, F.path(wreck), SEA[0]);
  calmZone(ctx, width, height, SEA[0]);
}

/** The Ink Sea is cold and dark; a crimson hide with a hot backlight makes the kraken read from the far side of the board. */
function tune(palette: BossPalette): BossPalette {
  return {
    ...palette,
    body: rampOf('#6a1a2e', '#ff5a4a'),
    rim: '#ffb080',
    outline: '#12060f',
    halo: ['#3a0e22', '#7a1e30', '#e0503c'],
    glow: ['#a06a10', '#ffc23a', '#fff2b0'],
    lair: ['#0a0612', '#1a0a1c', '#3a1024'],
    haze: '#1a1428',
  };
}

/** Kraken painter: back, body and glow layers for the Ink Sea arena. */
export const kraken: BossPainter = { back, body: paintBody, glow: paintGlow, tune };

/** Faint vertical folds down the mantle (every few columns, broken), so the hide reads as flesh rather than plastic. */
function ridges(ctx: CanvasRenderingContext2D, mask: Mask, colour: string): void {
  ctx.fillStyle = colour;
  mask.each((x, y) => {
    if (x % 9 === 0 && (y * 7 + x) % 11 > 3 && mask.has(x - 2, y) && mask.has(x + 2, y)) ctx.fillRect(x, y, 1, 1);
  });
}

/** A foam-flecked waterline across the mantle's base, so the kraken sits in the sea instead of on it. */
function waterline(ctx: CanvasRenderingContext2D, F: Frame, width: number): void {
  const y0 = Math.round(F.p(0, HORIZON + 2).y);
  const band = Math.round(F.r(16));
  for (let y = y0; y < y0 + band; y++) {
    for (let x = Math.round(F.p(226, 0).x); x < Math.min(width, F.p(414, 0).x); x++) {
      ctx.fillStyle = (x + y * 3) % 7 === 0 && y < y0 + 3 ? FOAM : SEA[y - y0 < band / 2 ? 2 : 1];
      ctx.fillRect(x, y, 1, 1);
    }
  }
}
