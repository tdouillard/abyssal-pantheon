// Heads: each builds its own front, side and back from 3D parts, so all 8 facings read correctly.
import { HeadPart } from '../../../core/content/unit';
import { PATTERN, type Joints, type Kit, type Mats, type Pose } from '../model';
import { SIDE_X } from '../vec';

export type PartBuilder = (k: Kit, J: Joints, m: Mats, p: Pose) => void;

const SIDES = [1, -1] as const;
const EYE_GLOW = 3;

const crab: PartBuilder = (k, J, m) => {
  k.e(m.main, J.up([0, 21.5, 2]), [6, 4, 5], { pattern: PATTERN.plates });
  for (const s of SIDES) {
    k.limb(m.trim, J.up([s * 2.5, 24, 3]), J.up([s * 3.6, 29, 3.8]), 0.9);
    k.e(m.glow, J.up([s * 3.6, 29.5, 3.8]), [1.5, 1.5, 1.5], { glow: 5 });
    k.e(m.trim, J.up([s * 2, 18.6, 5.6]), [1.1, 2, 1.1]);
  }
};

const skull: PartBuilder = (k, J, m) => {
  k.limb(m.trim, J.up([0, 17, 0.5]), J.up([0, 21, 1]), 1.2);
  k.e(m.trim, J.up([0, 25, 1.2]), [5, 5.5, 5.5]);
  k.e(m.main, J.up([0, 21.3, 3]), [3.6, 1.8, 3.2]);
  k.e(m.trim, J.up([0, 22.4, 5.3]), [3, 0.7, 0.7], { pattern: PATTERN.teeth });
  for (const s of SIDES) {
    k.e(m.void, J.up([s * 2, 25.5, 5.8]), [1.5, 1.4, 1.2]);
    k.e(m.glow, J.up([s * 2, 25.5, 6.8]), [0.6, 0.6, 0.6], { glow: 4 });
  }
};

const fish: PartBuilder = (k, J, m) => {
  k.e(m.main, J.up([0, 24.5, 1.5]), [5, 5.2, 6], { pattern: PATTERN.scales, alt: (q) => q[1] < -0.35, altRamp: m.trim });
  k.e(m.trim, J.up([0, 21.8, 6.5]), [2.6, 1.2, 1.6]);
  k.e(m.void, J.up([0, 22.2, 7.4]), [1.8, 0.5, 0.6]);
  for (const s of SIDES) {
    k.e(m.glow, J.up([s * 4.4, 25.5, 3.5]), [1.3, 1.3, 1.3], { glow: 2 });
    k.e(m.void, J.up([s * 4.9, 25.5, 3.8]), [0.6, 0.6, 0.6]);
    k.e(m.trim, J.up([s * 5, 22, 0]), [0.6, 2.4, 2], { d: [0, 1, -0.4], n: SIDE_X });
  }
};

const shark: PartBuilder = (k, J, m) => {
  k.e(m.main, J.up([0, 22, 4]), [5.6, 5, 8.5], { alt: (q) => q[1] < -0.2, altRamp: m.trim });
  k.e(m.void, J.up([0, 19.6, 7.5]), [4.6, 1.3, 5.2]);
  for (let i = -2; i <= 2; i++) {
    const x = i * 1.6;
    k.e(m.tooth, J.up([x, 20.3, 4 + 8.2 * Math.sqrt(Math.max(0, 1 - (x / 5.6) ** 2)) - 0.6]), [0.5, 0.9, 0.5]);
  }
  for (const s of SIDES) {
    k.e(m.glow, J.up([s * 4.6, 23.4, 8]), [0.9, 0.9, 0.9], { glow: EYE_GLOW });
    for (let i = 0; i < 3; i++) k.e(m.void, J.up([s * 5.1, 20.5, 1 + i * 1.6]), [0.4, 1.8, 0.5]);
  }
  k.e(m.main, J.up([0, 29, -1]), [6, 4, 0.9], { d: [0, 1, -0.7], n: SIDE_X });
};

const jelly: PartBuilder = (k, J, m, p) => {
  k.e(m.main, J.up([0, 26.5, 0]), [8, 6.5, 8], { pattern: PATTERN.jelly });
  k.e(m.trim, J.up([0, 22, 0]), [8.7, 1.6, 8.7]);
  k.e(m.glow, J.up([0, 28, 6.4]), [2.2, 2, 2], { glow: 6 * p.glow });
  for (const s of SIDES) k.e(m.glow, J.up([s * 2.6, 23.2, 6.6]), [1, 1, 0.8], { glow: EYE_GLOW });
  const TENTACLES = 8;
  for (let i = 0; i < TENTACLES; i++) {
    const a = (i * Math.PI * 2) / TENTACLES + 0.4;
    const base = J.up([Math.cos(a) * 7, 21.4, Math.sin(a) * 7]);
    k.limb(m.trim, base, [base[0] + Math.cos(a) * 1.5 + p.sway * 0.8, base[1] - 9 - (i % 3) * 2.5, base[2] + Math.sin(a) * 1.5], 0.75);
  }
};

const helm: PartBuilder = (k, J, m) => {
  const metal = { metal: true };
  k.e(m.metal, J.up([0, 18.2, 0]), [8, 2.6, 6.6], { ...metal, pattern: PATTERN.rivets });
  k.e(m.metal, J.up([0, 25, 0.5]), [6.6, 6.6, 6.6], { ...metal, pattern: PATTERN.rivets });
  k.e(m.trim, J.up([0, 25, 6.2]), [3.5, 3.5, 1], metal);
  k.e(m.glass, J.up([0, 25, 6.8]), [2.7, 2.7, 0.8], metal);
  k.e(m.glow, J.up([-1, 26, 7.5]), [0.6, 0.6, 0.4], { glow: 2 });
  for (const s of SIDES) {
    k.e(m.trim, J.up([s * 6.4, 25, 0.5]), [1, 2.4, 2.4], metal);
    k.e(m.glass, J.up([s * 6.95, 25, 0.5]), [0.7, 1.8, 1.8], metal);
  }
  k.e(m.trim, J.up([0, 31.6, 0]), [1.6, 1, 1.6], metal);
};

const knight: PartBuilder = (k, J, m) => {
  const metal = { metal: true };
  k.e(m.metal, J.up([0, 25, 1]), [5.6, 6.2, 5.8], { ...metal, pattern: PATTERN.plates });
  k.e(m.metal, J.up([0, 22.5, 4.5]), [3.6, 3, 2.4], metal);
  k.e(m.void, J.up([0, 25.4, 6.4]), [3.8, 0.6, 0.6]);
  k.e(m.glow, J.up([1.4, 25.4, 6.8]), [0.6, 0.4, 0.4], { glow: 2 });
  k.e(m.trim, J.up([0, 25, 6.6]), [0.5, 3.5, 0.6], metal);
};

const hood: PartBuilder = (k, J, m) => {
  k.e(m.cloth, J.up([0, 25.2, -0.5]), [6.4, 6.6, 6.6], { pattern: PATTERN.folds });
  k.e(m.cloth, J.up([0, 20, -2]), [7, 2.6, 6], { pattern: PATTERN.folds });
  k.e(m.void, J.up([0, 24.5, 4.4]), [3.6, 4, 2.4]);
  for (const s of SIDES) k.e(m.glow, J.up([s * 1.5, 25, 6.4]), [0.7, 0.5, 0.4], { glow: EYE_GLOW });
};

const eel: PartBuilder = (k, J, m) => {
  k.e(m.main, J.up([0, 24, 3]), [4.5, 4, 7.5], { pattern: PATTERN.scales, alt: (q) => q[1] < -0.3, altRamp: m.trim });
  k.e(m.void, J.up([0, 22.2, 7]), [3, 0.6, 3.6]);
  for (let i = -1; i <= 1; i++) k.e(m.tooth, J.up([i * 1.3, 22.6, 9.6 - Math.abs(i)]), [0.4, 0.8, 0.4]);
  for (const s of SIDES) k.e(m.glow, J.up([s * 3.4, 25.4, 6]), [0.8, 0.8, 0.8], { glow: EYE_GLOW });
  k.e(m.trim, J.up([0, 28.5, 0]), [0.7, 2.2, 6], { pattern: PATTERN.plates });
};

const angler: PartBuilder = (k, J, m, p) => {
  k.e(m.main, J.up([0, 24.5, 2]), [6, 5.5, 6.5], { pattern: PATTERN.barnacles });
  k.e(m.void, J.up([0, 21.8, 6.4]), [4.6, 1.6, 2.2]);
  for (let i = -2; i <= 2; i++) k.e(m.tooth, J.up([i * 1.8, 22.8, 7.6 - Math.abs(i) * 0.5]), [0.4, 1.1, 0.4]);
  for (const s of SIDES) k.e(m.glow, J.up([s * 3.2, 27, 6]), [0.8, 0.8, 0.8], { glow: 2 });
  const tip = J.up([p.sway * 0.8, 34, 9]);
  k.limb(m.main, J.up([0, 29.5, 2]), J.up([0, 34.5, 5]), 0.6);
  k.limb(m.main, J.up([0, 34.5, 5]), tip, 0.5);
  k.e(m.glow, tip, [1.6, 1.6, 1.6], { glow: 10 * p.glow });
};

const siren: PartBuilder = (k, J, m, p) => {
  k.limb(m.main, J.up([0, 17, 0.5]), J.up([0, 21, 1]), 1.3);
  k.e(m.main, J.up([0, 24.8, 1.4]), [4.4, 5.2, 4.8]);
  for (const s of SIDES) {
    k.e(m.trim, J.up([s * 4.8, 25.5, 0]), [0.6, 3.6, 2.6], { d: [s * 0.3, 1, -0.5], n: SIDE_X });
    k.e(m.glow, J.up([s * 1.7, 25.4, 5.6]), [0.8, 0.6, 0.5], { glow: 2 });
  }
  k.e(m.trim, J.up([0, 22.4, 5.8]), [1.2, 0.4, 0.5]);
  for (const x of [-3.2, -1.2, 1.2, 3.2]) k.limb(m.cloth, J.up([x, 28, -2]), J.up([x * 1.2 + p.sway, 13, -5.5]), 1.1);
  k.e(m.cloth, J.up([0, 28.6, -0.6]), [4.8, 2.6, 4.6]);
};

export const HEADS: Record<HeadPart, PartBuilder> = {
  [HeadPart.Crab]: crab,
  [HeadPart.Fish]: fish,
  [HeadPart.Shark]: shark,
  [HeadPart.Skull]: skull,
  [HeadPart.Jelly]: jelly,
  [HeadPart.Helm]: helm,
  [HeadPart.Knight]: knight,
  [HeadPart.Hood]: hood,
  [HeadPart.Eel]: eel,
  [HeadPart.Angler]: angler,
  [HeadPart.Siren]: siren,
};
