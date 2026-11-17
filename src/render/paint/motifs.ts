// World background motifs, ported from the worlds mockup. Shapes are authored in a 320 x 180 design space.
import { Motif } from '../../core/content/world';

export const DESIGN_W = 320;
export const DESIGN_H = 180;

export type Shape =
  | { kind: 'stroke'; d: string; width: number; color: string }
  | { kind: 'fill'; d: string; color: string; glow?: boolean };

type Rand = () => number;
type MotifFn = (r: Rand, c: string, a: string) => Shape[];

const stroke = (d: string, color: string, width: number): Shape => ({ kind: 'stroke', d, width, color });
const fill = (d: string, color: string, glow = false): Shape => ({ kind: 'fill', d, color, glow });
const rep = (n: number, f: (i: number) => Shape[]): Shape[] => Array.from({ length: n }, (_, i) => f(i)).flat();
const poly = (points: Array<[number, number]>): string => `M${points.map(([x, y]) => `${x},${y}`).join(' L')} Z`;
const rect = (x: number, y: number, w: number, h: number): string => poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]]);
const circle = (x: number, y: number, r: number): string => `M${x - r},${y} a${r},${r} 0 1 0 ${2 * r},0 a${r},${r} 0 1 0 ${-2 * r},0`;

export const MOTIFS: Record<Motif, MotifFn> = {
  [Motif.Kelp]: (r, c) =>
    rep(10, () => {
      const x = r() * 320;
      const h = 60 + r() * 110;
      return [stroke(`M${x},184 q${24 * r() - 12},${-h / 2} 0,${-h / 2} t${14 * r() - 7},${-h / 2}`, c, 4 + r() * 8)];
    }),
  [Motif.Ruins]: (r, c) =>
    rep(6, (i) => {
      const x = 18 + i * 52 + r() * 14;
      const h = 45 + r() * 85;
      return [fill(rect(x, 180 - h, 15, h), c), fill(rect(x - 5, 174 - h, 25, 7), c)];
    }),
  [Motif.Vents]: (r, c, a) =>
    rep(5, (i) => {
      const x = 16 + i * 62 + r() * 20;
      const h = 40 + r() * 70;
      const w = 18 + r() * 14;
      return [fill(poly([[x, 180], [x + w * 0.3, 180 - h], [x + w * 0.7, 180 - h], [x + w, 180]]), c), fill(circle(x + w / 2, 172 - h, 7 + r() * 7), a, true)];
    }),
  [Motif.Ice]: (r, c) =>
    rep(13, (i) => {
      const x = i * 26 + r() * 10 - 8;
      const h = 20 + r() * 75;
      return [fill(poly([[x, 0], [x + 28, 0], [x + 14, h]]), c)];
    }),
  [Motif.Coral]: (r, c, a) =>
    rep(7, (i) => {
      const x = 15 + i * 46 + r() * 16;
      const h = 30 + r() * 60;
      return [stroke(`M${x},182 v${-h} M${x},${180 - h * 0.5} l-14,${-h * 0.4} M${x},${180 - h * 0.7} l13,${-h * 0.35}`, c, 7), fill(circle(x, 180 - h, 5), a, true)];
    }),
  [Motif.Spires]: (r, c) =>
    rep(9, (i) => {
      const x = i * 38 + r() * 12 - 6;
      const h = 50 + r() * 105;
      const w = 14 + r() * 16;
      return [fill(poly([[x, 180], [x, 180 - h * 0.7], [x + w / 2, 180 - h], [x + w, 180 - h * 0.7], [x + w, 180]]), c)];
    }),
  [Motif.Ship]: (r, c) => [
    fill(poly([[70, 136], [250, 98], [235, 146], [105, 174]]), c),
    stroke('M118,128 L101,48 M168,118 L149,30 M213,108 L197,42 M106,66 L135,60 M152,48 L186,41', c, 5),
    ...rep(3, (i) => [fill(poly([[10 + i * 120, 180], [30 + i * 120, 150 - r() * 30], [70 + i * 120, 180]]), c)]),
  ],
  [Motif.Bones]: (_r, c) =>
    rep(9, (i) => {
      const x = 36 + i * 30;
      const h = 45 + Math.sin((i / 8) * Math.PI) * 70;
      return [stroke(`M${x},182 Q${x - 20},${180 - h} ${x + 16},${176 - h}`, c, 6)];
    }),
  [Motif.Jelly]: (r, c, a) => [
    ...rep(7, () => {
      const x = 25 + r() * 270;
      const y = 35 + r() * 95;
      const s = 8 + r() * 14;
      return [fill(`M${x - s},${y} a${s},${s} 0 0 1 ${2 * s},0 z`, a, true), stroke(`M${x - s / 2},${y} v${s * 2} M${x},${y} v${s * 2.6} M${x + s / 2},${y} v${s * 2}`, a, 1.5)];
    }),
    ...rep(5, (i) => [fill(poly([[i * 70, 180], [30 + i * 70, 160 - r() * 20], [80 + i * 70, 180]]), c)]),
  ],
  [Motif.Pyramid]: (_r, c, a) => [
    fill(poly([[80, 180], [102, 150], [126, 150], [138, 120], [158, 120], [168, 90], [202, 90], [212, 120], [232, 120], [244, 150], [268, 150], [290, 180]]), c),
    stroke('M60,0 L80,45 L66,50 L96,112', a, 3),
    stroke('M262,0 L246,40 L262,46 L238,90', a, 2),
  ],
  [Motif.Tentacle]: (r, c) =>
    rep(6, (i) => {
      const x = 20 + i * 56 + r() * 20;
      const h = 70 + r() * 95;
      return [stroke(`M${x},188 C${x - 40},${180 - h * 0.4} ${x + 50},${180 - h * 0.7} ${x + 10 * r()},${180 - h}`, c, 9 + r() * 9)];
    }),
};
