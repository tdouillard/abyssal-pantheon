// Paints the titan's shell and head once per mood: irregular plates, algae, barnacles, a dithered top edge, dimmed into the deep.
import { mixHex } from '../../../utils/color';
import { bayer, hazeBox, Mask, noise, outlineMask, shadeMask } from '../kit';
import { HUB_NATIVE, HUB_PIECES, hubCanvas, type HubPalette } from '../types';
import { depthOf, headRamp, submergedRamp, type Ramp } from './frame';
import { buildPlates, nearestPlates, seamAt, type PlateField, type PlateShape } from './scutes';

const BOX = { x: 300, y: 290, width: 340, height: 70 } as const;
const SHELL: PlateShape & { readonly top: number } = { cx: 520, cy: 425, rx: 200, ry: 128, top: 297, minSpacing: 9, maxSpacing: 24, seed: 7 };
const HEAD = { cx: 516, cy: 326, rx: 42, ry: 24 } as const;
const SNOUT = { cx: 474, cy: 338, rx: 17, ry: 10 } as const;
const BEAK = [
  [478, 326],
  [446, 336],
  [450, 346],
  [480, 342],
] as const;
const EYE = { cx: HUB_PIECES.titanEye.x + HUB_PIECES.titanEye.width / 2, cy: HUB_PIECES.titanEye.y + HUB_PIECES.titanEye.height / 2 };
const WRINKLE = { radii: [13, 17], start: 3.4, end: 6, step: 0.24, gate: 0.35, squash: 0.7 } as const;
const HEAD_RIM_MIX = 0.5;
const SEAM_GLOW = 0.08;
const ALGAE_SHARE = 0.5;
const BARNACLE_NOISE = 0.8;
const BARNACLE_DEPTH = 8;
const EDGE_FADE = 14;
const LIGHT = { dx: -1, dy: -1 } as const;
const DIM = { base: 0.1, depth: 0.5 } as const;
const SHELL_SEED = 3;
const HEAD_SEED = 4;

/** The static titan layer for one palette: a full-size canvas, transparent except the shell and head. */
export function bakeTitan(palette: HubPalette): HTMLCanvasElement {
  const { canvas, ctx } = hubCanvas(HUB_NATIVE.width, HUB_NATIVE.height);
  const ramp = submergedRamp(palette);
  const shell = Mask.draw(BOX.x, BOX.y, BOX.width, BOX.height, (c) => fillEllipse(c, SHELL.cx, SHELL.cy, SHELL.rx, SHELL.ry));
  shadeMask(ctx, shell, { ramp, light: LIGHT, litDepth: 4, shadeDepth: 12, grain: 0.1, seed: SHELL_SEED });
  const field = buildPlates(SHELL);
  paintPlates(ctx, shell, field, palette);
  paintBarnacles(ctx, field, palette);
  fadeTopEdge(ctx, shell);
  paintHead(ctx, palette);
  paintWrinkles(ctx, headRamp(palette));
  hazeBox(ctx, BOX.x, BOX.y, BOX.width, BOX.height, palette.water[2], (_x, y) => DIM.base + depthOf(y) * DIM.depth);
  return canvas;
}

/** Fills one ellipse with the current fill style (used inside Mask.draw). */
export function fillEllipse(c: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number): void {
  c.beginPath();
  c.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  c.fill();
}

/** Plate seams as broken dark lines (a dithered share glows faintly), and moss on the algae plates. */
function paintPlates(ctx: CanvasRenderingContext2D, shell: Mask, field: PlateField, palette: HubPalette): void {
  shell.each((x, y) => {
    const near = nearestPlates(field, x, y);
    if (!near) return;
    if (seamAt(near, x, y, field.seed)) {
      ctx.fillStyle = bayer(x, y) < SEAM_GLOW ? palette.glow[0] : palette.water[0];
      ctx.fillRect(x, y, 1, 1);
    } else if (near.first.algae && bayer(x, y) < ALGAE_SHARE) {
      ctx.fillStyle = palette.moss[1];
      ctx.fillRect(x, y, 1, 1);
    }
  });
}

/** Small barnacle clusters on plates that sit near the top rim. */
function paintBarnacles(ctx: CanvasRenderingContext2D, field: PlateField, palette: HubPalette): void {
  for (const p of field.plates) {
    if (p.y - SHELL.top > BARNACLE_DEPTH || noise(p.x, p.y, SHELL.seed + 9) < BARNACLE_NOISE) continue;
    ctx.fillStyle = mixHex(palette.stone[3], palette.water[1], 0.3);
    ctx.fillRect(p.x, p.y, 2, 1);
    ctx.fillStyle = mixHex(palette.stone[4], palette.water[1], 0.5);
    ctx.fillRect(p.x, p.y - 1, 1, 1);
  }
}

/** Dithers the shell's top edge out into the water: the nearer a pixel is to the curve, the more often it drops. */
function fadeTopEdge(ctx: CanvasRenderingContext2D, shell: Mask): void {
  shell.each((x, y) => {
    const u = (x - SHELL.cx) / SHELL.rx;
    const edge = SHELL.cy - SHELL.ry * Math.sqrt(Math.max(0, 1 - u * u));
    const dist = y - edge;
    if (dist >= EDGE_FADE) return;
    if (bayer(x, y) >= Math.max(0, dist) / EDGE_FADE) ctx.clearRect(x, y, 1, 1);
  });
}

/** The head: a rounded skull, a snout and a hooked beak, outlined and shaded, drawn solid over the fade. */
function paintHead(ctx: CanvasRenderingContext2D, palette: HubPalette): void {
  const head = Mask.draw(BOX.x, BOX.y, BOX.width, BOX.height, (c) => {
    fillEllipse(c, HEAD.cx, HEAD.cy, HEAD.rx, HEAD.ry);
    fillEllipse(c, SNOUT.cx, SNOUT.cy, SNOUT.rx, SNOUT.ry);
    c.beginPath();
    BEAK.forEach(([x, y], i) => (i === 0 ? c.moveTo(x, y) : c.lineTo(x, y)));
    c.closePath();
    c.fill();
  });
  outlineMask(ctx, head, mixHex(palette.stone[3], palette.water[1], HEAD_RIM_MIX));
  shadeMask(ctx, head, { ramp: headRamp(palette), light: LIGHT, litDepth: 3, shadeDepth: 6, grain: 0.08, seed: HEAD_SEED });
}

/** Wrinkled skin around the eye: broken dark arcs in the head's own tone, so no ring reads as a hole. */
function paintWrinkles(ctx: CanvasRenderingContext2D, ramp: Ramp): void {
  for (const r of WRINKLE.radii) {
    for (let t = WRINKLE.start; t <= WRINKLE.end; t += WRINKLE.step) {
      const x = Math.round(EYE.cx + r * Math.cos(t));
      const y = Math.round(EYE.cy + r * WRINKLE.squash * Math.sin(t));
      if (noise(x, y, HEAD_SEED + 5) < WRINKLE.gate) continue;
      ctx.fillStyle = ramp[1];
      ctx.fillRect(x, y, 1, 1);
    }
  }
}
