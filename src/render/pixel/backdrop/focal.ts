// The focal landmark of each motif, painted in design space (640 x 360, ground at y = 202).
import { Motif } from '../../../core/content/world';
import type { Rgb } from '../../../utils/color';
import { facets, jag, polygon, strands, type Light, type Pt, type Rand } from './shapes';
import { BLACK_RGB, css, mixRgb, type ZoneColors } from './zone';

export const GROUND = 202;
export const CENTER_X = 330;
export const LIGHT_AT: Light = { x: CENTER_X, y: 70, radius: 170 };

/** A flickering light the scene animates on top of the quantised backdrop (design coordinates). */
export interface LampPoint {
  readonly x: number;
  readonly y: number;
  readonly phase: number;
}

export type FocalPainter = (ctx: CanvasRenderingContext2D, z: ZoneColors, rand: Rand, lamps: LampPoint[]) => void;

function lamp(ctx: CanvasRenderingContext2D, lamps: LampPoint[], x: number, y: number, rand: Rand): void {
  const p = ctx.getTransform().transformPoint(new DOMPoint(x, y));
  lamps.push({ x: p.x, y: p.y, phase: rand() * Math.PI * 2 });
}

function island(ctx: CanvasRenderingContext2D, z: ZoneColors, rand: Rand, half: number): void {
  const pts: Pt[] = [
    [-half, 8],
    [-half * 0.55, -12],
    [-half * 0.2, -20],
    [half * 0.2, -22],
    [half * 0.6, -10],
    [half, 8],
  ];
  facets(ctx, jag(pts, 5, rand), { dark: z.rock, lit: z.rockLit, fog: z.fog, fogT: 0.35, count: 90 }, { x: -20, y: -60, radius: 90 }, rand);
}

function block(ctx: CanvasRenderingContext2D, z: ZoneColors, x: number, y: number, w: number, h: number): void {
  const lit = mixRgb(z.tower, z.light, 0.35);
  const dark = mixRgb(z.tower, BLACK_RGB, 0.4);
  ctx.fillStyle = css(z.tower);
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = css(lit);
  ctx.fillRect(x, y, 2, h);
  ctx.fillStyle = css(dark);
  ctx.fillRect(x + w - 3, y, 3, h);
  for (let row = y + 5; row < y + h; row += 6) ctx.fillRect(x, row, w, 1);
}

const tower: FocalPainter = (ctx, z, rand, lamps) => {
  ctx.save();
  ctx.translate(CENTER_X, GROUND - 10);
  ctx.rotate(0.05);
  island(ctx, z, rand, 70);
  block(ctx, z, -22, -110, 44, 92);
  block(ctx, z, -16, -150, 32, 42);
  const dark = mixRgb(z.tower, BLACK_RGB, 0.4);
  ctx.fillStyle = css(dark);
  polygon(ctx, [
    [-18, -150],
    [-2, -186],
    [4, -176],
    [9, -180],
    [18, -150],
  ]);
  ctx.fill();
  ctx.fillStyle = css(mixRgb(dark, BLACK_RGB, 0.5));
  ctx.fillRect(-9, -142, 18, 20);
  ctx.fillStyle = css(mixRgb(z.warm, z.tower, 0.45));
  ctx.beginPath();
  ctx.ellipse(0, -131, 6, 7, 0, Math.PI, 0);
  ctx.fill();
  for (const [x, y] of [
    [-13, -96],
    [5, -96],
    [-13, -74],
    [5, -74],
    [-13, -52],
    [5, -52],
    [-4, -34],
  ] as const) {
    ctx.fillStyle = css(mixRgb(dark, BLACK_RGB, 0.5));
    ctx.fillRect(x, y, 7, 11);
    if (rand() < 0.75) lamp(ctx, lamps, x + 2, y + 3, rand);
  }
  ctx.restore();
};

const columns: FocalPainter = (ctx, z, rand, lamps) => {
  tower(ctx, z, rand, lamps);
  for (const cx of [176, 206, 470]) {
    const h = 60 + rand() * 50;
    const c = mixRgb(z.tower, z.fog, 0.25);
    ctx.fillStyle = css(c);
    ctx.fillRect(cx, GROUND - h, 12, h);
    ctx.fillStyle = css(mixRgb(c, z.light, 0.3));
    ctx.fillRect(cx, GROUND - h, 2, h);
    ctx.fillRect(cx - 3, GROUND - h - 4, 18, 4);
  }
};

const spires: FocalPainter = (ctx, z, rand, lamps) => {
  for (const [x, w, h] of [
    [CENTER_X - 60, 22, 150],
    [CENTER_X, 30, 190],
    [CENTER_X + 55, 20, 130],
  ] as const) {
    const pts: Pt[] = [
      [x - w, GROUND],
      [x - w * 0.4, GROUND - h * 0.7],
      [x, GROUND - h],
      [x + w * 0.4, GROUND - h * 0.65],
      [x + w, GROUND],
    ];
    facets(ctx, jag(pts, 4, rand), { dark: z.tower, lit: z.rockLit, fog: z.fog, fogT: 0.25, count: 60 }, LIGHT_AT, rand);
    for (let i = 0; i < 4; i++) lamp(ctx, lamps, x - 3 + rand() * 6, GROUND - h * (0.2 + rand() * 0.5), rand);
  }
};

const vents: FocalPainter = (ctx, z, rand, lamps) => {
  for (const [x, h] of [
    [CENTER_X - 40, 90],
    [CENTER_X + 20, 130],
    [CENTER_X + 70, 70],
  ] as const) {
    facets(ctx, jag([[x - 14, GROUND], [x - 6, GROUND - h], [x + 6, GROUND - h], [x + 14, GROUND]], 4, rand), { dark: z.rock, lit: z.warm, fog: z.fog, fogT: 0.15, count: 40 }, { x, y: GROUND - h, radius: 60 }, rand);
    const plume = ctx.createRadialGradient(x, GROUND - h - 30, 2, x, GROUND - h - 30, 40);
    plume.addColorStop(0, css(mixRgb(z.warm, z.light, 0.3)));
    plume.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = plume;
    ctx.fillRect(x - 40, GROUND - h - 80, 80, 90);
    lamp(ctx, lamps, x, GROUND - h - 2, rand);
  }
};

const shards = (color: (z: ZoneColors) => Rgb): FocalPainter => (ctx, z, rand) => {
  for (let i = 0; i < 9; i++) {
    const x = CENTER_X - 90 + i * 22 + rand() * 10;
    const h = 40 + rand() * 120;
    const lean = (rand() - 0.5) * 30;
    ctx.fillStyle = css(mixRgb(color(z), z.fog, 0.2 + rand() * 0.3));
    polygon(ctx, [
      [x - 8, GROUND],
      [x + lean, GROUND - h],
      [x + 8, GROUND],
    ]);
    ctx.fill();
    ctx.fillStyle = css(mixRgb(color(z), z.light, 0.5));
    polygon(ctx, [
      [x - 8, GROUND],
      [x + lean, GROUND - h],
      [x - 3, GROUND],
    ]);
    ctx.fill();
  }
};

function branch(ctx: CanvasRenderingContext2D, x: number, y: number, angle: number, len: number, depth: number, rand: Rand): void {
  if (depth === 0 || len < 4) return;
  const x2 = x + Math.cos(angle) * len;
  const y2 = y + Math.sin(angle) * len;
  ctx.lineWidth = depth;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  for (const turn of [-0.45, 0.4]) branch(ctx, x2, y2, angle + turn + (rand() - 0.5) * 0.3, len * 0.72, depth - 1, rand);
}

const coral: FocalPainter = (ctx, z, rand) => {
  island(ctx, z, rand, 90);
  for (const [x, color] of [
    [CENTER_X - 40, z.warm],
    [CENTER_X + 10, z.accent],
    [CENTER_X + 55, mixRgb(z.warm, z.accent, 0.5)],
  ] as const) {
    ctx.strokeStyle = css(mixRgb(color, z.fog, 0.3));
    branch(ctx, x, GROUND - 12, -Math.PI / 2, 34, 5, rand);
  }
};

const ribs: FocalPainter = (ctx, z, rand) => {
  ctx.strokeStyle = css(mixRgb(z.light, z.fog, 0.4));
  for (let i = 0; i < 7; i++) {
    const x = CENTER_X - 90 + i * 30;
    const h = 120 - Math.abs(i - 3) * 18;
    ctx.lineWidth = 5 - Math.abs(i - 3) * 0.6;
    ctx.beginPath();
    ctx.moveTo(x, GROUND);
    ctx.quadraticCurveTo(x - 30, GROUND - h, x + 10 + rand() * 6, GROUND - h - 10);
    ctx.stroke();
  }
};

const ship: FocalPainter = (ctx, z, rand, lamps) => {
  ctx.save();
  ctx.translate(CENTER_X, GROUND - 20);
  ctx.rotate(-0.12);
  facets(ctx, jag([[-90, 0], [-70, -40], [80, -45], [100, -10], [70, 10]], 3, rand), { dark: z.tower, lit: z.rockLit, fog: z.fog, fogT: 0.3, count: 80 }, { x: 0, y: -80, radius: 120 }, rand);
  ctx.fillStyle = css(mixRgb(z.tower, BLACK_RGB, 0.3));
  for (const [x, h] of [
    [-30, 120],
    [30, 95],
  ] as const) {
    ctx.fillRect(x, -40 - h, 4, h);
    ctx.fillRect(x - 18, -40 - h * 0.7, 40, 3);
  }
  for (let i = 0; i < 5; i++) lamp(ctx, lamps, -60 + i * 28, -26, rand);
  ctx.restore();
};

const jellies: FocalPainter = (ctx, z, rand, lamps) => {
  for (let i = 0; i < 6; i++) {
    const x = CENTER_X - 110 + rand() * 220;
    const y = 50 + rand() * 120;
    const r = 8 + rand() * 18;
    ctx.fillStyle = css(mixRgb(z.accent, z.fog, 0.4));
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.7, 0, Math.PI, 0);
    ctx.fill();
    strands(ctx, x - r * 0.6, x + r * 0.6, y + r * 1.6, 4, mixRgb(z.accent, z.fog, 0.6), rand);
    lamp(ctx, lamps, x, y - r * 0.3, rand);
  }
};

const pyramid: FocalPainter = (ctx, z, rand, lamps) => {
  for (let step = 0; step < 7; step++) {
    const w = 150 - step * 20;
    ctx.fillStyle = css(mixRgb(z.tower, z.rockLit, step * 0.06));
    ctx.fillRect(CENTER_X - w / 2, GROUND - (step + 1) * 18, w, 18);
    ctx.fillStyle = css(mixRgb(z.tower, z.light, 0.3));
    ctx.fillRect(CENTER_X - w / 2, GROUND - (step + 1) * 18, w, 1);
  }
  lamp(ctx, lamps, CENTER_X - 1, GROUND - 7 * 18 - 4, rand);
};

const tentacles: FocalPainter = (ctx, z, rand) => {
  for (const [x, dir] of [
    [CENTER_X - 50, 1],
    [CENTER_X + 40, -1],
    [CENTER_X + 5, 1],
  ] as const) {
    ctx.strokeStyle = css(mixRgb(z.tower, z.accent, 0.25));
    for (let w = 14; w > 2; w -= 3) {
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(x, GROUND + 10);
      ctx.bezierCurveTo(x + dir * 40, GROUND - 80, x - dir * 50, GROUND - 120, x + dir * (20 + rand() * 20), GROUND - 160 - w * 2);
      ctx.stroke();
    }
  }
};

const kelpForest: FocalPainter = (ctx, z, rand) => {
  strands(ctx, CENTER_X - 140, CENTER_X + 150, GROUND, 26, mixRgb(z.moss, z.fog, 0.55), rand);
};

export const FOCAL: Record<Motif, FocalPainter> = {
  [Motif.Ruins]: columns,
  [Motif.Kelp]: kelpForest,
  [Motif.Spires]: spires,
  [Motif.Vents]: vents,
  [Motif.Ice]: shards((z) => z.light),
  [Motif.Coral]: coral,
  [Motif.Bones]: ribs,
  [Motif.Ship]: ship,
  [Motif.Jelly]: jellies,
  [Motif.Pyramid]: pyramid,
  [Motif.Tentacle]: tentacles,
};
