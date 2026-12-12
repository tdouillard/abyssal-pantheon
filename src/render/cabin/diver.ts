// The Diver: seated on the sea chest in a dive suit, brass helmet tucked under one arm.
import { tone } from './cabinPalette';
import { DIVER_X, SEA_CHEST } from './cabinLayout';
import type { CrewTick } from './crewTick';
import { litBox, litDisc, rimmedDisc } from './litShapes';
import { HEAD_R, drawArm, paintFace, paintHair, type Point } from './humanoid';
import type { Pixels } from './pixels';

const HIP_Y = SEA_CHEST.y - 6;
const TORSO_W = 18;
const TORSO_H = 26;
const HELMET_R = 6;
const HELMET_GLASS_R = 3;

/** Draws the seated diver; the chest rises on breath frames and `lift` raises the helmet on a reaction. */
export function drawDiver(px: Pixels, tick: CrewTick, lift: number): void {
  const cx = DIVER_X + tick.shift;
  const torsoTop = HIP_Y - TORSO_H - tick.breath;
  litBox(px, cx - TORSO_W / 2, torsoTop, TORSO_W, TORSO_H + tick.breath, 'cloth');
  litBox(px, cx - 6, HIP_Y, 17, 6, 'trouser', false);
  litBox(px, cx + 6, HIP_Y + 6, 5, 20, 'trouser', false);
  litBox(px, cx + 5, HIP_Y + 26, 7, 4, 'boot');
  const headY = torsoTop - HEAD_R - 2;
  const hx = cx + tick.turn;
  litDisc(px, hx, headY, HEAD_R, 'skinD');
  paintHair(px, hx, headY, 'hairDark');
  paintFace(px, hx, headY, tick.blink, 'skinD', tick.turn);
  drawArm(px, { x: cx - 8, y: torsoTop + 4 }, { x: cx - 6, y: HIP_Y - 6 - lift }, 'cloth', 'skinD');
  drawArm(px, { x: cx + 8, y: torsoTop + 4 }, { x: cx + 10, y: HIP_Y - 3 }, 'cloth', 'skinD');
  paintHelmet(px, { x: cx - 7, y: HIP_Y - 3 - lift });
}

/** Brass diving helmet with a glass port, held under the arm. */
function paintHelmet(px: Pixels, at: Point): void {
  rimmedDisc(px, at.x, at.y, HELMET_R, 'brass', 'brassDark');
  px.disc(at.x - 1, at.y - 1, HELMET_GLASS_R, () => tone('glass', 3));
  px.set(at.x - 2, at.y - 2, tone('glass', 5));
}
