// Jellyfish rising through the deep and an anglerfish whose lure blinks at the bottom-left, drawn with dithered translucency.
import { ditherGlow } from '../kit';
import { depthOf, fadeDot, type WaterFrame } from './frame';
import { ANGLER, JELLY } from './tuning';

interface JellyDef {
  readonly x: number;
  readonly phase: number;
  readonly speed: number;
  readonly size: number;
}

const JELLIES: readonly JellyDef[] = [
  { x: 92, phase: 0.11, speed: 4.2, size: 7 },
  { x: 186, phase: 0.57, speed: 3.4, size: 6 },
  { x: 258, phase: 0.83, speed: 5.1, size: 8 },
  { x: 402, phase: 0.36, speed: 3.9, size: 7 },
];

const ANGLER_BODY = { x: 74, y: 342, rx: 7, ry: 4 } as const;
const LURE = { dx: 9, dy: -13, glowR: 6, glowStrength: 0.9 } as const;

/** Draws every jellyfish on its rising cycle. */
export function drawJellies(frame: WaterFrame): void {
  for (const def of JELLIES) drawJelly(frame, def);
}

/** Draws the anglerfish body, stalk and blinking lure. */
export function drawAnglerfish(frame: WaterFrame): void {
  const bright = frame.time % ANGLER.period < ANGLER.onSeconds;
  paintAnglerBody(frame);
  paintStalk(frame);
  paintLure(frame, bright);
}

/** Vertical position of a jellyfish: it rises from the bottom band and wraps back down. */
function jellyY(def: JellyDef, time: number): number {
  const span = JELLY.bottom - JELLY.top;
  return JELLY.bottom - ((time * def.speed + def.phase * span) % span);
}

function drawJelly(frame: WaterFrame, def: JellyDef): void {
  const y = Math.round(jellyY(def, frame.time));
  const vis = JELLY.visible - depthOf(y) * JELLY.depthFade;
  const pulse = (Math.sin(frame.time * JELLY.pulseRate + def.phase * Math.PI * 2) + 1) / 2;
  const ry = JELLY.bellHeight + Math.round(pulse);
  paintBell(frame, def, y, ry, vis);
  paintTentacles(frame, def, y, vis);
}

/** A dome bell above (y), with a fringe row below it. */
function paintBell(frame: WaterFrame, def: JellyDef, y: number, ry: number, vis: number): void {
  const { ctx, palette } = frame;
  for (let dy = -ry; dy <= 0; dy++) {
    const t = (dy + ry) / ry;
    const half = Math.round(def.size * Math.sqrt(1 - (1 - t) * (1 - t)));
    for (let dx = -half; dx <= half; dx++) {
      const colour = dy === -ry ? palette.glow[2] : Math.abs(dx) >= half ? palette.glow[0] : palette.glow[1];
      fadeDot(ctx, def.x + dx, y + dy, colour, vis);
    }
  }
  for (let dx = -def.size; dx <= def.size; dx += 2) fadeDot(ctx, def.x + dx, y + 1, palette.glow[0], vis);
}

/** Three trailing tentacles that sway by a pixel. */
function paintTentacles(frame: WaterFrame, def: JellyDef, y: number, vis: number): void {
  const { ctx, palette, time } = frame;
  const spacing = Math.max(1, Math.round(def.size / 2));
  for (let k = 0; k < 3; k++) {
    const base = def.x + (k - 1) * spacing;
    for (let i = 1; i <= JELLY.tentacle; i++) {
      const sway = Math.round(Math.sin(time * JELLY.sway + i * 0.9 + k * 2 + def.phase * 6) * 0.8);
      fadeDot(ctx, base + sway, y + 1 + i, palette.glow[0], vis * 0.7);
    }
  }
}

/** A dark rounded body with a lighter rim, dithered into the water. */
function paintAnglerBody(frame: WaterFrame): void {
  const { ctx, palette } = frame;
  const { x, y, rx, ry } = ANGLER_BODY;
  for (let dy = -ry; dy <= ry; dy++) {
    for (let dx = -rx; dx <= rx; dx++) {
      const n = (dx / rx) ** 2 + (dy / ry) ** 2;
      if (n > 1) continue;
      fadeDot(ctx, x + dx, y + dy, n > 0.6 ? palette.water[0] : palette.water[2], 0.9);
    }
  }
}

/** A thin stalk rising from the head to the lure. */
function paintStalk(frame: WaterFrame): void {
  for (let i = 1; i <= -LURE.dy - 5; i++) {
    fadeDot(frame.ctx, ANGLER_BODY.x + 5 + Math.round(i * 0.5), ANGLER_BODY.y - 4 - i, frame.palette.water[0], 0.9);
  }
}

/** The lure: a dim dot most of the time; when bright it glows and a faint face line shows on the body. */
function paintLure(frame: WaterFrame, bright: boolean): void {
  const { ctx, palette } = frame;
  const lx = ANGLER_BODY.x + LURE.dx;
  const ly = ANGLER_BODY.y + LURE.dy;
  if (!bright) {
    fadeDot(ctx, lx, ly, palette.glow[0], 0.6);
    return;
  }
  ditherGlow(ctx, lx, ly, LURE.glowR, palette.glow, LURE.glowStrength);
  ctx.fillStyle = palette.glow[2];
  ctx.fillRect(lx, ly, 1, 1);
  for (let dx = -6; dx <= -2; dx++) fadeDot(ctx, ANGLER_BODY.x + dx, ANGLER_BODY.y + 1, palette.glow[0], 0.5);
}
