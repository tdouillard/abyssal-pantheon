// The colossal siren-queen: a slim figure with arms in a V around a spiral conch, wave locks and a coiled fish tail.
import type { Mask } from '../kit';
import { HUB_PIECES, type HubPalette } from '../types';
import { arcIn, lineIn, pieceMask, shadeColossus, speckle } from './colossus';

const BOX = HUB_PIECES.statueSiren;
const SEED = 5;
const MIRROR = 132;
const TAU = Math.PI * 2;
const LOCK_STEPS = 12;
const LOCK_WAVES = 3;

/** Paints shapes once, then again mirrored across the box's centre line. */
function mirrored(c: CanvasRenderingContext2D, paint: (c: CanvasRenderingContext2D) => void): void {
  paint(c);
  c.save();
  c.translate(MIRROR, 0);
  c.scale(-1, 1);
  paint(c);
  c.restore();
}

function head(c: CanvasRenderingContext2D): void {
  c.beginPath();
  c.ellipse(72, 50, 11, 13, 0, 0, TAU);
  c.fill();
  c.beginPath();
  c.moveTo(80, 48);
  c.lineTo(86, 55);
  c.lineTo(80, 58);
  c.closePath();
  c.fill();
  c.fillRect(66, 60, 10, 12);
}

function slimTorso(c: CanvasRenderingContext2D): void {
  c.beginPath();
  c.moveTo(58, 70);
  c.lineTo(86, 70);
  c.lineTo(82, 102);
  c.lineTo(78, 110);
  c.lineTo(56, 110);
  c.lineTo(52, 102);
  c.closePath();
  c.fill();
}

/** Raised arm: shoulder, elbow out, hand under the conch's edge. Drawn on the left, mirrored for the right. */
function raisedArm(c: CanvasRenderingContext2D): void {
  c.lineCap = 'round';
  c.lineWidth = 8;
  c.beginPath();
  c.moveTo(54, 80);
  c.lineTo(32, 56);
  c.lineTo(48, 22);
  c.stroke();
  c.beginPath();
  c.arc(48, 22, 4, 0, TAU);
  c.fill();
}

function conch(c: CanvasRenderingContext2D): void {
  c.beginPath();
  c.ellipse(72, 14, 22, 11, 0, 0, TAU);
  c.fill();
  c.beginPath();
  c.moveTo(56, 8);
  c.lineTo(44, 2);
  c.lineTo(58, 12);
  c.closePath();
  c.fill();
}

/** Coiled tail: a body mass and two fins split from it by gaps. */
function tail(c: CanvasRenderingContext2D): void {
  c.beginPath();
  c.ellipse(68, 128, 24, 14, 0, 0, TAU);
  c.fill();
}

function tailAndFins(c: CanvasRenderingContext2D): void {
  tail(c);
  mirrored(c, (m) => {
    m.beginPath();
    m.moveTo(46, 132);
    m.lineTo(14, 116);
    m.lineTo(22, 146);
    m.closePath();
    m.fill();
  });
}

/** One wave lock: a sine-waved stroke from the head outward. */
function lock(c: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, amp: number): void {
  c.lineWidth = 4;
  c.beginPath();
  for (let i = 0; i <= LOCK_STEPS; i++) {
    const t = i / LOCK_STEPS;
    const x = x0 + (x1 - x0) * t;
    const y = y0 + (y1 - y0) * t + Math.sin(t * Math.PI * LOCK_WAVES) * amp;
    if (i === 0) c.moveTo(x, y);
    else c.lineTo(x, y);
  }
  c.stroke();
}

function locks(c: CanvasRenderingContext2D): void {
  lock(c, 62, 40, 18, 26, 4);
  lock(c, 62, 50, 10, 50, 4);
  lock(c, 62, 58, 18, 80, 4);
  lock(c, 84, 46, 122, 62, 3);
}

function silhouette(c: CanvasRenderingContext2D): void {
  head(c);
  slimTorso(c);
  conch(c);
  locks(c);
  tailAndFins(c);
  mirrored(c, (m) => raisedArm(m));
}

/** Spiral ridges on the conch, the tail coil lines and fin edges. */
function shellDetails(ctx: CanvasRenderingContext2D, pal: HubPalette): void {
  const line = pal.colossus[0];
  arcIn(ctx, BOX, 72, 14, 4, 0, Math.PI * 1.5, line);
  arcIn(ctx, BOX, 72, 14, 8, 0.4, Math.PI * 1.7, line);
  arcIn(ctx, BOX, 72, 14, 12, 0.8, Math.PI * 1.9, line);
  lineIn(ctx, BOX, 72, 14, 88, 8, line);
  lineIn(ctx, BOX, 60, 6, 54, 9, pal.colossus[3]);
}

function tailDetails(ctx: CanvasRenderingContext2D, pal: HubPalette): void {
  const line = pal.colossus[0];
  arcIn(ctx, BOX, 68, 128, 14, 0.2, Math.PI * 1.6, line);
  arcIn(ctx, BOX, 68, 128, 8, 0.6, Math.PI * 1.4, pal.colossus[3]);
  lineIn(ctx, BOX, 40, 124, 36, 134, line);
}

function details(ctx: CanvasRenderingContext2D, mask: Mask, pal: HubPalette): void {
  shellDetails(ctx, pal);
  tailDetails(ctx, pal);
  speckle(ctx, mask, pal.colossus[3], 0.05, SEED, (_x, y) => y - BOX.y > 110);
}

/** Paints the siren-queen into a colossi layer. */
export function paintSiren(ctx: CanvasRenderingContext2D, pal: HubPalette): void {
  const mask = pieceMask(BOX, silhouette);
  shadeColossus(ctx, BOX, mask, pal.colossus, pal.haze, SEED, () => details(ctx, mask, pal));
}
