// Profile-view dragon and serpent heads for boss painters: wedge skull, brow ridge, small set-back eye, hinged jaw with
// teeth, nostril and swept horns. Seen from the side, heads read as predators instead of round cartoon faces.
import { Mask } from '../hub/kit';
import type { Point } from '../layout';
import { polyMaskBox, ribbonMask, ribbonSamples, taper, volumePart, type Hide } from './anatomy';
import { scaleRows, smoothPath, type Frame } from './shapes';
import type { Ctx2D } from './types';

/** Where and how a head is drawn (design-space units: the 640 x 360 frame). */
export interface HeadSpec {
  /** Back of the skull, where the neck joins. */
  readonly x: number;
  readonly y: number;
  /** Skull length (back to snout tip) and height. */
  readonly length: number;
  readonly height: number;
  /** 1 faces right, -1 faces left. */
  readonly facing: 1 | -1;
  /** Snout tilt in radians (positive points the snout down). */
  readonly tilt: number;
  /** Jaw opening 0 (shut) to 1 (gaping). */
  readonly open: number;
  /** Horns: start along the skull (0..1), length relative to the skull, sweep angle up from straight back (radians). */
  readonly horns: ReadonlyArray<{ readonly at: number; readonly length: number; readonly lift: number; readonly root: number }>;
  /** Scale cell size in pixels (0 = none). */
  readonly scale: number;
}

/** Colours a head needs beyond its hide. */
export interface HeadInk {
  readonly hide: Hide;
  readonly horn: Hide;
  readonly mouth: string;
  readonly tooth: string;
  readonly scaleDark: string;
  readonly scaleLight: string;
}

/** Design-space eye centre and size, for the glow layer. */
export interface HeadEye {
  readonly x: number;
  readonly y: number;
  readonly rx: number;
  readonly ry: number;
}

type Local = readonly [number, number];

const SKULL: readonly Local[] = [
  [0, 0.12], [0.03, -0.3], [0.16, -0.5], [0.34, -0.47], [0.5, -0.36], [0.72, -0.28], [0.9, -0.22], [1, -0.08], [0.99, 0.06],
  [0.6, 0.1], [0.3, 0.14], [0.12, 0.32], [0.02, 0.3],
];
const JAW: readonly Local[] = [[0, -0.04], [0.42, -0.02], [0.72, 0.0], [0.7, 0.1], [0.4, 0.2], [0.05, 0.24]];
const HINGE: Local = [0.24, 0.14];
const MAX_JAW = 0.55;
const BROW: readonly Local[] = [[0.24, -0.44], [0.4, -0.42], [0.56, -0.32]];
const EYE: Local = [0.42, -0.25];
const NOSTRIL: Local = [0.9, -0.13];

/** Maps head-local (u along the snout, v down, both in skull units) to design space. */
function placer(spec: HeadSpec): (u: number, v: number) => [number, number] {
  const cos = Math.cos(spec.tilt);
  const sin = Math.sin(spec.tilt);
  return (u, v) => {
    const lu = u * spec.length;
    const lv = v * spec.height;
    return [spec.x + spec.facing * (lu * cos - lv * sin), spec.y + lu * sin + lv * cos];
  };
}

function jawPoint(spec: HeadSpec, place: (u: number, v: number) => [number, number], [u, v]: Local): [number, number] {
  const angle = spec.open * MAX_JAW;
  const du = u * Math.cos(angle) - v * (spec.height / spec.length) * Math.sin(angle);
  const dv = (u * (spec.length / spec.height)) * Math.sin(angle) + v * Math.cos(angle);
  return place(HINGE[0] + du, HINGE[1] + dv);
}

function teeth(ctx: Ctx2D, F: Frame, from: [number, number], to: [number, number], size: number, down: boolean, colour: string): void {
  const count = Math.max(2, Math.floor(Math.hypot(to[0] - from[0], to[1] - from[1]) / (size * 1.6)));
  ctx.fillStyle = colour;
  for (let i = 1; i < count; i++) {
    const t = i / count;
    const p = F.p(from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t);
    const h = Math.max(1, Math.round(F.r(size * (0.6 + 0.4 * Math.sin(i * 2.1) ** 2))));
    for (let k = 0; k < h; k++) {
      const half = Math.floor((h - k) / 2.5);
      ctx.fillRect(Math.round(p.x) - half, Math.round(p.y) + (down ? k : -k), half * 2 + 1, 1);
    }
  }
}

function paintMouth(ctx: Ctx2D, F: Frame, width: number, height: number, spec: HeadSpec, ink: HeadInk): void {
  const place = placer(spec);
  if (spec.open <= 0.05) return;
  const gape: Point[] = F.path([place(0.3, 0.12), place(0.97, 0.06), jawPoint(spec, place, [0.72, 0.0]), jawPoint(spec, place, [0.05, -0.04])]);
  const mouth = polyMaskBox(gape, width, height);
  ctx.fillStyle = ink.mouth;
  mouth.each((x, y) => ctx.fillRect(x, y, 1, 1));
  const tooth = spec.height * 0.09;
  teeth(ctx, F, place(0.34, 0.12), place(0.95, 0.07), tooth, true, ink.tooth);
  teeth(ctx, F, jawPoint(spec, place, [0.08, -0.04]), jawPoint(spec, place, [0.68, -0.01]), tooth, false, ink.tooth);
}

function paintHorns(ctx: Ctx2D, F: Frame, width: number, height: number, spec: HeadSpec, ink: HeadInk): void {
  const place = placer(spec);
  for (const horn of spec.horns) {
    const base = place(horn.at, -0.42);
    const reach = horn.length;
    const spine: Array<[number, number]> = [
      base,
      place(horn.at - reach * 0.45, -0.42 - reach * Math.sin(horn.lift) * 0.9 * (spec.length / spec.height)),
      place(horn.at - reach, -0.3 - reach * Math.sin(horn.lift) * 1.2 * (spec.length / spec.height)),
    ];
    const samples = ribbonSamples(smoothPath(F.path(spine)), taper(F.r(spec.height * horn.root), F.r(1.5), 0.2));
    volumePart(ctx, ribbonMask(samples, width, height), ink.horn);
  }
}

/** Paints the head (horns behind, skull, jaw, mouth, brow, nostril) and returns its eye for the glow layer. */
export function paintHead(ctx: Ctx2D, F: Frame, width: number, height: number, spec: HeadSpec, ink: HeadInk): HeadEye {
  const place = placer(spec);
  paintHorns(ctx, F, width, height, spec, ink);
  const jaw = polyMaskBox(smoothPath(F.path(JAW.map((p) => jawPoint(spec, place, p)))), width, height);
  volumePart(ctx, jaw, { ...ink.hide, roundness: F.r(spec.height * 0.12) });
  paintMouth(ctx, F, width, height, spec, ink);
  const skull = polyMaskBox(smoothPath(F.path(SKULL.map(([u, v]) => place(u, v)))), width, height);
  volumePart(ctx, skull, { ...ink.hide, roundness: F.r(spec.height * 0.28) });
  if (spec.scale > 0) scaleRows(ctx, skull, Math.max(3, Math.round(F.r(spec.scale))), ink.scaleDark, ink.scaleLight);
  const brow = ribbonSamples(smoothPath(F.path(BROW.map(([u, v]) => place(u, v)))), taper(F.r(spec.height * 0.16), F.r(spec.height * 0.06), 0.4));
  volumePart(ctx, ribbonMask(brow, width, height), { ...ink.hide, roundness: F.r(4) });
  const eye = headEye(spec);
  const er = { rx: eye.rx, ry: eye.ry };
  const socket = F.p(eye.x, eye.y);
  const pit = Mask.draw(0, 0, width, height, (g) => {
    g.beginPath();
    g.ellipse(socket.x, socket.y, F.r(er.rx + 2), F.r(er.ry + 2), spec.tilt * spec.facing, 0, Math.PI * 2);
    g.fill();
  });
  ctx.fillStyle = ink.hide.outline;
  pit.each((x, y) => ctx.fillRect(x, y, 1, 1));
  const nose = F.p(...place(NOSTRIL[0], NOSTRIL[1]));
  ctx.fillRect(Math.round(nose.x), Math.round(nose.y), Math.max(2, Math.round(F.r(3))), Math.max(1, Math.round(F.r(1.5))));
  return eye;
}

/** Where a head's eye sits (design space), without painting anything. */
export function headEye(spec: HeadSpec): HeadEye {
  const [x, y] = placer(spec)(EYE[0], EYE[1]);
  return { x, y, rx: spec.length * 0.055, ry: spec.height * 0.07 };
}

/** A slit-pupil half-lidded eye glow for a head (draw on the glow layer). */
export function headEyeGlow(ctx: Ctx2D, F: Frame, eye: HeadEye, ramp: readonly [string, string, string]): void {
  const c = F.p(eye.x, eye.y);
  const rx = Math.max(2, F.r(eye.rx));
  const ry = Math.max(2, F.r(eye.ry));
  for (let y = Math.floor(c.y - ry); y <= c.y + ry; y++) {
    for (let x = Math.floor(c.x - rx); x <= c.x + rx; x++) {
      const d = ((x - c.x) / rx) ** 2 + ((y - c.y) / ry) ** 2;
      if (d > 1 || y < c.y - ry * 0.3 || Math.abs(x - c.x) < Math.max(1, rx * 0.12)) continue;
      ctx.fillStyle = d < 0.25 ? ramp[2] : d < 0.6 ? ramp[1] : ramp[0];
      ctx.fillRect(x, y, 1, 1);
    }
  }
}
