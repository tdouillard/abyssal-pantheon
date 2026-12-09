// Animation data: frame timings and the pose tables for idle, walk and the three attack styles.
import { AttackStyle, WeaponPart, type RigLook } from '../../core/content/unit';
import type { Pose } from './model';
import { lerp } from './vec';

export const AnimState = { Idle: 'idle', Walk: 'walk', Attack: 'attack' } as const;
export type AnimState = (typeof AnimState)[keyof typeof AnimState];

/** Milliseconds per frame. Attack: anticipation, wind-up, smear, strike, recovery. */
export const FRAME_MS: Record<AnimState, readonly number[]> = {
  [AnimState.Idle]: [170, 170, 170, 170, 170, 170],
  [AnimState.Walk]: [100, 100, 100, 100, 100, 100, 100, 100],
  [AnimState.Attack]: [120, 100, 90, 110, 55, 90, 110, 130],
};
/** The attack frame where the blow lands (smear, muzzle flash, cast release). */
export const HIT_FRAME = 4;

/** Rest arm angles per weapon: [swing, elbow, wrist, spread] for the right arm, [swing, elbow, spread] left. */
const REST: Record<WeaponPart, { armR: Pose['armR']; armL: Pose['armL'] }> = {
  [WeaponPart.None]: { armR: [5, 20, 0, 10], armL: [5, 20, 10] },
  [WeaponPart.Anchor]: { armR: [15, 40, 75, 8], armL: [10, 30, 14] },
  [WeaponPart.Cutlass]: { armR: [15, 40, 75, 8], armL: [5, 20, 10] },
  [WeaponPart.Trident]: { armR: [15, 40, 85, 8], armL: [5, 25, 10] },
  [WeaponPart.Staff]: { armR: [10, 25, 130, 8], armL: [5, 25, 12] },
  [WeaponPart.Harpoon]: { armR: [20, 45, 35, 8], armL: [5, 25, 12] },
  [WeaponPart.Lantern]: { armR: [15, 40, 60, 8], armL: [5, 25, 12] },
  [WeaponPart.Claws]: { armR: [10, 20, 0, 10], armL: [5, 20, 10] },
};

interface AttackTable {
  readonly a: readonly number[];
  readonly b: readonly number[];
  readonly w: readonly number[];
  readonly lean: readonly number[];
  readonly fwd: readonly number[];
  /** Left arm swing, when the off hand joins in. */
  readonly la?: readonly number[];
  readonly glow?: readonly number[];
}

/** Absolute weapon angle per frame is a + b + w (+ lean). */
const ATTACK: Record<AttackStyle, AttackTable> = {
  [AttackStyle.Melee]: {
    a: [20, 90, 160, 175, 70, 25, 20, 18],
    b: [30, 35, 30, 30, 10, 5, 20, 30],
    w: [90, 95, 60, 50, 0, 15, 35, 67],
    lean: [0, -4, -8, -9, 10, 12, 6, 2],
    fwd: [0, -1, -2, -2, 3, 4, 2, 1],
  },
  [AttackStyle.Shoot]: {
    a: [15, 50, 85, 88, 88, 85, 60, 30],
    b: [40, 30, 5, 2, 0, 5, 20, 35],
    w: [55, 15, 0, 0, 4, 0, 15, 40],
    la: [5, 40, 75, 80, 80, 75, 45, 10],
    lean: [0, 0, 0, 0, -5, -3, -1, 0],
    fwd: [0, 0, 0, 0, -1.5, -1, 0, 0],
  },
  [AttackStyle.Cast]: {
    a: [20, 60, 120, 160, 170, 140, 80, 30],
    b: [30, 30, 20, 10, 5, 10, 20, 30],
    w: [100, 80, 40, 10, -5, 10, 60, 95],
    la: [5, 40, 100, 150, 160, 120, 60, 10],
    lean: [0, -2, -4, -6, 4, 3, 1, 0],
    fwd: [0, 0, 0, 0, 1, 1, 0, 0],
    glow: [1, 1.3, 1.7, 2.2, 3, 1.6, 1.2, 1],
  },
};

const IDLE_BOB = 0.5;
const IDLE_ARM = 2;
const WALK_LEG = 28;
const WALK_KNEE = 30;
const WALK_KNEE_BASE = 8;
const WALK_BOB = 1.2;
const WALK_LIFT = 0.4;
const WALK_LEAN = 4;
const WALK_ARM_L = 22;
const WALK_ARM_R = 8;
const WALK_SWAY = 2;
const REST_KNEE = 5;
const LUNGE_LEG_FRONT = 3;
const LUNGE_LEG_BACK = 2;
const LUNGE_KNEE_BACK = 10;

const at = (values: readonly number[], frame: number): number => values[frame] ?? values[values.length - 1] ?? 0;

/** The pose of one animation frame. */
export function pose(look: RigLook, state: AnimState, frame: number): Pose {
  const rest = REST[look.weapon];
  const p: Pose = { bob: 0, lean: 0, fwd: 0, legL: [0, REST_KNEE], legR: [0, REST_KNEE], armR: [...rest.armR], armL: [...rest.armL], sway: 0, glow: 1 };
  if (state === AnimState.Idle) {
    const phase = (frame / FRAME_MS.idle.length) * Math.PI * 2;
    p.bob = -(1 - Math.cos(phase)) * IDLE_BOB;
    p.armR[0] += Math.sin(phase) * IDLE_ARM;
    p.armL[0] -= Math.sin(phase) * IDLE_ARM;
    p.sway = Math.sin(phase);
  } else if (state === AnimState.Walk) {
    const phase = (frame / FRAME_MS.walk.length) * Math.PI * 2;
    const s = Math.sin(phase);
    p.legL = [s * WALK_LEG, WALK_KNEE_BASE + Math.max(0, Math.cos(phase)) * WALK_KNEE];
    p.legR = [-s * WALK_LEG, WALK_KNEE_BASE + Math.max(0, -Math.cos(phase)) * WALK_KNEE];
    p.bob = -Math.abs(Math.cos(phase)) * WALK_BOB + WALK_LIFT;
    p.lean = WALK_LEAN;
    p.armL[0] -= s * WALK_ARM_L;
    p.armR[0] += s * WALK_ARM_R;
    p.sway = s * WALK_SWAY;
  } else {
    const table = ATTACK[look.style];
    p.armR = [at(table.a, frame), at(table.b, frame), at(table.w, frame), rest.armR[3]];
    if (table.la) p.armL = [at(table.la, frame), rest.armL[1], rest.armL[2]];
    p.lean = at(table.lean, frame);
    p.fwd = at(table.fwd, frame);
    p.glow = table.glow ? at(table.glow, frame) : 1;
    p.legL = [p.fwd * LUNGE_LEG_FRONT, REST_KNEE];
    p.legR = [-p.fwd * LUNGE_LEG_BACK, LUNGE_KNEE_BACK];
  }
  return p;
}

/** Blends two poses (used to sweep smear trails between frames). */
export function lerpPose(a: Pose, b: Pose, t: number): Pose {
  const mixList = <T extends number[]>(x: T, y: T): T => x.map((v, i) => lerp(v, y[i] ?? v, t)) as T;
  return {
    bob: lerp(a.bob, b.bob, t),
    lean: lerp(a.lean, b.lean, t),
    fwd: lerp(a.fwd, b.fwd, t),
    legL: mixList(a.legL, b.legL),
    legR: mixList(a.legR, b.legR),
    armR: mixList(a.armR, b.armR),
    armL: mixList(a.armL, b.armL),
    sway: lerp(a.sway, b.sway, t),
    glow: lerp(a.glow, b.glow, t),
  };
}

/** Total length of an animation in ms. */
export function animLength(state: AnimState): number {
  return FRAME_MS[state].reduce((sum, ms) => sum + ms, 0);
}

/** Frame index at a time (looping or clamped to the last frame). */
export function frameAt(state: AnimState, ms: number, loop: boolean): number {
  const frames = FRAME_MS[state];
  const total = animLength(state);
  let t = loop ? ((ms % total) + total) % total : Math.min(ms, total - 1);
  for (let i = 0; i < frames.length; i++) {
    const length = frames[i] ?? 0;
    if (t < length) return i;
    t -= length;
  }
  return frames.length - 1;
}
