// Far sea strip with moon glitter, distant isles with ruined arches, and the three unlit beacon towers.
import { mixHex } from '../../../utils/color';
import { Mask, noise } from '../kit';
import { HUB_LINES, HUB_NATIVE, HUB_PIECES, type HubPalette } from '../types';
import { MOON, type Box } from './geometry';

const SEA_STREAK_CHANCE = 0.12;
const SEA_STREAK_SEED = 21;
const GLITTER_SEED = 40;
const GLITTER_ROWS = 22;
const GLITTER_SPREAD = 5;
const ISLE_RIM_SHARE = 0.25;
const ROCK_RX = 10;
const ROCK_RY = 6;
const TOWER_BODY_SHARE = 0.3;
const TOWER_WIDTH = 6;
const ARCH_X = 282;
const ARCH_Y = 180;
const ARCH_W = 8;
const ARCH_H = 10;

/** Water between the horizon and the waterline: streaks and a glitter column under the moon. */
export function paintSeaStrip(ctx: CanvasRenderingContext2D, pal: HubPalette): void {
  ctx.fillStyle = pal.farSea;
  ctx.fillRect(0, HUB_LINES.horizon, ctx.canvas.width, HUB_LINES.waterline - HUB_LINES.horizon);
  const streak = mixHex(pal.farSea, pal.moon, 0.18);
  ctx.fillStyle = streak;
  for (let y = HUB_LINES.horizon + 2; y < HUB_LINES.waterline; y += 2) {
    for (let x = 0; x < ctx.canvas.width; x++) {
      if (noise(x, y, SEA_STREAK_SEED) < SEA_STREAK_CHANCE) ctx.fillRect(x, y, 3 + Math.floor(noise(x, y, 2) * 6), 1);
    }
  }
  paintGlitter(ctx, pal);
}

function paintGlitter(ctx: CanvasRenderingContext2D, pal: HubPalette): void {
  ctx.fillStyle = pal.moon;
  for (let row = 0; row < GLITTER_ROWS; row++) {
    const y = HUB_LINES.horizon + 1 + row;
    const half = 1 + Math.floor(((GLITTER_ROWS - row) / GLITTER_ROWS) * GLITTER_SPREAD);
    for (let x = MOON.x - half; x <= MOON.x + half; x++) {
      if (noise(x, y, GLITTER_SEED) > 0.45) ctx.fillRect(x + Math.round((noise(y, x, 3) - 0.5) * 3), y, 2, 1);
    }
  }
}

/** Distant isles along the horizon, rim-lit on top, with a ruined arch on the middle one. */
export function paintIsles(ctx: CanvasRenderingContext2D, pal: HubPalette): void {
  const rimColour = mixHex(pal.farIsle, pal.moon, ISLE_RIM_SHARE);
  const H = HUB_LINES.horizon;
  const shapes: ReadonlyArray<(c: CanvasRenderingContext2D) => void> = [
    (c) => {
      c.moveTo(0, H);
      c.lineTo(0, 182);
      c.quadraticCurveTo(20, 174, 44, 180);
      c.quadraticCurveTo(70, 186, 96, H);
    },
    (c) => {
      c.moveTo(240, H);
      c.lineTo(252, 183);
      c.quadraticCurveTo(290, 172, 326, 182);
      c.lineTo(340, H);
    },
    (c) => {
      c.moveTo(530, H);
      c.lineTo(536, 186);
      c.lineTo(540, H);
      c.lineTo(546, 176);
      c.lineTo(552, 172);
      c.lineTo(558, 178);
      c.lineTo(560, H);
      c.lineTo(570, H);
      c.lineTo(574, 168);
      c.lineTo(580, 164);
      c.lineTo(586, 170);
      c.lineTo(590, H);
      c.lineTo(640, 184);
      c.lineTo(640, H);
    },
    (c) => {
      c.moveTo(400, H);
      c.lineTo(406, 186);
      c.lineTo(430, 184);
      c.lineTo(446, 188);
      c.lineTo(452, H);
    },
  ];
  for (const shape of shapes) fillIsle(ctx, shape, pal.farIsle, rimColour);
  ctx.fillStyle = pal.skyHorizon;
  ctx.fillRect(ARCH_X, ARCH_Y, ARCH_W, ARCH_H);
}

/** Fills one isle silhouette and lights its top edge (pixels with nothing above them). */
function fillIsle(ctx: CanvasRenderingContext2D, shape: (c: CanvasRenderingContext2D) => void, fill: string, rim: string): void {
  const mask = Mask.draw(0, 0, HUB_NATIVE.width, HUB_LINES.horizon, (c) => {
    c.beginPath();
    shape(c);
    c.closePath();
    c.fill();
  });
  ctx.fillStyle = fill;
  mask.each((x, y) => ctx.fillRect(x, y, 1, 1));
  ctx.fillStyle = rim;
  mask.each((x, y) => {
    if (!mask.has(x, y - 1)) ctx.fillRect(x, y, 1, 1);
  });
}

function towerAt(ctx: CanvasRenderingContext2D, box: Box, pal: HubPalette): void {
  const body = mixHex(pal.stone[2], pal.haze, TOWER_BODY_SHARE);
  ctx.fillStyle = pal.stone[0];
  ctx.fillRect(box.x - 4, box.y + 18, box.width + 8, 6);
  ctx.fillStyle = body;
  ctx.fillRect(box.x + 1, box.y + 5, TOWER_WIDTH, box.height - 5);
  ctx.fillStyle = pal.stone[0];
  ctx.fillRect(box.x + 1, box.y, TOWER_WIDTH, 5);
  ctx.fillRect(box.x, box.y - 1, box.width, 1);
}

/** The three beacon towers on their rocks; lit lamps are drawn each frame by the life layer. */
export function paintBeacons(ctx: CanvasRenderingContext2D, pal: HubPalette): void {
  for (const beacon of HUB_PIECES.beacons) towerAt(ctx, beacon, pal);
  ctx.fillStyle = pal.farIsle;
  for (const beacon of HUB_PIECES.beacons) {
    ctx.beginPath();
    ctx.ellipse(beacon.x + beacon.width / 2, HUB_LINES.horizon, ROCK_RX, ROCK_RY, 0, Math.PI, Math.PI * 2);
    ctx.fill();
  }
}
