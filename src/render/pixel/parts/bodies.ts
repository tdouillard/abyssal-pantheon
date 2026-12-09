// Body plans: each adds its torso and limbs and returns the joints the head, weapon and extras attach to.
import { BodyPlan } from '../../../core/content/unit';
import { PATTERN, type Joints, type Kit, type Mats, type Pose } from '../model';
import { creature, humanoid, type Build } from '../rig';
import { add, DEG, SIDE_X, type Vec3 } from '../vec';

export type BodyBuilder = (k: Kit, m: Mats, p: Pose) => Joints;

const SIDES = [1, -1] as const;
const LIMBS = ['L', 'R'] as const;

const BUILD: Record<'humanoid' | 'brute' | 'robed', Build> = {
  humanoid: { shoulderX: 8, hipX: 4.5, upperArm: 9.5, foreArm: 9 },
  brute: { shoulderX: 9.5, hipX: 5, upperArm: 9.5, foreArm: 9 },
  robed: { shoulderX: 7.5, hipX: 4, upperArm: 9.5, foreArm: 9 },
};

function legs(k: Kit, J: Joints, ramp: number, thigh: number, shin: number, foot: number): void {
  for (const s of LIMBS) {
    k.limb(ramp, J[`hip${s}` as const], J[`knee${s}` as const], thigh, { pattern: PATTERN.folds });
    k.limb(ramp, J[`knee${s}` as const], J[`ankle${s}` as const], shin, { pattern: PATTERN.folds });
    k.e(foot, J[`foot${s}` as const], [shin * 0.95, shin * 0.7, shin * 1.45]);
  }
}

function arms(k: Kit, J: Joints, upper: number, fore: number, hand: number, ru: number, rf: number): void {
  for (const s of LIMBS) {
    k.limb(upper, J[`sh${s}` as const], J[`el${s}` as const], ru, { pattern: PATTERN.folds });
    k.limb(fore, J[`el${s}` as const], J[`hand${s}` as const], rf);
    k.e(hand, J[`hand${s}` as const], [rf * 0.85, rf * 0.85, rf * 0.85]);
  }
}

const humanoidBody: BodyBuilder = (k, m, p) => {
  const J = humanoid(p, BUILD.humanoid);
  legs(k, J, m.cloth, 3, 2.7, m.leather);
  k.e(m.cloth, J.up([0, 1, 0]), [6, 4, 4.6]);
  k.e(m.cloth, J.up([0, 12, 0.3]), [7.5, 7.5, 5.5], { pattern: PATTERN.folds });
  k.e(m.leather, J.up([0, 6.5, 0]), [7.1, 1.4, 5.6]);
  k.e(m.metal, J.up([0, 6.5, 5.6]), [1.5, 1.2, 0.6], { metal: true });
  arms(k, J, m.cloth, m.main, m.main, 2.5, 2.3);
  return J;
};

const bruteBody: BodyBuilder = (k, m, p) => {
  const J = humanoid(p, BUILD.brute);
  legs(k, J, m.main, 3.4, 2.9, m.trim);
  k.e(m.cloth, J.up([0, 1, 0]), [7, 4, 5], { pattern: PATTERN.folds });
  k.e(m.main, J.up([0, 6, 0.5]), [7.5, 5.5, 5.5], { pattern: PATTERN.plates });
  k.e(m.main, J.up([0, 13, 0.5]), [9.5, 7.2, 6.4], { pattern: PATTERN.plates, alt: (q) => q[2] > 0.5 && q[1] < 0.3, altRamp: m.trim });
  arms(k, J, m.main, m.main, m.trim, 2.8, 2.6);
  return J;
};

const robedBody: BodyBuilder = (k, m, p) => {
  const J = humanoid(p, BUILD.robed);
  k.e(m.cloth, [p.sway * 0.6, 11, p.fwd], [7.5, 12, 6.5], { pattern: PATTERN.folds });
  k.e(m.trim, [p.sway, 2.5, p.fwd], [8.8, 2.6, 7.6], { pattern: PATTERN.folds });
  k.e(m.cloth, J.up([0, 13, 0.3]), [6.5, 7, 5], { pattern: PATTERN.folds });
  k.e(m.metal, J.up([0, 8.5, 0.2]), [6.9, 1.4, 5.3], { metal: true });
  k.limb(m.metal, J.up([2, 8, 5]), J.up([3 + p.sway, 0, 5.5]), 0.9, { metal: true });
  k.e(m.trim, J.up([0, 18, 0]), [7.8, 2.6, 6.2]);
  arms(k, J, m.cloth, m.cloth, m.main, 2.4, 2.7);
  return J;
};

const SERPENT_SEGMENTS = 11;
const serpentBody: BodyBuilder = (k, m, p) => {
  const neck: Vec3 = [p.sway * 1.5, 30 + p.bob, 3 + p.fwd];
  const coil = (t: number): Vec3 => [Math.cos(t * Math.PI * 1.6 + 0.6) * 7, 3 + t * 2, Math.sin(t * Math.PI * 1.6 + 0.6) * 6 - 2];
  const base = coil(1);
  for (let i = 0; i <= SERPENT_SEGMENTS; i++) {
    const t = i / SERPENT_SEGMENTS;
    const c: Vec3 =
      t < 0.45
        ? coil(t / 0.45)
        : [base[0] + (neck[0] - base[0]) * ((t - 0.45) / 0.55) + Math.sin(t * 6 + p.sway) * 1.5, base[1] + (neck[1] - base[1]) * ((t - 0.45) / 0.55), base[2] + (neck[2] - base[2]) * ((t - 0.45) / 0.55)];
    const r = 5.2 - t * 2;
    k.e(m.main, c, [r, r, r], { pattern: PATTERN.scales, alt: (q) => q[2] > 0.45, altRamp: m.trim });
  }
  return creature(neck, p.lean, add(neck, [0, 2, 9]));
};

const fishBody: BodyBuilder = (k, m, p) => {
  const y = 20 + p.bob;
  k.e(m.main, [0, y, p.fwd], [7.5, 8.5, 14], { pattern: PATTERN.scales, alt: (q) => q[1] < -0.3, altRamp: m.trim });
  k.e(m.main, [0, y, p.fwd - 15], [3.2, 4, 5]);
  k.e(m.trim, [p.sway * 2, y, p.fwd - 21], [1, 7, 4], { d: [0, 1, 0], n: SIDE_X });
  k.e(m.main, [0, y + 9, p.fwd - 3], [1, 5.5, 6], { d: [0, 1, -0.4], n: SIDE_X });
  for (const s of SIDES) k.e(m.trim, [s * 7.5, y - 3, p.fwd + 3], [4, 1, 3], { d: [s, -0.3, -0.4] });
  const neck: Vec3 = [0, y - 4, p.fwd + 11];
  return creature(neck, p.lean, add(neck, [0, 1, 8]));
};

const CRAB_LEGS = 3;
const crabBody: BodyBuilder = (k, m, p) => {
  const y = 9 + p.bob;
  k.e(m.main, [0, y, p.fwd * 0.5], [9, 4.5, 7.5], { pattern: PATTERN.plates });
  k.e(m.trim, [0, y - 2.5, p.fwd * 0.5], [7.5, 2, 6.5]);
  for (const s of SIDES) {
    for (let i = 0; i < CRAB_LEGS; i++) {
      const lift = Math.max(0, Math.sin(p.sway * 2 + i * 2 + (s > 0 ? 0 : Math.PI))) * 2;
      const hip: Vec3 = [s * 7, y - 1, 3 - i * 3.5];
      const knee: Vec3 = [s * 12, y + 3 + lift, 3.5 - i * 4];
      const foot: Vec3 = [s * 15, lift * 0.5, 4 - i * 4.5];
      k.limb(m.main, hip, knee, 1.3);
      k.limb(m.trim, knee, foot, 1);
    }
    const claw: Vec3 = [s * 7, y + 1, 9 + p.fwd];
    k.e(m.main, claw, [3, 2.5, 4], { pattern: PATTERN.plates });
    k.e(m.trim, add(claw, [s * -1, 1.5, 3.5]), [1.2, 1, 3]);
  }
  const neck: Vec3 = [0, y - 11.5, 5 + p.fwd];
  return creature(neck, p.lean, add(neck, [0, 11, 8]));
};

const BLOB_TENTACLES = 4;
const blobBody: BodyBuilder = (k, m, p) => {
  const neck: Vec3 = [0, 17 + p.bob * 2, p.fwd];
  for (let i = 0; i < BLOB_TENTACLES; i++) {
    const a = (i / BLOB_TENTACLES) * Math.PI * 2 + 0.8;
    const root: Vec3 = [Math.cos(a) * 4, neck[1] + 1, Math.sin(a) * 4];
    const mid: Vec3 = [Math.cos(a) * 7 + p.sway, neck[1] - 6, Math.sin(a) * 7];
    k.limb(m.main, root, mid, 2);
    k.limb(m.trim, mid, [Math.cos(a + p.sway * 20 * DEG) * 10, 1, Math.sin(a) * 10], 1.3);
  }
  return creature(neck, p.lean, add(neck, [0, 6, 8]));
};

export const BODIES: Record<BodyPlan, BodyBuilder> = {
  [BodyPlan.Humanoid]: humanoidBody,
  [BodyPlan.Brute]: bruteBody,
  [BodyPlan.Robed]: robedBody,
  [BodyPlan.Serpent]: serpentBody,
  [BodyPlan.Fish]: fishBody,
  [BodyPlan.Crab]: crabBody,
  [BodyPlan.Blob]: blobBody,
};

/** Body plans with hands that hold weapons. */
export const ARMED_BODIES: ReadonlySet<BodyPlan> = new Set([BodyPlan.Humanoid, BodyPlan.Brute, BodyPlan.Robed]);
