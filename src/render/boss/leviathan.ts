// Leviathan arena: a whale-dragon rises from the abyss, its head enters top-left with a gaping baleen mouth, a ridged back crosses the top and a huge fin sweeps right.
import { mixHex } from '../../utils/color';
import { backlight, calmZone, depthHaze, framing, lairGradient, specks } from './backdrop';
import { blobsIn, grainLines, polyMaskBox, ribbonMask, ribbonSamples, taper, volumePart, type Hide, type Sample } from './anatomy';
import { rampOf } from './palette';
import { domePoints, dottedPath, eyeGlowAt, fillMask, frameOf, spotRows, type Frame } from './shapes';
import type { ArenaEnv, BossPainter, BossPalette } from './types';

const UPPER_JAW = [[30, 44], [120, 30], [220, 28], [330, 40], [410, 62]] as const;
const CRANIUM = { x: 120, y: 30, rx: 110, ry: 66 };
const LOWER_JAW = [[60, 112], [160, 100], [260, 98], [340, 106], [392, 124]] as const;
const THROAT = [[120, 70], [330, 60], [360, 100], [140, 100]] as const;
const BODY = [[260, 160], [380, 170], [500, 200], [600, 250], [660, 300]] as const;
const BELLY = { x: 360, y: 330, rx: 300, ry: 120 };
const FIN = [[470, 230], [540, 270], [590, 320], [610, 360]] as const;
const EYE = { x: 176, y: 62, rx: 6, ry: 4 };
const BALEEN = { from: 80, to: 400, step: 5, minLen: 16, maxLen: 30 };
const PHOTOPHORE_ROWS = [248, 266, 284, 302] as const;
const SNOW_COLOURS = ['#7fe6ff', '#3aa9c9', '#d6f6ff'] as const;
const SNOW_COUNT = 150;
const SPIKE = { every: 9, height: 12 };

function hide(palette: BossPalette, seed: number): Hide {
  return { ramp: palette.body, rim: palette.rim, outline: palette.outline, seed };
}

/** Dorsal spikes on the upper edge of a ribbon: each points away from the body, every few samples. */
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
    ctx.lineTo(s.x + nx * base * 0.9 + ny * 4, s.y + ny * base * 0.9 - nx * 4);
    ctx.fill();
  }
}

function paintHead(env: ArenaEnv, F: Frame): void {
  const { width, height, body: ctx, palette } = env;
  const upper = ribbonMask(ribbonSamples(F.path(UPPER_JAW), taper(F.r(92), F.r(40), 0.2)), width, height);
  volumePart(ctx, upper, hide(palette, 2));
  const cranium = polyMaskBox(F.path(domePoints(CRANIUM.x, CRANIUM.y, CRANIUM.rx, CRANIUM.ry, 32)), width, height);
  volumePart(ctx, cranium, hide(palette, 3));
  const lower = ribbonMask(ribbonSamples(F.path(LOWER_JAW), taper(F.r(46), F.r(18), 0.2)), width, height);
  volumePart(ctx, lower, hide(palette, 4));
  fillMask(ctx, polyMaskBox(F.path(THROAT), width, height), '#020508');
  for (let x = BALEEN.from; x <= BALEEN.to; x += BALEEN.step) {
    const len = BALEEN.minLen + Math.floor((((x * 37) % 100) / 100) * (BALEEN.maxLen - BALEEN.minLen));
    fillMask(ctx, polyMaskBox(F.path([[x, 46], [x + 1, 46], [x + 1, 46 + len], [x, 46 + len]]), width, height), palette.body[4] ?? '#ffffff');
  }
  const c = F.p(EYE.x, EYE.y);
  fillMask(ctx, polyMaskBox([{ x: c.x - F.r(EYE.rx), y: c.y - F.r(EYE.ry) }, { x: c.x + F.r(EYE.rx), y: c.y + F.r(EYE.ry) }], width, height), '#020508');
}

function paintBody(env: ArenaEnv): void {
  const { width, height, body: ctx, palette, rng } = env;
  const F = frameOf(width, height);
  const back = ribbonSamples(F.path(BODY), taper(F.r(160), F.r(70), 0.3));
  const backMask = ribbonMask(back, width, height);
  volumePart(ctx, backMask, hide(palette, 5));
  spikes(ctx, back, palette.body[4] ?? '#ffffff');
  const belly = polyMaskBox(F.path(domePoints(BELLY.x, BELLY.y, BELLY.rx, BELLY.ry, 40)), width, height);
  volumePart(ctx, belly, hide(palette, 6));
  blobsIn(ctx, belly, rng, 160, [palette.body[4] ?? '#ffffff', palette.body[3] ?? '#ffffff']);
  const fin = ribbonSamples(F.path(FIN), taper(F.r(110), F.r(16), 0.2));
  const finMask = ribbonMask(fin, width, height);
  volumePart(ctx, finMask, hide(palette, 7));
  grainLines(ctx, finMask, 4, palette.body[4] ?? '#ffffff');
  paintHead(env, F);
  dottedPath(ctx, F.path([[200, 128], [300, 140], [420, 152]]), palette.body[0] ?? '#000000', 1);
}

function paintGlow(env: ArenaEnv): void {
  const { width, height, glow: ctx, palette } = env;
  const F = frameOf(width, height);
  const c = F.p(EYE.x, EYE.y);
  eyeGlowAt(ctx, c.x, c.y, F.r(EYE.rx), F.r(EYE.ry), palette.glow, { rx: 1, ry: 1 });
  const belly = polyMaskBox(F.path(domePoints(BELLY.x, BELLY.y, BELLY.rx, BELLY.ry, 40)), width, height);
  spotRows(ctx, belly, PHOTOPHORE_ROWS.map((y) => F.p(0, y).y), 8, palette.glow[2] ?? '#ffffff');
}

function paintBack(env: ArenaEnv): void {
  const { width, height, back: ctx, palette, rng } = env;
  const F = frameOf(width, height);
  const surface = F.p(320, -20);
  lairGradient(ctx, width, height, palette.lair);
  backlight(ctx, surface.x, surface.y, F.r(330), palette.halo, 1);
  specks(ctx, width, height, rng, SNOW_COUNT, SNOW_COLOURS);
  depthHaze(ctx, width, height, palette.haze, height * 0.4, 0.3);
  framing(ctx, width, height, F.path([[0, 300], [90, 280], [160, 330], [150, 360], [0, 360]]), palette.lair[2] ?? '#000000');
  framing(ctx, width, height, F.path([[640, 320], [560, 300], [500, 350], [520, 360], [640, 360]]), palette.lair[2] ?? '#000000');
  calmZone(ctx, width, height, palette.lair[2] ?? '#000000');
}

/** The Abyssal Deep is near-black blue, lit only from the surface; the pale photophores and maw glow stand out. */
function tune(palette: BossPalette): BossPalette {
  return { ...palette, body: rampOf(mixHex('#1C2A4A', '#000000', 0.1), '#8FE8FF'), lair: ['#0a1828', '#060d18', '#020409'], haze: '#0f2a3c' };
}

/** Leviathan painter: back, body and glow layers for the Abyssal Deep arena. */
export const leviathan: BossPainter = { back: paintBack, body: paintBody, glow: paintGlow, tune };
