// The titan's eye: a closed lid fold in the head's own tones with a faint glow on its seam, opening to a glowing iris.
import { ditherGlow } from '../kit';
import { HUB_PIECES, type HubPalette } from '../types';
import { fadeDot, headRamp, type Ramp, type WaterFrame } from './frame';
import { TITAN } from './tuning';

const EYE = {
  cx: HUB_PIECES.titanEye.x + HUB_PIECES.titanEye.width / 2,
  cy: HUB_PIECES.titanEye.y + HUB_PIECES.titanEye.height / 2,
  halfW: 13,
  halfH: 7,
  irisR2: 20,
  pupilR2: 2,
  rimAt: 0.72,
  glowR: 13,
} as const;
const LASHES: readonly number[] = [-9, -4, 1, 6];
const SEAM_GLOW = { near: 0.45, far: 0.2 } as const;

/** Eye state for one frame: openness (0 closed, 1 wide), pupil offset in px, and whether the iris glows. */
interface EyeState {
  readonly open: number;
  readonly pupil: number;
  readonly lit: boolean;
}

/** Draws the eye, its glow and the lid over the baked head. */
export function drawTitanEye(frame: WaterFrame): void {
  const progress = frame.react('titan');
  const state = progress === null ? idleEye(frame.time) : reactionEye(progress);
  const ramp = headRamp(frame.palette);
  if (state.lit && state.open > 0) ditherGlow(frame.ctx, EYE.cx, EYE.cy, EYE.glowR, frame.palette.glow, state.open);
  if (state.open < TITAN.closedBelow) paintLid(frame, ramp);
  else paintEyeball(frame, state, ramp);
}

/** Blink cycle when nothing reacts: a short half-open blink every idlePeriod seconds. */
function idleEye(time: number): EyeState {
  const t = time % TITAN.idlePeriod;
  const open = t < TITAN.idleSeconds ? TITAN.idleOpen * Math.sin((Math.PI * t) / TITAN.idleSeconds) : 0;
  return { open, pupil: 0, lit: false };
}

/** Opens wide as the reaction starts, the pupil looks left and right, and it closes as progress reaches 1. */
function reactionEye(p: number): EyeState {
  const open = Math.max(0, Math.min(1, p / TITAN.openShare, (1 - p) / TITAN.openShare));
  const looking = p > TITAN.openShare && p < 1 - TITAN.openShare;
  const sweep = ((p - TITAN.openShare) / (1 - 2 * TITAN.openShare)) * Math.PI * 2;
  const pupil = looking ? Math.round(Math.sin(sweep) * TITAN.pupilTravel) : 0;
  return { open, pupil, lit: true };
}

/** Height of the lid fold above the eye centre at column dx (a shallow curve that bows down). */
function lidY(dx: number): number {
  const u = dx / EYE.halfW;
  return EYE.cy + Math.round(2 * (1 - u * u));
}

/** The closed eye: a dark fold line in the head's tones, faint glow on its seam, and a few lashes. */
function paintLid(frame: WaterFrame, ramp: Ramp): void {
  const { ctx, palette } = frame;
  const [, dark, , light] = ramp;
  for (let dx = -EYE.halfW; dx <= EYE.halfW; dx++) {
    const x = EYE.cx + dx;
    const y = lidY(dx);
    fadeDot(ctx, x, y, dark, 1);
    fadeDot(ctx, x, y + 1, light, 0.5);
    fadeDot(ctx, x, y, palette.glow[0], SEAM_GLOW.near);
    fadeDot(ctx, x, y - 1, palette.glow[0], SEAM_GLOW.far);
  }
  for (const dx of LASHES) fadeDot(ctx, EYE.cx + dx, lidY(dx) + 1, ramp[0], 1);
}

/** The open eye: a skin-toned sclera, the iris (glowing while reacting) and a dark pupil inside an ellipse. */
function paintEyeball(frame: WaterFrame, state: EyeState, ramp: Ramp): void {
  const hh = state.open * EYE.halfH;
  for (let dy = -Math.ceil(hh); dy <= Math.ceil(hh); dy++) {
    for (let dx = -EYE.halfW; dx <= EYE.halfW; dx++) {
      const n = (dx / EYE.halfW) ** 2 + (dy / hh) ** 2;
      if (n > 1) continue;
      fadeDot(frame.ctx, EYE.cx + dx, EYE.cy + dy, eyeColour(frame.palette, ramp, n, dx - state.pupil, dy, state.lit), 1);
    }
  }
}

/** Colour of one eye pixel: lid rim, pupil, iris (glowing while reacting) or sclera; never black. */
function eyeColour(palette: HubPalette, ramp: Ramp, n: number, ix: number, dy: number, lit: boolean): string {
  if (n > EYE.rimAt) return ramp[1];
  const r2 = ix * ix + dy * dy;
  if (r2 <= EYE.pupilR2) return ramp[0];
  if (r2 <= EYE.irisR2) return lit ? palette.glow[1] : ramp[3];
  return ramp[2];
}
