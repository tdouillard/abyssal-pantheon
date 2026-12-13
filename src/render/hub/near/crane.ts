// The wooden diving crane: an A-frame with a boom and pulley, a rope down to a brass diving bell resting on the quay, and a coiled air hose.
import { Mask } from '../kit';
import type { HubPalette } from '../types';
import { discMask, line, pixel, rect, solid, tone, type Ctx } from './paint';

const SEED = 600;
const APEX = { x: 448, y: 124 } as const;
const LEG_LEFT = { x: 434, y: 214 } as const;
const LEG_RIGHT = { x: 462, y: 214 } as const;
const BOOM_TIP = { x: 438, y: 129 } as const;
const PULLEY = { x: 438, y: 130 } as const;
const ROPE_BOTTOM = 188;
const BELL = { cx: 438, top: 188, base: 212, half: 8, flare: 9 } as const;
const BELL_PORTHOLE_Y = 201;
const BELL_PORTHOLE_XS: readonly number[] = [434, 438, 442];
const BRACE_Y = 170;
const HOSE = { cx: 456, cy: 211, rx: 4, ry: 2 } as const;
const HOSE_STEPS = 14;

/** Paints the diving crane: frame, boom, pulley, rope, bell with portholes and the coiled hose. */
export function paintCrane(ctx: Ctx, p: HubPalette): void {
  const frame = Mask.draw(430, 120, 40, 96, (c) => {
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(LEG_LEFT.x, LEG_LEFT.y);
    c.lineTo(APEX.x, APEX.y);
    c.lineTo(LEG_RIGHT.x, LEG_RIGHT.y);
    c.stroke();
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(APEX.x, APEX.y);
    c.lineTo(BOOM_TIP.x, BOOM_TIP.y);
    c.stroke();
  });
  solid(ctx, frame, p.wood, SEED);
  line(ctx, 440, BRACE_Y, 455, BRACE_Y, tone(p.wood, 1));
  solid(ctx, discMask(PULLEY.x, PULLEY.y, 2), p.wood, SEED + 1, 0.02);
  pixel(ctx, PULLEY.x, PULLEY.y, tone(p.brass, 2));
  line(ctx, PULLEY.x, PULLEY.y + 2, PULLEY.x, ROPE_BOTTOM, tone(p.wood, 3));
  bell(ctx, p);
  hose(ctx, p);
}

/** The brass diving bell: a domed shoulder, a flared skirt and three portholes. */
function bell(ctx: Ctx, p: HubPalette): void {
  const { cx, top, base, half, flare } = BELL;
  const mask = Mask.draw(cx - half - 2, top - 1, half * 2 + 6, base - top + 3, (c) => {
    c.beginPath();
    c.arc(cx, top + half, half, Math.PI, Math.PI * 2);
    c.lineTo(cx + half + 1, top + half);
    c.lineTo(cx + flare, base);
    c.lineTo(cx - flare, base);
    c.lineTo(cx - half - 1, top + half);
    c.closePath();
    c.fill();
  });
  solid(ctx, mask, p.brass, SEED + 2, 0.04);
  rect(ctx, cx - flare - 1, base, flare * 2 + 2, 2, tone(p.wood, 0));
  for (const x of BELL_PORTHOLE_XS) {
    rect(ctx, x, BELL_PORTHOLE_Y, 2, 2, tone(p.brass, 0));
    pixel(ctx, x, BELL_PORTHOLE_Y, tone(p.lamp, 1));
  }
}

/** The air hose coiled on the quay: two offset rings of rubber. */
function hose(ctx: Ctx, p: HubPalette): void {
  for (let k = 0; k < HOSE_STEPS; k++) {
    const a = (k * Math.PI * 2) / HOSE_STEPS;
    pixel(ctx, HOSE.cx + Math.cos(a) * HOSE.rx, HOSE.cy + Math.sin(a) * HOSE.ry, tone(p.wood, k % 2 === 0 ? 0 : 2));
  }
}
