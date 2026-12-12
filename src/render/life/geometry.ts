// Pure motion and placement helpers for life sprites: design pixels, scaled and snapped to the native size.
import { KELP, LIFE_BOARD, LIFE_BOARD_ALPHA, LIFE_DESIGN } from '../../config/life';

/** Scale from design pixels to native pixels. */
export interface LifeScale {
  readonly sx: number;
  readonly sy: number;
}

const TWO_PI = Math.PI * 2;
/** Lowest alpha a pulsing sprite drops to, as a share of its base alpha. */
const PULSE_FLOOR = 0.25;

/** The scale that maps the 640 x 360 design space onto a native size. */
export function scaleFor(width: number, height: number): LifeScale {
  return { sx: width / LIFE_DESIGN.width, sy: height / LIFE_DESIGN.height };
}

/** Native x of a design x, snapped to whole pixels. */
export function nativeX(x: number, scale: LifeScale): number {
  return Math.round(x * scale.sx);
}

/** Native y of a design y, snapped to whole pixels. */
export function nativeY(y: number, scale: LifeScale): number {
  return Math.round(y * scale.sy);
}

/** Horizontal sway of a kelp segment: zero at the root, growing toward the tip, phase-shifted per segment. */
export function swayOffset(time: number, phase: number, segment: number): number {
  const reach = segment / KELP.segments;
  const wave = Math.sin(time * KELP.swaySpeed + phase + segment * KELP.phaseStep);
  return Math.round(wave * KELP.sway * reach) || 0;
}

/** Alpha multiplier that quiets life over the board area (1 outside it). */
export function boardFade(x: number, y: number): number {
  const inside = x >= LIFE_BOARD.left && x <= LIFE_BOARD.right && y >= LIFE_BOARD.top && y <= LIFE_BOARD.bottom;
  return inside ? LIFE_BOARD_ALPHA : 1;
}

/** Wraps a value into the range [min, max). */
export function wrap(value: number, min: number, max: number): number {
  const span = max - min;
  if (span <= 0) return min;
  const offset = (value - min) % span;
  return (offset < 0 ? offset + span : offset) + min;
}

/** Keeps a value inside [min, max]. */
export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** A value in [min, max) from a random source in [0, 1). */
export function range(rand: () => number, min: number, max: number): number {
  return min + rand() * (max - min);
}

/** Alpha with an optional slow pulse (period in seconds). A zero period means no pulse. */
export function pulseAlpha(base: number, time: number, period: number, phase: number): number {
  if (period <= 0) return base;
  const wave = 0.5 + 0.5 * Math.sin((time * TWO_PI) / period + phase);
  return base * (PULSE_FLOOR + (1 - PULSE_FLOOR) * wave);
}
