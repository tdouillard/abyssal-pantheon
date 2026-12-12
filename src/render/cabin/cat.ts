// The ship cat on the desk: sits, grooms, wanders along the desk edge and stretches; draws itself facing its walk direction.
import type { Rng } from '../../utils/rng';
import { tone } from './cabinPalette';
import { CAT_BASE_Y, CAT_RANGE } from './cabinLayout';
import { litDisc, litEllipse } from './litShapes';
import type { Pixels } from './pixels';

export const CatMode = { Sit: 'sit', Walk: 'walk', Stretch: 'stretch', Groom: 'groom' } as const;
export type CatMode = (typeof CatMode)[keyof typeof CatMode];

const WALK_SPEED = 14;
const WALK_FPS = 10;
const WALK_PHASES = 2;
const STRETCH_SECONDS = 1.2;
const IDLE_MIN = 2.5;
const IDLE_SPAN = 4;
const START_X = 190;
const HALF_W = 12;
const WALK_CHANCE = 0.45;
const STRETCH_CHANCE = 0.2;
const CAT_HEIGHT = 17;
const SWISH_RATE = 3;
const SWISH_PIXELS = 1.5;

/** Mutable cat state, advanced by stepCat(). */
export interface CatState {
  x: number;
  mode: CatMode;
  dir: 1 | -1;
  timer: number;
  target: number;
}

/** A fresh cat sitting on the desk. */
export function createCat(): CatState {
  return { x: START_X, mode: CatMode.Sit, dir: 1, timer: IDLE_MIN, target: START_X };
}

/** Advances the cat: walks to its target, and when idle picks the next thing to do. */
export function stepCat(cat: CatState, dt: number, rng: Rng): void {
  if (cat.mode === CatMode.Walk) {
    stepWalk(cat, dt);
    return;
  }
  cat.timer -= dt;
  if (cat.timer <= 0) chooseNext(cat, rng);
}

function stepWalk(cat: CatState, dt: number): void {
  const step = cat.dir * WALK_SPEED * dt;
  if (Math.abs(cat.target - cat.x) <= Math.abs(step)) {
    cat.x = cat.target;
    cat.mode = CatMode.Sit;
    cat.timer = IDLE_MIN;
    return;
  }
  cat.x += step;
}

function chooseNext(cat: CatState, rng: Rng): void {
  const roll = rng.next();
  if (roll < WALK_CHANCE) {
    cat.target = CAT_RANGE.min + rng.next() * (CAT_RANGE.max - CAT_RANGE.min);
    cat.dir = cat.target > cat.x ? 1 : -1;
    cat.mode = CatMode.Walk;
    return;
  }
  cat.mode = roll < WALK_CHANCE + STRETCH_CHANCE ? CatMode.Stretch : rng.next() < 0.5 ? CatMode.Sit : CatMode.Groom;
  cat.timer = cat.mode === CatMode.Stretch ? STRETCH_SECONDS : IDLE_MIN + rng.next() * IDLE_SPAN;
}

/** Plays a stretch on a reaction (no effect while walking). */
export function startStretch(cat: CatState): void {
  if (cat.mode === CatMode.Walk) return;
  cat.mode = CatMode.Stretch;
  cat.timer = STRETCH_SECONDS;
}

/** Hotspot box around the cat, in native pixels. */
export function catRect(cat: CatState): { x: number; y: number; width: number; height: number } {
  return { x: Math.round(cat.x) - HALF_W, y: CAT_BASE_Y - CAT_HEIGHT, width: HALF_W * 2, height: CAT_HEIGHT };
}

/** Draws the cat at its current place; `t` drives the tail swish and the leg cycle. */
export function drawCat(px: Pixels, cat: CatState, t: number): void {
  const x = Math.round(cat.x);
  const swish = Math.round(Math.sin(t * SWISH_RATE) * SWISH_PIXELS);
  if (cat.mode === CatMode.Walk) drawWalking(px, x, cat.dir, t);
  else if (cat.mode === CatMode.Stretch) drawStretched(px, x, cat.dir, swish);
  else drawSitting(px, x, cat.dir, swish, cat.mode === CatMode.Groom);
}

/** Upright sitting cat: a tall body, the head above the shoulders, the tail wrapped round the base. */
function drawSitting(px: Pixels, x: number, d: number, swish: number, groom: boolean): void {
  const y = CAT_BASE_Y;
  const fx = (dx: number): number => x + d * dx;
  px.stroke(fx(-3), y - 2, fx(-8), y - 2, tone('ginger', 1));
  px.stroke(fx(-8), y - 2, fx(-10), y - 6 + swish, tone('ginger', 1));
  px.set(fx(-10), y - 8 + swish, tone('gingerLight', 4));
  litEllipse(px, x, y - 7, 4, 7, 'ginger');
  px.ellipse(fx(1), y - 6, 2, 4, () => tone('cream', 3));
  px.fill(x - 4, y - 9, 2, 1, tone('ginger', 1));
  drawHead(px, fx(2), y - 16, d);
  if (groom) px.fill(fx(4), y - 19, 2, 2, tone('cream', 4));
  px.fill(x - 3, y - 1, 3, 1, tone('cream', 2));
  px.fill(x + 1, y - 1, 3, 1, tone('cream', 2));
}

function drawWalking(px: Pixels, x: number, d: number, t: number): void {
  const y = CAT_BASE_Y;
  const fx = (dx: number): number => x + d * dx;
  const phase = Math.floor(t * WALK_FPS) % (WALK_PHASES * 2);
  litEllipse(px, x, y - 7, 7, 4, 'ginger');
  drawHead(px, fx(6), y - 9, d);
  px.stroke(fx(-6), y - 6, fx(-10), y - 9, tone('ginger', 1));
  const legs: Array<[number, number]> = phase < WALK_PHASES ? [[-4, 0], [4, 2]] : [[-4, 2], [4, 0]];
  for (const [dx, lift] of legs) px.line(fx(dx), y - 3, fx(dx), y - 1 - lift, tone('ginger', 0));
}

function drawStretched(px: Pixels, x: number, d: number, swish: number): void {
  const y = CAT_BASE_Y;
  const fx = (dx: number): number => x + d * dx;
  litEllipse(px, x, y - 5, 9, 3, 'ginger');
  drawHead(px, fx(9), y - 9, d);
  px.stroke(fx(-8), y - 5, fx(-12), y - 14 + swish, tone('ginger', 1));
  px.line(fx(-4), y - 2, fx(-4), y, tone('ginger', 0));
  px.line(fx(6), y - 2, fx(6), y, tone('ginger', 0));
}

/** Head with two ears, a dark eye and a pale muzzle on the side it faces. */
function drawHead(px: Pixels, hx: number, hy: number, d: number): void {
  litDisc(px, hx, hy, 4, 'ginger');
  px.set(hx - 2, hy - 4, tone('ginger', 0));
  px.set(hx + 2, hy - 4, tone('ginger', 0));
  px.set(hx + d, hy, tone('ink', 0));
  px.set(hx + 3 * d, hy + 1, tone('gingerLight', 4));
}
