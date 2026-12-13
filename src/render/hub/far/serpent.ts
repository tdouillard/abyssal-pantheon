// The stone sea serpent: three arched coils rising from the water, a fin crest on the neck and a 30x20 head with jaws open to the left.
import type { Mask } from '../kit';
import { HUB_LINES, HUB_PIECES, type HubPalette } from '../types';
import { arcIn, lineIn, pieceMask, shadeColossus } from './colossus';

const BOX = HUB_PIECES.serpent;
const SEED = 7;
const COIL_WIDTH = 22;
const TAU = Math.PI * 2;
const SCALE_ROW = 4;
const SCALE_COL = 4;

function clipToHorizon(c: CanvasRenderingContext2D): void {
  c.beginPath();
  c.rect(0, 0, BOX.width, HUB_LINES.horizon - BOX.y);
  c.clip();
}

function coils(c: CanvasRenderingContext2D): void {
  c.lineWidth = COIL_WIDTH;
  for (const [x, y, r] of [
    [34, 70, 28],
    [80, 72, 32],
    [120, 80, 24],
  ] as const) {
    c.beginPath();
    c.arc(x, y, r, Math.PI, TAU);
    c.stroke();
  }
}

function neckAndHead(c: CanvasRenderingContext2D): void {
  c.lineWidth = 16;
  c.beginPath();
  c.moveTo(126, 68);
  c.lineTo(134, 42);
  c.stroke();
  c.beginPath();
  c.ellipse(136, 30, 15, 10, 0, 0, TAU);
  c.fill();
  c.beginPath();
  c.moveTo(124, 26);
  c.lineTo(104, 20);
  c.lineTo(122, 34);
  c.closePath();
  c.fill();
  c.beginPath();
  c.moveTo(124, 36);
  c.lineTo(104, 50);
  c.lineTo(122, 40);
  c.closePath();
  c.fill();
}

/** Fin crest along the back of the neck: small triangles stepping up toward the head. */
function crest(c: CanvasRenderingContext2D): void {
  for (const [x, y] of [
    [136, 60],
    [139, 52],
    [142, 44],
  ] as const) {
    c.beginPath();
    c.moveTo(x - 4, y + 6);
    c.lineTo(x + 3, y - 4);
    c.lineTo(x + 4, y + 6);
    c.closePath();
    c.fill();
  }
}

function silhouette(c: CanvasRenderingContext2D): void {
  clipToHorizon(c);
  coils(c);
  neckAndHead(c);
  crest(c);
}

/** Scale rows: every few rows a staggered line of dark pixels, so each coil reads as banded plates. */
function scales(ctx: CanvasRenderingContext2D, mask: Mask, dark: string): void {
  ctx.fillStyle = dark;
  mask.each((x, y) => {
    const row = y % SCALE_ROW;
    if (row === 1 && x % SCALE_COL === 0) ctx.fillRect(x, y, 1, 1);
    if (row === 3 && (x + 2) % SCALE_COL === 0) ctx.fillRect(x, y, 1, 1);
  });
}

function details(ctx: CanvasRenderingContext2D, mask: Mask, pal: HubPalette): void {
  scales(ctx, mask, pal.colossus[0]);
  arcIn(ctx, BOX, 34, 70, 20, Math.PI * 1.1, Math.PI * 1.9, pal.colossus[3]);
  lineIn(ctx, BOX, 126, 64, 138, 46, pal.colossus[2]);
}

/** Paints the sea serpent into a colossi layer, cut at the horizon. */
export function paintSerpent(ctx: CanvasRenderingContext2D, pal: HubPalette): void {
  const mask = pieceMask(BOX, silhouette);
  shadeColossus(ctx, BOX, mask, pal.colossus, pal.haze, SEED, () => details(ctx, mask, pal));
}
