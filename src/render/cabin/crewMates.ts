// The three standing crew: First Mate (arms crossed, captain's hat), Cook (stirring the pot), Navigator (divider on the chart).
import { tone } from './cabinPalette';
import { COOK_X, FEET_Y, FIRST_MATE_X, NAVIGATOR_X, POT } from './cabinLayout';
import { waveSway, type CrewTick } from './crewTick';
import { HEAD_R, drawHuman, standingHeadY, standingShoulderY, type HumanLook, type HumanPose, type Point } from './humanoid';
import { litBox } from './litShapes';
import type { Pixels } from './pixels';

const STIR_RATE = 2.5;
const STIR_RX = 4;
const STIR_RY = 2;
const POINT_HAND: Point = { x: 44, y: 192 };
const TAP_RATE = 9;

const FIRST_MATE_LOOK: HumanLook = { hair: 'hairGrey', skin: 'skinA', coat: 'coat', trousers: 'trouser', boots: 'boot' };
const COOK_LOOK: HumanLook = { hair: 'hairRed', skin: 'skinB', coat: 'shirt', trousers: 'trouser', boots: 'boot' };
const NAVIGATOR_LOOK: HumanLook = { hair: 'hairBlond', skin: 'skinC', coat: 'waistcoat', trousers: 'trouser', boots: 'boot' };

/** Builds the pose of one idle tick with the given hands. */
function poseOf(tick: CrewTick, leftHand: Point, rightHand: Point, headDy = 0): HumanPose {
  return { breath: tick.breath, blink: tick.blink, headDx: tick.turn, shift: tick.shift, headDy, leftHand, rightHand };
}

/** First Mate: arms crossed over a navy coat; raises a hand to wave on a reaction. */
export function drawFirstMate(px: Pixels, t: number, tick: CrewTick, wave: number): void {
  const cx = FIRST_MATE_X;
  const top = standingShoulderY(FEET_Y, tick.breath);
  const rightHand: Point = wave > 0 ? { x: cx + 16, y: top - 6 + waveSway(t) } : { x: cx - 4, y: top + 15 };
  const leftHand: Point = { x: cx + 4, y: top + 15 };
  drawHuman(px, cx, FEET_Y, FIRST_MATE_LOOK, poseOf(tick, leftHand, rightHand));
  const headTop = standingHeadY(FEET_Y, tick.breath, 0) - HEAD_R;
  paintCaptainHat(px, cx + tick.shift + tick.turn, headTop);
  px.set(cx + tick.shift, top + 6, tone('brass', 4));
  px.set(cx + tick.shift, top + 11, tone('brass', 4));
}

function paintCaptainHat(px: Pixels, cx: number, headTop: number): void {
  litBox(px, cx - 6, headTop - 6, 12, 5, 'coat');
  px.fill(cx - 6, headTop - 2, 12, 1, tone('brass', 3));
  litBox(px, cx - 9, headTop - 2, 18, 2, 'coat', false);
}

/** Cook: red bandana, cream apron, stirring the pot with a ladle. */
export function drawCook(px: Pixels, t: number, tick: CrewTick, wave: number): void {
  const cx = COOK_X;
  const top = standingShoulderY(FEET_Y, tick.breath);
  const stirA = t * STIR_RATE;
  const ladle: Point = {
    x: POT.x + POT.w / 2 - 2 + Math.round(STIR_RX * Math.cos(stirA)),
    y: POT.y - 3 + Math.round(STIR_RY * Math.sin(stirA)),
  };
  const leftHand: Point = wave > 0 ? { x: cx - 16, y: top - 6 + waveSway(t) } : { x: cx - 14, y: top + 16 };
  drawHuman(px, cx, FEET_Y, COOK_LOOK, poseOf(tick, leftHand, ladle));
  px.line(ladle.x, ladle.y, POT.x + POT.w / 2, POT.y + 2, tone('woodLight', 2));
  litBox(px, cx - 6 + tick.shift, top + 6, 12, 18, 'apron', false);
  const headY = standingHeadY(FEET_Y, tick.breath, 0);
  const hx = cx + tick.shift + tick.turn;
  px.fill(hx - HEAD_R, headY - 4, HEAD_R * 2, 2, tone('bandana', 2));
  px.line(hx + HEAD_R - 1, headY - 4, hx + HEAD_R + 3, headY, tone('bandana', 1));
}

/** Navigator: long blond ponytail, waistcoat, and a divider tapping the chart. */
export function drawNavigator(px: Pixels, t: number, tick: CrewTick, wave: number): void {
  const cx = NAVIGATOR_X;
  const top = standingShoulderY(FEET_Y, tick.breath);
  const headY = standingHeadY(FEET_Y, tick.breath, 0);
  px.stroke(cx + 5, headY - 1, cx + 9, headY + 11, tone('hairBlond', 2));
  const tap = wave > 0 ? Math.round(Math.sin(t * TAP_RATE)) : 0;
  const pointHand: Point = { x: POINT_HAND.x + tap, y: POINT_HAND.y };
  drawHuman(px, cx, FEET_Y, NAVIGATOR_LOOK, poseOf(tick, pointHand, { x: cx + 8, y: top + 19 }));
  px.line(pointHand.x, pointHand.y, pointHand.x - 7, pointHand.y - 8, tone('ironLight', 3));
  px.line(pointHand.x - 2, pointHand.y - 1, pointHand.x - 8, pointHand.y - 7, tone('ironLight', 1));
}
