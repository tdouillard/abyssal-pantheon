// Water and floor base: a reflective surface in shallows, silt with weed deeper down, a caustic net, and glints.
import { CAUSTIC, DESIGN, FLANK_WIDTH, GLINTS, GROUND } from '../../../config/backdrop';
import { makeCanvas } from '../../color';
import { fade, line, range, strands, type LampPoint, type Pt, type Rand } from './shapes';
import { BLACK_RGB, css, mixRgb, type ZoneColors } from './zone';

const RIPPLE_GAP = 6;
const RIPPLE_STEP = 8;
const RIPPLE_WAVE = 1.2;
const REFLECT_SQUASH = 1.15;
const REFLECT_WAVE = 0.55;
const REFLECT_SPREAD = 0.03;
const WATER_ALPHA = 0.6;
const WEED_COUNT = 9;
const GLINT_LEN = 3;
const GLINT_SPREAD = 12;
const CAUSTIC_STEP = 4;
const CAUSTIC_WAVE = 2.5;

/** Mirrors the painted scene above the waterline into the surface, rippled by row. */
function reflect(ctx: CanvasRenderingContext2D, scaleY: number): void {
  const canvas = ctx.canvas;
  const copy = makeCanvas(canvas.width, canvas.height);
  copy.ctx.drawImage(canvas, 0, 0);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const ground = Math.round(GROUND * scaleY);
  for (let row = 0; row < canvas.height - ground; row++) {
    const sy = ground - 1 - row * REFLECT_SQUASH;
    if (sy < 0) break;
    const wobble = Math.sin(row * REFLECT_WAVE) * (1 + row * REFLECT_SPREAD);
    ctx.drawImage(copy.canvas, 0, sy, canvas.width, 1, wobble, ground + row, canvas.width, 1);
  }
  ctx.restore();
}

/** A net of wavy lines on the water, drawn only in shallow worlds. */
function caustics(ctx: CanvasRenderingContext2D, z: ZoneColors, rand: Rand): void {
  ctx.strokeStyle = fade(z.light, CAUSTIC.alpha);
  ctx.lineWidth = 1;
  const rowGap = (DESIGN.height - GROUND) / CAUSTIC.rows;
  for (let r = 0; r < CAUSTIC.rows; r++) {
    const y0 = GROUND + 4 + r * rowGap;
    const phase = rand() * 6;
    ctx.beginPath();
    for (let x = 0; x <= DESIGN.width; x += CAUSTIC_STEP) {
      const y = y0 + Math.sin(x * 0.09 + phase + r) * CAUSTIC_WAVE;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  const colGap = DESIGN.width / CAUSTIC.cols;
  for (let c = 0; c < CAUSTIC.cols; c++) {
    const x0 = c * colGap + rand() * 4;
    ctx.beginPath();
    for (let y = GROUND; y <= DESIGN.height; y += CAUSTIC_STEP) {
      const x = x0 + Math.sin(y * 0.2 + c) * CAUSTIC_WAVE;
      if (y === GROUND) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
}

/** Dim weed strands rising from the silt on both flanks (deep worlds only). */
function weed(ctx: CanvasRenderingContext2D, z: ZoneColors, rand: Rand): void {
  const color = mixRgb(z.moss, z.water, 0.4);
  strands(ctx, 0, FLANK_WIDTH, DESIGN.height, WEED_COUNT, color, rand);
  strands(ctx, DESIGN.width - FLANK_WIDTH, DESIGN.width, DESIGN.height, WEED_COUNT, color, rand);
}

/** Paints the water band: reflection and caustics in shallows, weed deeper down; records the glints. */
export function paintWater(ctx: CanvasRenderingContext2D, z: ZoneColors, rand: Rand, scaleY: number, glints: LampPoint[]): void {
  if (z.surface) reflect(ctx, scaleY);
  const water = ctx.createLinearGradient(0, GROUND, 0, DESIGN.height);
  water.addColorStop(0, css(mixRgb(z.water, z.fog, 0.3)));
  water.addColorStop(1, css(z.water));
  ctx.globalAlpha = z.surface ? WATER_ALPHA : 1;
  ctx.fillStyle = water;
  ctx.fillRect(0, GROUND, DESIGN.width, DESIGN.height - GROUND);
  ctx.globalAlpha = 1;
  ctx.fillStyle = css(mixRgb(z.fog, z.light, 0.4));
  ctx.fillRect(0, GROUND - 1, DESIGN.width, 1);
  ripples(ctx, z, rand);
  if (z.surface) caustics(ctx, z, rand);
  else weed(ctx, z, rand);
  placeGlints(ctx, z, rand, glints);
}

/** Horizontal ripple lines across the water, thinning out with depth so the surface reads as moving. */
function ripples(ctx: CanvasRenderingContext2D, z: ZoneColors, rand: Rand): void {
  const light = mixRgb(z.water, z.light, 0.18);
  const dark = mixRgb(z.water, BLACK_RGB, 0.25);
  for (let y = GROUND + RIPPLE_GAP; y < DESIGN.height; y += RIPPLE_GAP) {
    const phase = rand() * 6;
    const depth = (y - GROUND) / (DESIGN.height - GROUND);
    const pts: Pt[] = [];
    for (let x = 0; x <= DESIGN.width; x += RIPPLE_STEP) pts.push([x, y + Math.sin(x * 0.05 + phase) * RIPPLE_WAVE * (1 + depth)]);
    line(ctx, pts, rand() < 0.5 ? light : dark, 1);
  }
}

/** Short bright dashes on the flanks of the water, recorded as animated lamps. */
function placeGlints(ctx: CanvasRenderingContext2D, z: ZoneColors, rand: Rand, glints: LampPoint[]): void {
  const transform = ctx.getTransform();
  for (let i = 0; i < GLINTS; i++) {
    const y = GROUND + 1 + Math.floor(rand() ** 2 * (DESIGN.height - GROUND - 2));
    const edge = rand() < 0.5 ? range(rand, 0, FLANK_WIDTH) : range(rand, DESIGN.width - FLANK_WIDTH, DESIGN.width);
    const len = GLINT_LEN + rand() * GLINT_SPREAD;
    ctx.fillStyle = fade(z.light, 0.25 + rand() * 0.35);
    ctx.fillRect(edge, y, len, 1);
    const p = transform.transformPoint(new DOMPoint(edge + rand() * len, y));
    glints.push({ x: p.x, y: p.y, phase: rand() * Math.PI * 2 });
  }
}
