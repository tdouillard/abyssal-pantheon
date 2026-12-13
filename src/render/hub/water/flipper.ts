// The titan's flipper at the shell's left end: baked once per mood as its own layer, then drifting a few pixels over time.
import { hazeBox, Mask, shadeMask, type ShadeStyle } from '../kit';
import { HUB_NATIVE, hubCanvas, type HubPalette } from '../types';
import { depthOf, submergedRamp } from './frame';

const FLIPPER = {
  cx: 306,
  cy: 342,
  rx: 28,
  ry: 8,
  rot: -0.4,
  box: { x: 270, y: 320, width: 74, height: 44 },
  swayX: 3,
  swayY: 2,
  rateX: 0.8,
  rateY: 0.6,
} as const;
const DIM = { base: 0.1, depth: 0.5 } as const;
const SEED = 11;

/** Bakes the flipper into a full-size transparent layer (only its box is used). */
export function bakeFlipper(palette: HubPalette): HTMLCanvasElement {
  const { canvas, ctx } = hubCanvas(HUB_NATIVE.width, HUB_NATIVE.height);
  const { box } = FLIPPER;
  const mask = Mask.draw(box.x, box.y, box.width, box.height, (c) => {
    c.beginPath();
    c.ellipse(FLIPPER.cx, FLIPPER.cy, FLIPPER.rx, FLIPPER.ry, FLIPPER.rot, 0, Math.PI * 2);
    c.fill();
  });
  const style: ShadeStyle = { ramp: submergedRamp(palette), light: { dx: -1, dy: -1 }, litDepth: 3, shadeDepth: 7, grain: 0.1, seed: SEED };
  shadeMask(ctx, mask, style);
  hazeBox(ctx, box.x, box.y, box.width, box.height, palette.water[2], (_x, y) => DIM.base + depthOf(y) * DIM.depth);
  return canvas;
}

/** Draws the flipper layer shifted by a slow, small drift. */
export function drawFlipper(ctx: CanvasRenderingContext2D, layer: HTMLCanvasElement, time: number): void {
  const { box, swayX, swayY, rateX, rateY } = FLIPPER;
  const dx = Math.round(Math.sin(time * rateX) * swayX);
  const dy = Math.round(Math.sin(time * rateY + 1) * swayY);
  ctx.drawImage(layer, box.x, box.y, box.width, box.height, box.x + dx, box.y + dy, box.width, box.height);
}
