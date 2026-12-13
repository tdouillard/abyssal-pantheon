// Small harbour extras: coral bushes, a lobster pot, a moored rowboat and a whale-rib arch, each a few dozen pixels of texture.
import { noise } from '../kit';
import type { HubPalette } from '../types';
import type { Spot } from './layout';
import { boneRamp, line, polyMask, rect, rectMask, solid, tone, type Ctx } from './paint';

const NET_CELL = 3;
const COIL_RINGS = 2;
const COIL_STEPS = 12;
const COIL_SPREAD = 3.5;
const OAR_XS: readonly number[] = [360, 362];
const OAR_BASE_Y = 213;
const OAR_LEAN = 6;
const OAR_LENGTH = 30;
const CORAL_BRANCHES = 5;
const CORAL_SPREAD = 1.4;
const CORAL_REACH = 5;
const POT_X = 124;
const POT_Y = 205;
const POT_W = 11;
const POT_H = 9;
const BOAT_X = 184;
const BOAT_Y = 222;
const BOAT_W = 21;
const RIB_X = 85;
const RIB_BASE = 214;
const RIB_SPAN = 3;
const RIB_ARC: readonly (readonly [number, number])[] = [
  [0, 0],
  [1, -5],
  [3, -8],
  [5, -8],
  [7, -5],
  [8, 0],
];

/** A coral bush: a few branching stems rising from a base point, with bright tips. */
export function coralBush(ctx: Ctx, p: HubPalette, base: Spot, seed: number): void {
  for (let b = 0; b < CORAL_BRANCHES; b++) {
    const angle = -Math.PI / 2 + (noise(b, 0, seed) - 0.5) * CORAL_SPREAD * 2;
    const reach = CORAL_REACH + noise(b, 1, seed) * CORAL_REACH;
    const tipX = base.x + Math.cos(angle) * reach;
    const tipY = base.y + Math.sin(angle) * reach;
    line(ctx, base.x, base.y, tipX, tipY, tone(p.coral, 1));
    const midX = base.x + (tipX - base.x) * 0.5;
    const midY = base.y + (tipY - base.y) * 0.5;
    line(ctx, midX, midY, midX + (b % 2 === 0 ? 2 : -2), midY - 2, tone(p.coral, 1));
    rect(ctx, Math.round(tipX), Math.round(tipY), 1, 1, tone(p.coral, 2));
  }
}

/** A round wicker lobster pot with a funnel mouth and a mesh pattern. */
export function lobsterPot(ctx: Ctx, p: HubPalette): void {
  const body = rectMask(POT_X, POT_Y, POT_W, POT_H);
  solid(ctx, body, p.wood, POT_X);
  body.each((x, y) => {
    if ((x + y) % 3 === 0) rect(ctx, x, y, 1, 1, tone(p.wood, 0));
  });
  const funnel = polyMask([
    [POT_X + 2, POT_Y],
    [POT_X + POT_W - 3, POT_Y],
    [POT_X + POT_W / 2, POT_Y - 3],
  ]);
  solid(ctx, funnel, p.wood, POT_X + 1, 0.05);
}

/** A coil of hemp rope lying on the quay: concentric rings of light and dark strands. */
export function ropeCoil(ctx: Ctx, p: HubPalette, at: Spot): void {
  for (let ring = COIL_RINGS; ring >= 1; ring--) {
    for (let k = 0; k < COIL_STEPS; k++) {
      const a = (k * Math.PI * 2) / COIL_STEPS;
      const colour = ring % 2 === 0 ? tone(p.wood, 3) : tone(p.wood, 1);
      rect(ctx, Math.round(at.x + Math.cos(a) * ring * COIL_SPREAD), Math.round(at.y + Math.sin(a) * ring * 0.5), 1, 1, colour);
    }
  }
}

/** Two oars leaning against the wall between the hall tower and the shrine. */
export function oars(ctx: Ctx, p: HubPalette): void {
  for (const x of OAR_XS) {
    line(ctx, x, OAR_BASE_Y, x + OAR_LEAN, OAR_BASE_Y - OAR_LENGTH, tone(p.wood, 2));
    rect(ctx, x + OAR_LEAN - 1, OAR_BASE_Y - OAR_LENGTH - 2, 3, 3, tone(p.wood, 1));
  }
}

/** A small rowboat tied at the foot of the stair, half in the water. */
export function rowboat(ctx: Ctx, p: HubPalette): void {
  const hull = polyMask([
    [BOAT_X, BOAT_Y],
    [BOAT_X + BOAT_W, BOAT_Y],
    [BOAT_X + BOAT_W - 4, BOAT_Y + 7],
    [BOAT_X + 4, BOAT_Y + 7],
  ]);
  solid(ctx, hull, p.wood, BOAT_X);
  rect(ctx, BOAT_X + 2, BOAT_Y, BOAT_W - 4, 1, tone(p.wood, 0));
  rect(ctx, BOAT_X + 2, BOAT_Y + 1, BOAT_W - 4, 1, tone(p.wood, 1));
  line(ctx, BOAT_X + 2, BOAT_Y + 4, BOAT_X - 6, BOAT_Y + 9, tone(p.wood, 2));
  line(ctx, BOAT_X + 1, BOAT_Y + 2, BOAT_X + 1, BOAT_Y - 4, tone(p.wood, 0));
}

/** A strand of kelp hanging down from a beam, swaying a little in its lower half. */
export function kelpStrand(ctx: Ctx, p: HubPalette, x: number, y: number, len: number): void {
  for (let i = 0; i < len; i++) {
    const sway = i > len / 2 ? 1 : 0;
    rect(ctx, x + sway, y + i, 1, 1, tone(p.moss, i < len - 2 ? 1 : 2));
  }
}

/** A fishing net hung from a pole and sagging into a mesh of dark cord with cork floats. */
export function dryingNet(ctx: Ctx, p: HubPalette, pole: Spot, width: number, height: number): void {
  rect(ctx, pole.x, pole.y, 1, height + 2, tone(p.wood, 2));
  const mesh = rectMask(pole.x - width, pole.y + 2, width, height);
  mesh.each((x, y) => {
    const sag = Math.round(Math.sin(((x - mesh.x) / width) * Math.PI) * 2);
    if (((x + y) % NET_CELL === 0 || x % NET_CELL === 0) && y + sag < pole.y + height + 2) rect(ctx, x, y + sag, 1, 1, tone(p.wood, 3));
  });
  rect(ctx, pole.x - width, pole.y + 2, width + 1, 1, tone(p.wood, 1));
  for (let x = pole.x - width; x <= pole.x; x += NET_CELL * 2) rect(ctx, x, pole.y + height, 1, 1, tone(p.brass, 1));
}

/** A whale-rib arch by the pier: three bone ribs side by side on the quay. */
export function ribArch(ctx: Ctx, p: HubPalette): void {
  const bone = boneRamp(p);
  for (let k = 0; k < RIB_SPAN; k++) {
    for (let i = 1; i < RIB_ARC.length; i++) {
      const a = RIB_ARC[i - 1];
      const b = RIB_ARC[i];
      if (!a || !b) continue;
      line(ctx, RIB_X + k * 3 + a[0], RIB_BASE + a[1], RIB_X + k * 3 + b[0], RIB_BASE + b[1], tone(bone, k === 1 ? 2 : 1));
    }
  }
  rect(ctx, RIB_X - 1, RIB_BASE, 12, 1, tone(bone, 0));
}
