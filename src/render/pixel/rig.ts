// Skeletons: the humanoid rig driven by a pose, plus fixed anchor sets for creatures without limbs.
import type { Joints, Pose } from './model';
import { add, DEG, rotateX, scale, type Vec3 } from './vec';

/** Proportions that differ between humanoid body plans (model units, about 1 px at scale 1). */
export interface Build {
  readonly shoulderX: number;
  readonly hipX: number;
  readonly upperArm: number;
  readonly foreArm: number;
}

const HIP_HEIGHT = 25;
const THIGH = 12;
const SHIN = 11.5;
const SHOULDER_HEIGHT = 16;
const FOOT_OFFSET: Vec3 = [0, -1.2, 2.2];
const FOREARM_SPREAD = 0.5;
const WEAPON_SPREAD = 0.2;
const RIGHT_ANGLE = 90;

/** Arm direction: swing 0 hangs down, 90 points forward, 180 points up; spread opens sideways. */
export function armDir(side: number, swing: number, spread: number): Vec3 {
  const a = swing * DEG;
  const s = spread * DEG;
  return [side * Math.sin(s), -Math.cos(a) * Math.cos(s), Math.sin(a) * Math.cos(s)];
}

function leg(hip: Vec3, swing: number, knee: number): { knee: Vec3; ankle: Vec3; foot: Vec3 } {
  const kneeAt = add(hip, scale([0, -Math.cos(swing * DEG), Math.sin(swing * DEG)], THIGH));
  const shinAngle = (swing - knee) * DEG;
  const ankle = add(kneeAt, scale([0, -Math.cos(shinAngle), Math.sin(shinAngle)], SHIN));
  return { knee: kneeAt, ankle, foot: add(ankle, FOOT_OFFSET) };
}

/** Full humanoid skeleton for a pose. */
export function humanoid(pose: Pose, build: Build): Joints {
  const lean = pose.lean * DEG;
  const hip: Vec3 = [0, HIP_HEIGHT + pose.bob, pose.fwd];
  const up = (v: Vec3): Vec3 => add(hip, rotateX(v, lean));
  const hipL = add(hip, [build.hipX, -1, 0]);
  const hipR = add(hip, [-build.hipX, -1, 0]);
  const legL = leg(hipL, pose.legL[0], pose.legL[1]);
  const legR = leg(hipR, pose.legR[0], pose.legR[1]);
  const [aR, bR, wR, sR] = pose.armR;
  const [aL, bL, sL] = pose.armL;
  const shR = up([-build.shoulderX, SHOULDER_HEIGHT, 0]);
  const shL = up([build.shoulderX, SHOULDER_HEIGHT, 0]);
  const elR = add(shR, scale(armDir(-1, aR + pose.lean, sR), build.upperArm));
  const elL = add(shL, scale(armDir(1, aL + pose.lean, sL), build.upperArm));
  const foreR = armDir(-1, aR + bR + pose.lean, sR * FOREARM_SPREAD);
  const foreL = armDir(1, aL + bL + pose.lean, sL * FOREARM_SPREAD);
  const weaponAngle = aR + bR + wR + pose.lean;
  return {
    up,
    hipL,
    hipR,
    kneeL: legL.knee,
    kneeR: legR.knee,
    ankleL: legL.ankle,
    ankleR: legR.ankle,
    footL: legL.foot,
    footR: legR.foot,
    shL,
    shR,
    elL,
    elR,
    handL: add(elL, scale(foreL, build.foreArm)),
    handR: add(elR, scale(foreR, build.foreArm)),
    foreL,
    foreR,
    wdR: armDir(-1, weaponAngle, sR * WEAPON_SPREAD),
    dnR: armDir(-1, weaponAngle - RIGHT_ANGLE, sR * WEAPON_SPREAD),
    dnL: armDir(1, aL + bL + pose.lean - RIGHT_ANGLE, sL * WEAPON_SPREAD),
  };
}

/**
 * Anchors for creatures without arms or legs. `neck` is where the head sits; the "hand" is the
 * mouth, pointing forward, so attack effects still have an origin.
 */
export function creature(neck: Vec3, lean: number, mouth: Vec3): Joints {
  const NECK_Y = 21;
  const up = (v: Vec3): Vec3 => add(neck, rotateX(add(v, [0, -NECK_Y, 0]), lean * DEG));
  const forward: Vec3 = [0, 0, 1];
  const down: Vec3 = [0, -1, 0];
  return {
    up,
    hipL: neck,
    hipR: neck,
    kneeL: neck,
    kneeR: neck,
    ankleL: neck,
    ankleR: neck,
    footL: neck,
    footR: neck,
    shL: neck,
    shR: neck,
    elL: neck,
    elR: neck,
    handL: mouth,
    handR: mouth,
    foreL: forward,
    foreR: forward,
    wdR: forward,
    dnR: down,
    dnL: down,
  };
}
