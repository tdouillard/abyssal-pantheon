// The colossal bearded sea-king: coral crown, braided beard, shell pauldrons, a raised trident arm and a bent shield arm.
import { mixHex } from '../../../utils/color';
import type { Mask } from '../kit';
import { HUB_PIECES, type HubPalette } from '../types';
import { arcIn, dotIn, lineIn, pieceMask, shadeColossus, speckle } from './colossus';

const BOX = HUB_PIECES.statueKing;
const SEED = 3;
const TAU = Math.PI * 2;
const SHIELD = { x: 44, y: 118, r: 18 } as const;
const CROWN: readonly (readonly [number, number])[] = [
  [49, 28],
  [50, 12],
  [54, 24],
  [56, 2],
  [61, 22],
  [66, 0],
  [71, 22],
  [76, 4],
  [78, 24],
  [82, 12],
  [83, 28],
];

function crown(c: CanvasRenderingContext2D): void {
  c.beginPath();
  CROWN.forEach(([x, y], i) => (i === 0 ? c.moveTo(x, y) : c.lineTo(x, y)));
  c.closePath();
  c.fill();
}

function face(c: CanvasRenderingContext2D): void {
  c.beginPath();
  c.ellipse(66, 40, 15, 18, 0, 0, TAU);
  c.fill();
  c.beginPath();
  c.moveTo(63, 44);
  c.lineTo(69, 44);
  c.lineTo(70, 54);
  c.lineTo(63, 54);
  c.closePath();
  c.fill();
  c.fillRect(58, 54, 16, 10);
}

function beard(c: CanvasRenderingContext2D): void {
  c.beginPath();
  c.moveTo(51, 46);
  c.quadraticCurveTo(44, 70, 50, 86);
  c.quadraticCurveTo(56, 100, 66, 112);
  c.quadraticCurveTo(76, 100, 82, 86);
  c.quadraticCurveTo(88, 70, 81, 46);
  c.closePath();
  c.fill();
}

function torso(c: CanvasRenderingContext2D): void {
  c.beginPath();
  c.moveTo(44, 58);
  c.lineTo(26, 64);
  c.quadraticCurveTo(12, 72, 12, 92);
  c.lineTo(16, 172);
  c.lineTo(118, 172);
  c.lineTo(122, 92);
  c.quadraticCurveTo(120, 72, 106, 64);
  c.lineTo(88, 58);
  c.closePath();
  c.fill();
}

function pauldrons(c: CanvasRenderingContext2D): void {
  c.beginPath();
  c.arc(22, 72, 13, 0, TAU);
  c.fill();
  c.beginPath();
  c.arc(110, 72, 13, 0, TAU);
  c.fill();
}

function arms(c: CanvasRenderingContext2D): void {
  c.lineCap = 'round';
  c.lineWidth = 10;
  c.beginPath();
  c.moveTo(22, 80);
  c.lineTo(14, 108);
  c.lineTo(34, 118);
  c.stroke();
  c.lineWidth = 12;
  c.beginPath();
  c.moveTo(110, 78);
  c.lineTo(124, 52);
  c.lineTo(120, 30);
  c.stroke();
  c.beginPath();
  c.arc(119, 27, 6, 0, TAU);
  c.fill();
  c.beginPath();
  c.arc(SHIELD.x, SHIELD.y, SHIELD.r, 0, TAU);
  c.fill();
}

function trident(c: CanvasRenderingContext2D): void {
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(120, 2);
  c.lineTo(120, 172);
  c.moveTo(120, 14);
  c.lineTo(113, 0);
  c.moveTo(120, 14);
  c.lineTo(127, 0);
  c.moveTo(113, 2);
  c.lineTo(109, 7);
  c.moveTo(127, 2);
  c.lineTo(131, 7);
  c.stroke();
}

function silhouette(c: CanvasRenderingContext2D): void {
  torso(c);
  face(c);
  beard(c);
  crown(c);
  pauldrons(c);
  arms(c);
  trident(c);
}

/** Facial features: brow, braided beard strands and the kelp hanging from its tip. */
function faceDetails(ctx: CanvasRenderingContext2D, pal: HubPalette): void {
  const line = pal.colossus[0];
  const moss = mixHex(pal.moss[1], pal.colossus[1], 0.35);
  lineIn(ctx, BOX, 53, 33, 62, 33, line);
  lineIn(ctx, BOX, 70, 33, 79, 33, line);
  dotIn(ctx, BOX, 56, 42, pal.colossus[3]);
  lineIn(ctx, BOX, 66, 44, 66, 52, pal.colossus[3]);
  for (let k = 0; k < 3; k++) {
    const u = 56 + k * 5;
    lineIn(ctx, BOX, u, 60, u + 3, 76, line);
    lineIn(ctx, BOX, u + 3, 76, u, 92, line);
  }
  lineIn(ctx, BOX, 66, 110, 60, 128, moss);
  lineIn(ctx, BOX, 60, 100, 54, 118, moss);
  lineIn(ctx, BOX, 72, 104, 78, 122, moss);
}

/** Body ornaments: pauldron ribs, pectoral folds, belt with buckle, shield rim and cracks. */
function bodyDetails(ctx: CanvasRenderingContext2D, pal: HubPalette): void {
  const line = pal.colossus[0];
  for (const cx of [22, 110]) {
    for (let k = 0; k < 4; k++) {
      const a = Math.PI * 0.8 + k * 0.45;
      lineIn(ctx, BOX, cx, 72, cx + Math.cos(a) * 12, 72 + Math.sin(a) * 12, line);
    }
  }
  arcIn(ctx, BOX, 46, 96, 13, 0.3, 1.3, line);
  arcIn(ctx, BOX, 86, 96, 13, 1.8, 2.8, line);
  lineIn(ctx, BOX, 14, 124, 118, 126, line);
  lineIn(ctx, BOX, 14, 127, 118, 129, line);
  for (let u = 62; u <= 68; u++) dotIn(ctx, BOX, u, 125, pal.colossus[3]);
  arcIn(ctx, BOX, SHIELD.x, SHIELD.y, SHIELD.r, 0, TAU, line);
  lineIn(ctx, BOX, SHIELD.x, SHIELD.y, SHIELD.x - 14, SHIELD.y + 6, line);
  lineIn(ctx, BOX, SHIELD.x, SHIELD.y, SHIELD.x + 4, SHIELD.y + 17, line);
  lineIn(ctx, BOX, 30, 140, 36, 152, line);
  lineIn(ctx, BOX, 96, 134, 104, 146, line);
}

function details(ctx: CanvasRenderingContext2D, mask: Mask, pal: HubPalette): void {
  faceDetails(ctx, pal);
  bodyDetails(ctx, pal);
  speckle(ctx, mask, pal.colossus[3], 0.05, SEED, (x, y) => y - BOX.y > 56 && (x - BOX.x < 26 || x - BOX.x > 106));
}

/** Paints the king into a colossi layer; the silhouette fills the full box height. */
export function paintKing(ctx: CanvasRenderingContext2D, pal: HubPalette): void {
  const mask = pieceMask(BOX, silhouette);
  shadeColossus(ctx, BOX, mask, pal.colossus, pal.haze, SEED, () => details(ctx, mask, pal));
}
