// Painted once: the brass rim around the arched window, its riveted curve, the shadow ring and the sill.
import { tone } from './cabinPalette';
import { ARCH_TOP_RY, RIM_SHADOW_W, RIM_W, archInside } from './cabinLayout';
import type { Pixels } from './pixels';
import { CABIN_NATIVE, CABIN_WINDOW } from './types';

const SILL_Y = CABIN_WINDOW.y + CABIN_WINDOW.height;
const SILL_X0 = CABIN_WINDOW.x - RIM_W - 4;
const SILL_X1 = CABIN_WINDOW.x + CABIN_WINDOW.width + RIM_W + 3;
const RIVET_STEP = 22;
const RIVET_ARC_STEPS = 6;
const RIVET_OFFSET = 2;

/** Brass band around the opening: lit on the upper-left, shadowed below and to the right. */
export function paintWindowRim(px: Pixels): void {
  const cx = CABIN_WINDOW.x + CABIN_WINDOW.width / 2;
  px.paint(0, 0, CABIN_NATIVE.width - 1, CABIN_NATIVE.height - 1, (x, y) => {
    if (archInside(x, y, 0)) return null;
    if (archInside(x, y, RIM_W)) {
      const lit = x < cx && y < CABIN_WINDOW.y + ARCH_TOP_RY * 2;
      return tone('brass', lit ? 3 : 2);
    }
    if (archInside(x, y, RIM_W + RIM_SHADOW_W)) return tone('woodDark', 0);
    return null;
  });
  paintRivets(px);
  paintSill(px);
}

/** Rivets along the rim: down both sides and over the rounded top. */
function paintRivets(px: Pixels): void {
  const left = CABIN_WINDOW.x - RIVET_OFFSET;
  const right = CABIN_WINDOW.x + CABIN_WINDOW.width + RIVET_OFFSET;
  const cx = CABIN_WINDOW.x + CABIN_WINDOW.width / 2;
  const cy = CABIN_WINDOW.y + ARCH_TOP_RY;
  const rx = CABIN_WINDOW.width / 2 + RIVET_OFFSET;
  const ry = ARCH_TOP_RY + RIVET_OFFSET;
  for (let y = cy + RIVET_STEP / 2; y < SILL_Y - RIVET_STEP / 2; y += RIVET_STEP) {
    rivet(px, left, y);
    rivet(px, right, y);
  }
  for (let k = 1; k < RIVET_ARC_STEPS; k++) {
    const angle = Math.PI + (k * Math.PI) / RIVET_ARC_STEPS;
    rivet(px, Math.round(cx + rx * Math.cos(angle)), Math.round(cy + ry * Math.sin(angle)));
  }
}

function rivet(px: Pixels, x: number, y: number): void {
  px.fill(x - 1, y - 1, 2, 2, tone('brass', 5));
  px.set(x, y + 1, tone('brassDark', 0));
}

/** The sill under the opening: a brass lip with a dark underside. */
function paintSill(px: Pixels): void {
  px.paint(SILL_X0, SILL_Y, SILL_X1, SILL_Y + 3, (x, y) => {
    if (y === SILL_Y) return tone('brass', x < CABIN_WINDOW.x ? 4 : 3);
    if (y === SILL_Y + 1) return tone('brass', 2);
    if (y === SILL_Y + 2) return tone('brassDark', 1);
    return tone('woodDark', 0);
  });
}
