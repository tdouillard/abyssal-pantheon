// Small generated textures for effects: ink splats, brush smears, soft glows and particles.
import { makeCanvas, paintRng, rgba } from '../color';

const WHITE = '#ffffff';

/** A soft round glow, tinted at draw time. */
export function paintGlow(size: number): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(size, size);
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, rgba(WHITE, 1));
  gradient.addColorStop(0.4, rgba(WHITE, 0.45));
  gradient.addColorStop(1, rgba(WHITE, 0));
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  return canvas;
}

/** An irregular ink splat with droplets: the hit effect. */
export function paintInkSplat(size: number, seed: number): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(size, size);
  const rand = paintRng(seed);
  const c = size / 2;
  ctx.fillStyle = WHITE;
  ctx.beginPath();
  const lobes = 11;
  for (let i = 0; i <= lobes; i++) {
    const angle = (i / lobes) * Math.PI * 2;
    const r = size * (0.18 + rand() * 0.16);
    const x = c + Math.cos(angle) * r;
    const y = c + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.quadraticCurveTo(c + Math.cos(angle - 0.3) * r * 1.4, c + Math.sin(angle - 0.3) * r * 1.4, x, y);
  }
  ctx.fill();
  for (let i = 0; i < 7; i++) {
    const angle = rand() * Math.PI * 2;
    const r = size * (0.36 + rand() * 0.1);
    ctx.beginPath();
    ctx.arc(c + Math.cos(angle) * r, c + Math.sin(angle) * r, size * (0.015 + rand() * 0.03), 0, Math.PI * 2);
    ctx.fill();
  }
  return canvas;
}

/** A tapered brush arc: the painted smear frame on melee attacks. */
export function paintSmear(size: number): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(size, size);
  const c = size / 2;
  for (let i = 0; i < 18; i++) {
    const t = i / 17;
    ctx.strokeStyle = rgba(WHITE, 0.15 + 0.85 * Math.sin(t * Math.PI));
    ctx.lineWidth = size * 0.06 * Math.sin(t * Math.PI) + 1;
    ctx.beginPath();
    ctx.arc(c, c, size * 0.38, -1.1 + t * 2.2 - 0.07, -1.1 + t * 2.2 + 0.07);
    ctx.stroke();
  }
  return canvas;
}

/** A marine-snow speck. */
export function paintSpeck(size: number): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(size, size);
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, rgba(WHITE, 0.9));
  gradient.addColorStop(1, rgba(WHITE, 0));
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  return canvas;
}

/** A bubble ring. */
export function paintBubble(size: number): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(size, size);
  ctx.strokeStyle = rgba(WHITE, 0.8);
  ctx.lineWidth = Math.max(1, size * 0.08);
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size * 0.4, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = rgba(WHITE, 0.6);
  ctx.beginPath();
  ctx.arc(size * 0.38, size * 0.36, size * 0.08, 0, Math.PI * 2);
  ctx.fill();
  return canvas;
}
