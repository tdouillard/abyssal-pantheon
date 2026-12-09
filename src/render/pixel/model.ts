// The rig's building blocks: ellipsoid primitives, surface patterns, materials, joints and poses.
import type { RigLook } from '../../core/content/unit';
import { rampOf } from './ramp';
import { frameAlong, length, midpoint, sub, type Frame3, type Vec3 } from './vec';

/** Tone offset for a point on the unit sphere of a primitive (stable while the part moves). */
export type Pattern = (q: Vec3) => number;

export interface PrimOptions {
  /** Long axis direction (first radius follows it). */
  readonly d?: Vec3;
  /** Axis the third (thin) radius should follow. */
  readonly n?: Vec3;
  readonly pattern?: Pattern;
  readonly metal?: boolean;
  /** Emissive: unshaded and adds a glow of this radius (pixels). */
  readonly glow?: number;
  /** Swaps to `altRamp` where it returns true (bellies, lips). */
  readonly alt?: (q: Vec3) => boolean;
  readonly altRamp?: number;
}

export interface Prim extends PrimOptions {
  readonly ramp: number;
  readonly c: Vec3;
  readonly r: Vec3;
  readonly frame: Frame3;
}

/** Collects primitives for one frame. */
export class Kit {
  readonly prims: Prim[] = [];

  /** An ellipsoid with radii r (along d, across, thin). */
  e(ramp: number, c: Vec3, r: Vec3, o: PrimOptions = {}): void {
    this.prims.push({ ...o, ramp, c, r, frame: frameAlong(o.d, o.n) });
  }

  /** A limb between two points: an ellipsoid stretched along the bone. */
  limb(ramp: number, a: Vec3, b: Vec3, radius: number, o: PrimOptions = {}): void {
    const d = sub(b, a);
    const LIMB_OVERLAP = 0.35;
    this.e(ramp, midpoint(a, b), [length(d) / 2 + radius * LIMB_OVERLAP, radius, radius], { ...o, d });
  }
}

const fract = (v: number): number => v - Math.floor(v);

function cellHash(a: number, b: number, c: number): number {
  let h = 2166136261;
  for (const v of [a, b, c]) {
    h ^= v + 1013;
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967296;
}

/** Surface details shared by every body part. */
export const PATTERN = {
  scales: (q: Vec3): number => {
    const row = (q[1] + 1) * 5;
    const col = (q[0] + 1) * 5 + (Math.floor(row) % 2) * 0.5;
    return fract(row) < 0.22 || fract(col) < 0.1 ? -1 : 0;
  },
  rivets: (q: Vec3): number => (Math.abs(fract((q[0] + 1) * 4) - 0.5) < 0.13 && Math.abs(fract((q[1] + 1) * 3) - 0.5) < 0.13 ? 2 : 0),
  folds: (q: Vec3): number => (Math.sin(q[0] * 9 + q[1] * 3) > 0.55 ? -1 : 0),
  ribs: (q: Vec3): number => (Math.sin(q[1] * 13) > 0.35 && Math.abs(q[0]) > 0.15 ? -2 : 0),
  plates: (q: Vec3): number => (fract((q[1] + 1) * 3.2) < 0.16 ? -1 : 0),
  barnacles: (q: Vec3): number => {
    const cells = [Math.floor(q[0] * 4), Math.floor(q[1] * 4), Math.floor(q[2] * 4)] as const;
    if (cellHash(...cells) > 0.35) return 0;
    const d = Math.hypot(q[0] * 4 - cells[0] - 0.5, q[1] * 4 - cells[1] - 0.5);
    return d < 0.17 ? -2 : d < 0.36 ? 1 : 0;
  },
  jelly: (q: Vec3): number => (Math.sin(Math.atan2(q[0], q[2]) * 7) > 0.6 ? 1 : 0),
  wood: (q: Vec3): number => (Math.sin(q[0] * 18 + Math.sin(q[1] * 6) * 2) > 0.7 ? -1 : 0),
  teeth: (q: Vec3): number => (Math.sin(q[0] * 14) > 0 ? 0 : -2),
} as const;

/** Fixed colours shared by every unit. */
const SHARED = { wood: '#6b4a2b', leather: '#3a2a1c', void: '#120c10', tooth: '#ece6cf', kelp: '#3f7a3a', glass: '#1d4a50' } as const;

export type Mats = Record<keyof RigLook['materials'] | keyof typeof SHARED, number>;

/** Ramp ids for a look's materials plus the shared colours. */
export function matsOf(look: RigLook): Mats {
  const m = look.materials;
  return {
    main: rampOf(m.main),
    trim: rampOf(m.trim),
    cloth: rampOf(m.cloth),
    metal: rampOf(m.metal),
    glow: rampOf(m.glow),
    wood: rampOf(SHARED.wood),
    leather: rampOf(SHARED.leather),
    void: rampOf(SHARED.void),
    tooth: rampOf(SHARED.tooth),
    kelp: rampOf(SHARED.kelp),
    glass: rampOf(SHARED.glass),
  };
}

/** Animation parameters for one frame (angles in degrees). */
export interface Pose {
  bob: number;
  lean: number;
  /** Forward lunge in model units. */
  fwd: number;
  legL: [swing: number, knee: number];
  legR: [swing: number, knee: number];
  armR: [swing: number, elbow: number, wrist: number, spread: number];
  armL: [swing: number, elbow: number, spread: number];
  /** -1..1 secondary motion (hair, tentacles, tails). */
  sway: number;
  /** Multiplier for emissive glows (casts). */
  glow: number;
}

/** Points the parts attach to. Non-humanoid bodies fill these with their own anchors. */
export interface Joints {
  /** Maps a point in upper-body space (neck top at about y = 21) to model space. */
  up: (v: Vec3) => Vec3;
  hipL: Vec3;
  hipR: Vec3;
  kneeL: Vec3;
  kneeR: Vec3;
  ankleL: Vec3;
  ankleR: Vec3;
  footL: Vec3;
  footR: Vec3;
  shL: Vec3;
  shR: Vec3;
  elL: Vec3;
  elR: Vec3;
  handL: Vec3;
  handR: Vec3;
  foreL: Vec3;
  foreR: Vec3;
  /** Weapon direction from the right hand, and its "down" side in the swing plane. */
  wdR: Vec3;
  dnR: Vec3;
  dnL: Vec3;
}
