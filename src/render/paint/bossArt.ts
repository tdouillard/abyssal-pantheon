// Boss key art: a huge backlit silhouette framing the enemy half, so tiny units read against a giant.
import type { BossDef } from '../../core/content/wave';
import { BossId } from '../../data/ids';
import { makeCanvas, mix, paintRng, rgba, hashString } from '../color';

type Painter = (ctx: CanvasRenderingContext2D, w: number, h: number, body: string, accent: string, rand: () => number) => void;

function thickCurve(ctx: CanvasRenderingContext2D, points: Array<[number, number]>, width: number, color: string): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  points.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.stroke();
}

function eyes(ctx: CanvasRenderingContext2D, x: number, y: number, gap: number, r: number, accent: string): void {
  ctx.save();
  ctx.shadowColor = accent;
  ctx.shadowBlur = r * 4;
  ctx.fillStyle = mix(accent, '#ffffff', 0.4);
  [-1, 1].forEach((s) => {
    ctx.beginPath();
    ctx.ellipse(x + s * gap, y, r * 1.6, r * 0.7, s * 0.25, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();
}

const kraken: Painter = (ctx, w, h, body, accent, rand) => {
  for (let i = 0; i < 9; i++) {
    const x0 = w * (0.1 + i * 0.1);
    const pts: Array<[number, number]> = Array.from({ length: 12 }, (_, k) => [x0 + Math.sin(k * 0.7 + i) * w * 0.05 * (1 + rand()), h * (0.95 - k * 0.07)]);
    thickCurve(ctx, pts, w * 0.035 * (1.2 - Math.abs(i - 4) * 0.08), body);
  }
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(w * 0.5, h * 0.3, w * 0.2, h * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();
  eyes(ctx, w * 0.5, h * 0.42, w * 0.08, w * 0.012, accent);
};

const serpent: Painter = (ctx, w, h, body, accent) => {
  for (let ring = 0; ring < 3; ring++) {
    const pts: Array<[number, number]> = Array.from({ length: 40 }, (_, k) => [w * (k / 39), h * (0.55 + ring * 0.12) + Math.sin(k * 0.45 + ring * 2) * h * 0.12]);
    thickCurve(ctx, pts, h * 0.13, mix(body, '#000000', ring * 0.15));
  }
  thickCurve(ctx, [[w * 0.5, h * 0.7], [w * 0.47, h * 0.45], [w * 0.5, h * 0.2]], h * 0.16, body);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(w * 0.5, h * 0.17, w * 0.1, h * 0.13, 0, 0, Math.PI * 2);
  ctx.fill();
  eyes(ctx, w * 0.5, h * 0.17, w * 0.045, w * 0.01, accent);
};

const feathered: Painter = (ctx, w, h, body, accent) => {
  ctx.fillStyle = body;
  for (const side of [-1, 1]) {
    for (let f = 0; f < 14; f++) {
      const angle = -0.2 - f * 0.11;
      const len = w * (0.42 - f * 0.012);
      ctx.save();
      ctx.translate(w * 0.5 + side * w * 0.06, h * 0.35);
      ctx.scale(side, 1);
      ctx.rotate(angle);
      ctx.beginPath();
      ctx.ellipse(len * 0.5, 0, len * 0.5, h * 0.035, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  thickCurve(ctx, [[w * 0.5, h * 0.95], [w * 0.42, h * 0.7], [w * 0.55, h * 0.5], [w * 0.5, h * 0.25]], w * 0.06, body);
  ctx.beginPath();
  ctx.ellipse(w * 0.5, h * 0.2, w * 0.07, h * 0.1, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = w * 0.006;
  ctx.beginPath();
  ctx.moveTo(w * 0.47, h * 0.12);
  ctx.lineTo(w * 0.5, h * 0.02);
  ctx.lineTo(w * 0.53, h * 0.12);
  ctx.stroke();
  eyes(ctx, w * 0.5, h * 0.2, w * 0.03, w * 0.008, accent);
};

const sleeper: Painter = (ctx, w, h, body, accent, rand) => {
  for (let i = 0; i < 12; i++) {
    const x0 = rand() * w;
    const pts: Array<[number, number]> = Array.from({ length: 10 }, (_, k) => [x0 + Math.sin(k + i) * w * 0.06, h * (1 - k * 0.1)]);
    thickCurve(ctx, pts, w * 0.025, body);
  }
  ctx.save();
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(w * 0.5, h * 0.35, w * 0.3, h * 0.25, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowColor = accent;
  ctx.shadowBlur = w * 0.05;
  ctx.fillStyle = mix(accent, '#ffffff', 0.2);
  ctx.beginPath();
  ctx.ellipse(w * 0.5, h * 0.35, w * 0.2, h * 0.08, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#05010a';
  ctx.beginPath();
  ctx.ellipse(w * 0.5, h * 0.35, w * 0.02, h * 0.075, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
};

const PAINTERS: Record<string, Painter> = {
  [BossId.Kraken]: kraken,
  [BossId.Jormungandr]: serpent,
  [BossId.Quetzalcoatl]: feathered,
  [BossId.Sleeper]: sleeper,
};

/** Paints the backlit silhouette. Width and height are the enemy-half area it should cover. */
export function paintBossArt(boss: BossDef, width: number, height: number): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(width, height);
  const back = ctx.createRadialGradient(width / 2, height * 0.35, 0, width / 2, height * 0.35, width * 0.55);
  back.addColorStop(0, rgba(boss.accent, 0.55));
  back.addColorStop(0.5, rgba(boss.accent, 0.12));
  back.addColorStop(1, rgba(boss.accent, 0));
  ctx.fillStyle = back;
  ctx.fillRect(0, 0, width, height);
  const painter = PAINTERS[boss.id] ?? kraken;
  ctx.save();
  ctx.shadowColor = boss.accent;
  ctx.shadowBlur = width * 0.02;
  painter(ctx, width, height, mix(boss.color, '#000000', 0.55), boss.accent, paintRng(hashString(boss.id)));
  ctx.restore();
  return canvas;
}
