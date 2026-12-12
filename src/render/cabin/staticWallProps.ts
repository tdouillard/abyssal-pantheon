// Painted once: the relic shelf, pinned sea chart, barometer, clock, porthole brass ring and a rope coil on the walls.
import { tone } from './cabinPalette';
import { BAROMETER, CHART, CLOCK, PORTHOLE, RELIC_SHELF } from './cabinLayout';
import { litBox, litDisc, litEllipse, rimmedDisc } from './litShapes';
import type { Pixels } from './pixels';

const UPPER_SHELF_Y = 70;
const LOWER_SHELF_Y = 98;
const BRACKET_H = 9;
const DIAL_FACE_INSET = 3;
const CLOCK_FACE_INSET = 2;
const COIL_CENTRE = { x: 24, y: 118 } as const;
const COIL_RX = 11;
const COIL_RY = 8;

/** Two wooden shelves with brackets, a jug pair, a jade idol, a coral branch, a shell and a glass float. */
export function paintRelicShelf(px: Pixels): void {
  const x0 = RELIC_SHELF.x;
  const x1 = RELIC_SHELF.x + RELIC_SHELF.w - 1;
  litBox(px, x0, LOWER_SHELF_Y, RELIC_SHELF.w, 3, 'woodLight');
  litBox(px, x0, UPPER_SHELF_Y, RELIC_SHELF.w, 3, 'woodLight');
  for (const bx of [x0 + 6, x1 - 8]) litBox(px, bx, LOWER_SHELF_Y + 3, 3, BRACKET_H, 'woodDark', false);
  paintJugs(px);
  paintIdol(px, 48, LOWER_SHELF_Y);
  paintCoral(px, 70, LOWER_SHELF_Y);
  litDisc(px, 17, UPPER_SHELF_Y - 4, 4, 'cream');
  litDisc(px, 39, UPPER_SHELF_Y - 4, 3, 'glass');
  litEllipse(px, 62, UPPER_SHELF_Y - 4, 2, 3, 'gold');
}

function paintJugs(px: Pixels): void {
  litEllipse(px, 15, LOWER_SHELF_Y - 6, 5, 6, 'clay');
  litBox(px, 12, LOWER_SHELF_Y - 13, 6, 2, 'brass');
  litEllipse(px, 31, LOWER_SHELF_Y - 5, 4, 5, 'jade');
  litBox(px, 28, LOWER_SHELF_Y - 11, 6, 2, 'brassDark');
}

function paintIdol(px: Pixels, cx: number, baseY: number): void {
  litDisc(px, cx, baseY - 9, 2, 'jade');
  litEllipse(px, cx, baseY - 4, 3, 4, 'jade');
  px.fill(cx - 3, baseY - 1, 7, 1, tone('jade', 0));
}

function paintCoral(px: Pixels, x: number, baseY: number): void {
  const branches: Array<[number, number]> = [
    [x + 2, baseY - 12],
    [x + 8, baseY - 9],
    [x + 14, baseY - 14],
  ];
  for (const [bx, by] of branches) px.stroke(x + 4, baseY - 1, bx, by, tone('coral', 2));
  for (const [bx, by] of branches) px.fill(bx - 1, by - 1, 2, 2, tone('coral', 4));
}

/** A pinned sea chart with a grid, coastline, compass rose, a red X mark and brass pins. */
export function paintChart(px: Pixels): void {
  const { x, y, w, h } = CHART;
  litBox(px, x, y, w, h, 'parchment', false);
  px.paint(x + 1, y + 1, x + w - 2, y + h - 2, (cx, cy) => {
    if ((cx - x) % 8 === 0 || (cy - y) % 8 === 0) return tone('parchmentDark', 3);
    return null;
  });
  px.line(x + 3, y + 30, x + 10, y + 24, tone('ink', 2));
  px.line(x + 10, y + 24, x + 16, y + 28, tone('ink', 2));
  px.line(x + 16, y + 28, x + 24, y + 20, tone('ink', 2));
  px.line(x + 24, y + 20, x + 32, y + 26, tone('ink', 2));
  px.fill(x + 26, y + 34, 3, 3, tone('alertRed', 2));
  px.line(x + 31, y + 9, x + 31, y + 17, tone('ink', 1));
  px.line(x + 27, y + 13, x + 35, y + 13, tone('ink', 1));
  for (const [px0, py0] of [[x + 2, y + 2], [x + w - 4, y + 2], [x + 2, y + h - 4], [x + w - 4, y + h - 4]] as const) {
    px.fill(px0, py0, 2, 2, tone('brass', 4));
  }
}

/** Barometer on the right wall: brass bezel, parchment dial, ticks and a red needle. */
export function paintBarometer(px: Pixels): void {
  const { x, y, r } = BAROMETER;
  rimmedDisc(px, x, y, r, 'brass', 'brassDark');
  px.disc(x, y, r - 2, (sx, sy) => {
    const ticked = (sx - x) ** 2 + (sy - y) ** 2 >= (r - DIAL_FACE_INSET) ** 2;
    return tone(ticked ? 'parchmentDark' : 'parchment', 2);
  });
  for (let k = 0; k < 12; k++) {
    const a = (k * Math.PI) / 6;
    px.set(Math.round(x + (r - 4) * Math.sin(a)), Math.round(y - (r - 4) * Math.cos(a)), tone('ink', 1));
  }
  px.line(x, y, x + 6, y - 4, tone('alertRed', 2));
}

/** Small clock on the right wall: brass rim, white face and hands at ten past. */
export function paintClock(px: Pixels): void {
  const { x, y, r } = CLOCK;
  rimmedDisc(px, x, y, r, 'brass', 'brassDark');
  const rimEdge = (r - CLOCK_FACE_INSET) ** 2;
  px.disc(x, y, r - 2, (sx, sy) => ((sx - x) ** 2 + (sy - y) ** 2 >= rimEdge ? tone('cream', 2) : tone('cream', 3)));
  px.line(x, y, x - 3, y - 4, tone('ink', 1));
  px.line(x, y, x + 5, y - 1, tone('ink', 1));
}

/** Brass ring of the porthole; the glass itself is drawn per frame inside it. */
export function paintPorthole(px: Pixels): void {
  const { x, y, r, glassR } = PORTHOLE;
  px.disc(x, y, r, (sx, sy) => {
    const d = Math.hypot(sx - x, sy - y);
    if (d < glassR) return tone('brassDark', 2);
    if (d < glassR + 1) return tone('brassDark', 0);
    return tone('brass', d < glassR + 2 ? 3 : 2);
  });
  for (const k of [0, 1, 2, 3]) {
    const a = (k * Math.PI) / 2 + Math.PI / 4;
    px.set(Math.round(x + (r - 2) * Math.cos(a)), Math.round(y + (r - 2) * Math.sin(a)), tone('brass', 5));
  }
}

/** Coiled rope hung on a peg: alternating bands of a lit tan rope. */
export function paintRopeCoil(px: Pixels): void {
  const { x, y } = COIL_CENTRE;
  px.ellipse(x, y, COIL_RX, COIL_RY, (sx, sy) => {
    const band = Math.floor(Math.hypot((sx - x) / COIL_RX, (sy - y) / COIL_RY) * 4);
    if (band % 2 === 0) return tone('parchmentDark', 1);
    return tone('parchmentDark', sy < y ? 3 : 2);
  });
}
