// Passing fish schools, rising bubbles and twinkling plankton: the small life of the deep water.
import { noise } from '../kit';
import { depthOf, fadeDot, type WaterFrame } from './frame';
import { isRippleBreak } from './reflection';
import { BUBBLE, PLANKTON, PLANKTON_SEED, SCHOOL, WATER_BOTTOM, WATER_ROWS, WATER_TOP, WATER_WIDTH } from './tuning';

const BUBBLE_COLUMNS: readonly { readonly x: number; readonly phase: number }[] = [
  { x: 142, phase: 0.05 },
  { x: 352, phase: 0.45 },
  { x: 604, phase: 0.7 },
];
const BUBBLES_PER_COLUMN = 3;
const PLANKTON_PERIOD = { min: 1.2, span: 2.4, threshold: 0.5 } as const;

/** A school of small fish that crosses the water every SCHOOL.period seconds. */
export function drawSchool(frame: WaterFrame): void {
  const t = frame.time % SCHOOL.period;
  if (t >= SCHOOL.span) return;
  const travel = SCHOOL.margin * 2 + WATER_WIDTH;
  const head = -SCHOOL.margin + (t / SCHOOL.span) * travel;
  for (let i = 0; i < SCHOOL.count; i++) {
    const x = Math.round(head - i * SCHOOL.gap - noise(i, 1, SCHOOL.seed) * 3);
    const wobble = Math.sin(frame.time * SCHOOL.wiggle + i * 1.3) + (noise(i, 2, SCHOOL.seed) - 0.5) * 3;
    drawFish(frame, x, SCHOOL.y + Math.round(wobble));
  }
}

/** Bubbles rising from the bottom in three columns, brightening toward the surface. */
export function drawBubbles(frame: WaterFrame): void {
  const { ctx, palette, time } = frame;
  for (const column of BUBBLE_COLUMNS) {
    for (let k = 0; k < BUBBLES_PER_COLUMN; k++) {
      const f = (time * BUBBLE.rate + column.phase + k / BUBBLES_PER_COLUMN) % 1;
      const y = Math.round(WATER_BOTTOM - f * (WATER_ROWS - 2));
      const x = column.x + Math.round(Math.sin(time * 1.5 + k * 2) * 0.6);
      fadeDot(ctx, x, y, palette.glow[2], BUBBLE.visibleLow + f * BUBBLE.visibleGain);
    }
  }
}

/** Tiny specks on the ripple lines that twinkle on their own rhythm. */
export function drawPlankton(frame: WaterFrame): void {
  const { ctx, palette, time } = frame;
  const count = PLANKTON[frame.moodId];
  for (let i = 0; i < count; i++) {
    const x = Math.floor(noise(i, 1, PLANKTON_SEED) * WATER_WIDTH);
    const y = planktonRow(i);
    const period = PLANKTON_PERIOD.min + noise(i, 3, PLANKTON_SEED) * PLANKTON_PERIOD.span;
    const phase = noise(i, 4, PLANKTON_SEED) * Math.PI * 2;
    if (Math.sin((time / period) * Math.PI * 2 + phase) < PLANKTON_PERIOD.threshold) continue;
    fadeDot(ctx, x, y, i % 3 === 0 ? palette.glow[2] : palette.glow[1], 0.9 - depthOf(y) * 0.5);
  }
}

/** A plankton speck's row: the nearest static ripple line below a seeded start row (falls back to the start row). */
function planktonRow(i: number): number {
  const start = WATER_TOP + 3 + Math.floor(noise(i, 2, PLANKTON_SEED) * (WATER_ROWS - 6));
  for (let y = start; y < WATER_BOTTOM; y++) {
    if (isRippleBreak(y, false, 0)) return y;
  }
  return start;
}

/** One small fish: a three-pixel body with a forked tail. */
function drawFish(frame: WaterFrame, x: number, y: number): void {
  const { ctx, palette } = frame;
  for (let dx = 0; dx < 3; dx++) fadeDot(ctx, x + dx, y, palette.glow[0], SCHOOL.visible);
  fadeDot(ctx, x - 1, y - 1, palette.glow[0], SCHOOL.visible);
  fadeDot(ctx, x - 1, y + 1, palette.glow[0], SCHOOL.visible);
}
