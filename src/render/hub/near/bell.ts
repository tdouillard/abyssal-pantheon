// The ship's bell on the stern castle: a brass bell that swings and throws out three expanding rings of light when rung.
import type { HubPalette } from '../types';
import { pixel, rect, tone, type Ctx } from './paint';

const BELL = { x: 498, top: 161 } as const;
/** Body rows from the crown down: half-width of each row, the last row is the lip. */
const BODY_HALF: readonly number[] = [1, 2, 2, 3, 3];
const LIP_HALF = 4;
const SWING_CYCLES = 3;
const SWING_PIXELS = 1.6;
const RING = { count: 3, gap: 0.2, life: 0.8, radius: 11, dots: 14, squash: 0.5, base: 2 } as const;
const TWO_PI = Math.PI * 2;
const LIGHT_ROW = 2;

/** Draws the bell with its beam; `progress` (0..1) is the ring reaction, or null when it hangs still. */
export function drawBell(ctx: Ctx, p: HubPalette, progress: number | null): void {
  const sway = progress === null ? 0 : Math.round(Math.sin(progress * SWING_CYCLES * TWO_PI) * (1 - progress) * SWING_PIXELS);
  rect(ctx, BELL.x - 4, BELL.top - 2, 9, 1, tone(p.wood, 1));
  rect(ctx, BELL.x, BELL.top - 1, 1, 1, tone(p.brass, 0));
  BODY_HALF.forEach((half, dy) => {
    rect(ctx, BELL.x + sway - half, BELL.top + dy, half * 2 + 1, 1, tone(p.brass, dy < LIGHT_ROW ? 2 : 1));
  });
  rect(ctx, BELL.x + sway - LIP_HALF, BELL.top + BODY_HALF.length, LIP_HALF * 2 + 1, 1, tone(p.brass, 0));
  if (progress !== null) drawRings(ctx, p, progress);
}

/** Three rings that spread out from the bell's mouth, each starting a little after the one before. */
function drawRings(ctx: Ctx, p: HubPalette, progress: number): void {
  const mouthY = BELL.top + BODY_HALF.length;
  for (let k = 0; k < RING.count; k++) {
    const t = (progress - k * RING.gap) / RING.life;
    if (t < 0 || t >= 1) continue;
    const radius = RING.base + t * RING.radius;
    const colour = t < 0.5 ? tone(p.brass, 2) : tone(p.brass, 1);
    for (let i = 0; i < RING.dots; i++) {
      const angle = (i / RING.dots) * TWO_PI;
      pixel(ctx, Math.round(BELL.x + Math.cos(angle) * radius), Math.round(mouthY + Math.sin(angle) * radius * RING.squash), colour);
    }
  }
}

