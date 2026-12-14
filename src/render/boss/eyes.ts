// Half-lidded glowing eyes and their dark sockets, shared by the boss painters (the lid cuts off the top of the eye).
import type { Mask } from '../hub/kit';
import { ellipseMask, fillMask, type Frame } from './shapes';
import type { Ctx2D, Tones3 } from './types';

const SOCKET_LIFT = 7;
const LID_CUT = 0.25;
const CORE = 0.2;
const MID = 0.65;

/** A half-lidded eye in design coordinates: the lid cuts the top quarter, the pupil is a bar. */
export interface Eye {
  readonly x: number;
  readonly y: number;
  readonly rx: number;
  readonly ry: number;
  /** Vertical pupil (slit) when true, horizontal goat bar when false. */
  readonly slit?: boolean;
}

/** Glowing iris: hot core, mid ring, deep edge, with the pupil and the lidded top left unlit. */
export function eyeGlow(ctx: Ctx2D, F: Frame, eye: Eye, ramp: Tones3): void {
  const c = F.p(eye.x, eye.y);
  const rx = F.r(eye.rx);
  const ry = F.r(eye.ry);
  const pupilW = eye.slit ? F.r(2) : rx * 0.7;
  const pupilH = eye.slit ? ry * 0.8 : F.r(2);
  for (let y = Math.floor(c.y - ry); y <= Math.ceil(c.y + ry); y++) {
    for (let x = Math.floor(c.x - rx); x <= Math.ceil(c.x + rx); x++) {
      const d = ((x - c.x) / rx) ** 2 + ((y - c.y) / ry) ** 2;
      const pupil = Math.abs(x - c.x) <= pupilW && Math.abs(y - c.y) <= pupilH;
      if (d > 1 || pupil || y < c.y - ry * LID_CUT) continue;
      ctx.fillStyle = d < CORE ? ramp[2] : d < MID ? ramp[1] : ramp[0];
      ctx.fillRect(x, y, 1, 1);
    }
  }
}

/** The dark socket behind an eye, so the glow sits in a hollow rather than on the hide. */
export function eyeSocket(ctx: Ctx2D, width: number, height: number, F: Frame, eye: Eye, colour: string): void {
  const c = F.p(eye.x, eye.y);
  fillMask(ctx, ellipseMask(width, height, c.x, c.y, F.r(eye.rx + SOCKET_LIFT * 0.5), F.r(eye.ry + SOCKET_LIFT * 0.5)), colour);
}

/** The mask of an eye's outline (used by painters that shade the socket as a volume). */
export function eyeMask(width: number, height: number, F: Frame, eye: Eye): Mask {
  const c = F.p(eye.x, eye.y);
  return ellipseMask(width, height, c.x, c.y, F.r(eye.rx + SOCKET_LIFT), F.r(eye.ry + SOCKET_LIFT));
}
