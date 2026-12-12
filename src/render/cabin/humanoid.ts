// Standing crew figure (about 68 px tall): cast shadow, legs, coat, arms, head and hair, posed per frame.
import { tone, type Material } from './cabinPalette';
import { litBox, litDisc } from './litShapes';
import type { Pixels } from './pixels';

export interface Point {
  readonly x: number;
  readonly y: number;
}

export interface HumanLook {
  readonly hair: Material;
  readonly skin: Material;
  readonly coat: Material;
  readonly trousers: Material;
  readonly boots: Material;
}

export interface HumanPose {
  /** 1 on inhale frames: the torso and head rise by one pixel. */
  readonly breath: number;
  readonly blink: boolean;
  /** Head turn in pixels (-1 looks left, +1 right). */
  readonly headDx: number;
  /** Weight shift: the upper body moves sideways by this many pixels. */
  readonly shift: number;
  /** Head nod offset in pixels (positive is down). */
  readonly headDy: number;
  readonly leftHand: Point;
  readonly rightHand: Point;
}

export const HEAD_R = 7;
const HIP_OFFSET = 24;
const TORSO_H = 28;
const SHOULDER_DX = 9;
const SHOULDER_DY = 4;
const HEAD_GAP = 2;
const HAND = 3;
const HAND_INSET = 1;
const SHADOW_RX = 11;
const SHADOW_RY = 2;

/** Head centre for a standing figure with its feet at `feet`. */
export function standingHeadY(feet: number, breath: number, headDy: number): number {
  return feet - (TORSO_H + HIP_OFFSET + HEAD_GAP + HEAD_R) - breath + headDy;
}

/** Top of the torso (the shoulder line) for a standing figure. */
export function standingShoulderY(feet: number, breath: number): number {
  return feet - HIP_OFFSET - TORSO_H - breath;
}

/** Draws a standing figure centred on cx with its boots on `feet`. */
export function drawHuman(px: Pixels, cx: number, feet: number, look: HumanLook, pose: HumanPose): void {
  drawCastShadow(px, cx, feet);
  litBox(px, cx - 5, feet - HIP_OFFSET, 4, HIP_OFFSET - 3, look.trousers, false);
  litBox(px, cx + 1, feet - HIP_OFFSET, 4, HIP_OFFSET - 3, look.trousers, false);
  litBox(px, cx - 6, feet - 4, 5, 4, look.boots);
  litBox(px, cx + 1, feet - 4, 5, 4, look.boots);
  const ux = cx + pose.shift;
  const top = standingShoulderY(feet, pose.breath);
  litBox(px, ux - 9, top, 19, TORSO_H + pose.breath, look.coat);
  px.fill(ux - 2, top - 3, 4, 4, tone(look.skin, 1));
  const headY = standingHeadY(feet, pose.breath, pose.headDy);
  const hx = ux + pose.headDx;
  litDisc(px, hx, headY, HEAD_R, look.skin);
  paintHair(px, hx, headY, look.hair);
  paintFace(px, hx, headY, pose.blink, look.skin, pose.headDx);
  drawArm(px, { x: ux - SHOULDER_DX, y: top + SHOULDER_DY }, pose.leftHand, look.coat, look.skin);
  drawArm(px, { x: ux + SHOULDER_DX, y: top + SHOULDER_DY }, pose.rightHand, look.coat, look.skin);
}

/** Dark ellipse on the floor under the boots: grounds the figure. */
export function drawCastShadow(px: Pixels, cx: number, feet: number): void {
  const shade = tone('woodDark', 0);
  px.ellipse(cx, feet + 1, SHADOW_RX, SHADOW_RY, () => shade);
}

/** Hair cap over the upper head, lit on the left. */
export function paintHair(px: Pixels, cx: number, cy: number, hair: Material): void {
  px.disc(cx, cy, HEAD_R, (x, y) => {
    if (y > cy - 2) return null;
    return tone(hair, x < cx ? 3 : 2);
  });
}

/** Two eyes (or closed lids on a blink) and a small mouth line; a head turn moves the eyes sideways. */
export function paintFace(px: Pixels, cx: number, cy: number, blink: boolean, skin: Material, turn = 0): void {
  if (blink) {
    px.fill(cx - 3 + turn, cy, 2, 1, tone(skin, 0));
    px.fill(cx + 1 + turn, cy, 2, 1, tone(skin, 0));
  } else {
    px.set(cx - 2 + turn, cy, tone('ink', 0));
    px.set(cx + 2 + turn, cy, tone('ink', 0));
  }
  px.set(cx + turn, cy + 3, tone(skin, 0));
}

/** Arm as a three-pixel stroke from shoulder to hand, with a skin hand at the end. */
export function drawArm(px: Pixels, from: Point, to: Point, sleeve: Material, skin: Material): void {
  px.stroke(from.x, from.y, to.x, to.y, tone(sleeve, 2));
  px.fill(to.x - HAND_INSET, to.y - HAND_INSET, HAND, HAND, tone(skin, 2));
}
