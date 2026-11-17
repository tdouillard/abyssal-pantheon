// Procedural painted backdrops: far, mid and near parallax layers built only from a world's palette tokens.
import type { WorldDef } from '../../core/content/world';
import { hashString, makeCanvas, mix, paintRng, rgba } from '../color';
import { DESIGN_H, DESIGN_W, MOTIFS, type Shape } from './motifs';

export interface BackdropLayers {
  far: HTMLCanvasElement;
  mid: HTMLCanvasElement;
  near: HTMLCanvasElement;
}

export interface BackdropOptions {
  width: number;
  height: number;
  /** Visible brush strokes and rough edges (off on low quality). */
  brushwork: boolean;
}

const SHAFTS = 5;
const BOKEH = 9;
const STROKES_PER_MEGAPIXEL = 1800;
const ROUGH_PASSES = 3;

function drawShapes(ctx: CanvasRenderingContext2D, shapes: Shape[], sx: number, sy: number, rough: number, rand: () => number): void {
  const passes = rough > 0 ? ROUGH_PASSES : 1;
  for (let pass = 0; pass < passes; pass++) {
    const last = pass === passes - 1;
    ctx.save();
    ctx.globalAlpha = last ? 0.9 : 0.35;
    ctx.translate(last ? 0 : (rand() - 0.5) * rough, last ? 0 : (rand() - 0.5) * rough);
    ctx.scale(sx, sy);
    for (const shape of shapes) {
      const path = new Path2D(shape.d);
      if (shape.kind === 'stroke') {
        ctx.strokeStyle = shape.color;
        ctx.lineWidth = shape.width * (last ? 1 : 1.25);
        ctx.lineCap = 'round';
        ctx.stroke(path);
      } else {
        ctx.shadowColor = shape.glow ? shape.color : 'transparent';
        ctx.shadowBlur = shape.glow ? 18 : 0;
        ctx.fillStyle = shape.color;
        ctx.fill(path);
      }
    }
    ctx.restore();
  }
}

/** Short semi-transparent dabs that read as visible brush strokes and canvas texture. */
function brushStrokes(ctx: CanvasRenderingContext2D, colors: string[], rand: () => number, alpha: number): void {
  const { width, height } = ctx.canvas;
  const count = Math.round(((width * height) / 1e6) * STROKES_PER_MEGAPIXEL);
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < count; i++) {
    const x = rand() * width;
    const y = rand() * height;
    const len = 10 + rand() * 38;
    const angle = -0.5 + rand() * 0.6;
    ctx.strokeStyle = rgba(colors[i % colors.length] ?? '#000000', alpha * (0.3 + rand() * 0.7));
    ctx.lineWidth = 2 + rand() * 6;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + len * 0.5, y + (rand() - 0.5) * 8, x + Math.cos(angle) * len, y + Math.sin(angle) * len);
    ctx.stroke();
  }
  ctx.restore();
}

function paintFar(world: WorldDef, opts: BackdropOptions, rand: () => number): HTMLCanvasElement {
  const { top, mid, base, accentA } = world.palette;
  const { canvas, ctx } = makeCanvas(opts.width, opts.height);
  const gradient = ctx.createLinearGradient(0, 0, 0, opts.height);
  gradient.addColorStop(0, top);
  gradient.addColorStop(0.5, mid);
  gradient.addColorStop(1, base);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, opts.width, opts.height);
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.filter = 'blur(14px)';
  for (let i = 0; i < SHAFTS; i++) {
    const x = (0.1 + rand() * 0.8) * opts.width;
    const shaft = ctx.createLinearGradient(0, 0, 0, opts.height * 0.9);
    shaft.addColorStop(0, rgba(mix(top, '#ffffff', 0.4), 0.28 * (1 - world.depth * 0.6)));
    shaft.addColorStop(1, rgba(top, 0));
    ctx.fillStyle = shaft;
    ctx.beginPath();
    ctx.moveTo(x, -10);
    ctx.lineTo(x + opts.width * 0.05, -10);
    ctx.lineTo(x - opts.width * 0.08, opts.height * 0.9);
    ctx.lineTo(x - opts.width * 0.25, opts.height * 0.9);
    ctx.fill();
  }
  ctx.restore();
  const sx = (opts.width / DESIGN_W) * 1.08;
  const sy = opts.height / DESIGN_H;
  ctx.save();
  ctx.filter = opts.brushwork ? 'blur(2px)' : 'none';
  ctx.globalAlpha = 0.55;
  ctx.translate(-opts.width * 0.04, -opts.height * 0.09);
  drawShapes(ctx, MOTIFS[world.motif](rand, mix(mid, top, 0.25), accentA), sx, sy, 0, rand);
  ctx.restore();
  if (opts.brushwork) brushStrokes(ctx, [top, mid, base], rand, 0.08);
  return canvas;
}

function paintMid(world: WorldDef, opts: BackdropOptions, rand: () => number): HTMLCanvasElement {
  const { base, mid, accentA } = world.palette;
  const { canvas, ctx } = makeCanvas(opts.width, opts.height);
  drawShapes(ctx, MOTIFS[world.motif](rand, base, accentA), opts.width / DESIGN_W, opts.height / DESIGN_H, opts.brushwork ? 6 : 0, rand);
  // Depth haze over the floor so the board reads against the scenery.
  const haze = ctx.createLinearGradient(0, opts.height * 0.35, 0, opts.height);
  haze.addColorStop(0, rgba(base, 0));
  haze.addColorStop(0.45, rgba(base, 0.55 + world.depth * 0.25));
  haze.addColorStop(1, rgba(base, 0.85));
  ctx.fillStyle = haze;
  ctx.fillRect(0, 0, opts.width, opts.height);
  if (opts.brushwork) brushStrokes(ctx, [mid, base], rand, 0.06);
  return canvas;
}

function paintNear(world: WorldDef, opts: BackdropOptions, rand: () => number): HTMLCanvasElement {
  const { accentA, accentB, base } = world.palette;
  const { canvas, ctx } = makeCanvas(opts.width, opts.height);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < BOKEH; i++) {
    const x = rand() * opts.width;
    const y = (0.25 + rand() * 0.75) * opts.height;
    const r = (0.02 + rand() * 0.04) * opts.width;
    const glow = ctx.createRadialGradient(x, y, 0, x, y, r);
    glow.addColorStop(0, rgba(i % 2 ? accentA : accentB, 0.35));
    glow.addColorStop(1, rgba(i % 2 ? accentA : accentB, 0));
    ctx.fillStyle = glow;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  ctx.restore();
  // Dark painted framing in the bottom corners.
  ctx.fillStyle = rgba(mix(base, '#000000', 0.5), 0.85);
  for (const side of [0, 1]) {
    const x0 = side * opts.width;
    const dir = side ? -1 : 1;
    ctx.beginPath();
    ctx.moveTo(x0, opts.height);
    ctx.quadraticCurveTo(x0 + dir * opts.width * 0.12, opts.height * 0.82, x0 + dir * opts.width * 0.03, opts.height * 0.55);
    ctx.lineTo(x0, opts.height * 0.5);
    ctx.fill();
  }
  return canvas;
}

/** Paints the three parallax layers of a world. Deterministic per world id. */
export function paintBackdrop(world: WorldDef, opts: BackdropOptions): BackdropLayers {
  const rand = paintRng(hashString(world.id));
  return { far: paintFar(world, opts, rand), mid: paintMid(world, opts, rand), near: paintNear(world, opts, rand) };
}
