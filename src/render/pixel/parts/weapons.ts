// Weapons: drawn along the right hand's weapon direction, so one model covers every swing and facing.
import { WeaponPart } from '../../../core/content/unit';
import { PATTERN, type Joints, type Kit, type Mats, type Pose } from '../model';
import { add, normalize, scale, SIDE_X, sub, type Vec3 } from '../vec';

export interface WeaponDef {
  /** Distance from the hand to where the smear starts and to the tip. */
  readonly reach: readonly [inner: number, tip: number];
  readonly draw: (k: Kit, J: Joints, m: Mats, p: Pose) => void;
}

const SIDES = [1, -1] as const;
const metal = { metal: true } as const;

/** Point `d` units along the weapon from the hand, offset `side` units toward the weapon's down side. */
const along = (J: Joints, d: number, side = 0): Vec3 => add(add(J.handR, scale(J.wdR, d)), scale(J.dnR, side));

const anchor: WeaponDef = {
  reach: [10, 27],
  draw: (k, J, m) => {
    k.limb(m.metal, along(J, -4), along(J, 23), 1.3, metal);
    k.e(m.metal, along(J, -5.5), [1.8, 1.8, 1.8], metal);
    const stock = along(J, 17);
    k.limb(m.wood, add(stock, [-5, 0, 0]), add(stock, [5, 0, 0]), 1.1, { pattern: PATTERN.wood });
    const crown = along(J, 23);
    for (const s of SIDES) {
      const fluke = along(J, 19, s * 7);
      k.limb(m.metal, crown, fluke, 1.2, metal);
      k.e(m.metal, fluke, [2.6, 1.4, 2], { ...metal, d: sub(fluke, crown), n: SIDE_X });
    }
  },
};

const cutlass: WeaponDef = {
  reach: [5, 19],
  draw: (k, J, m) => {
    const curve = normalize(add(J.wdR, scale(J.dnR, -0.35)));
    k.limb(m.leather, along(J, -2.5), along(J, 2), 0.8);
    k.e(m.trim, along(J, 2.8), [0.9, 3.2, 1.8], { ...metal, d: J.wdR, n: SIDE_X });
    k.e(m.metal, along(J, 8.5), [6, 1.7, 0.5], { ...metal, d: J.wdR, n: SIDE_X });
    k.e(m.metal, add(along(J, 14), scale(curve, 2.5)), [4.2, 1.4, 0.5], { ...metal, d: curve, n: SIDE_X });
  },
};

const trident: WeaponDef = {
  reach: [8, 25],
  draw: (k, J, m) => {
    k.limb(m.metal, along(J, -8), along(J, 19), 0.9, metal);
    k.limb(m.metal, along(J, 19, -3), along(J, 19, 3), 0.8, metal);
    for (const side of [-3, 0, 3]) k.limb(m.metal, along(J, 19, side), along(J, side === 0 ? 25 : 23.5, side), 0.7, metal);
    k.e(m.glow, along(J, 17), [1, 1, 1], { glow: 3 });
  },
};

const staff: WeaponDef = {
  reach: [16, 20],
  draw: (k, J, m, p) => {
    k.limb(m.wood, along(J, -13), along(J, 16), 1, { pattern: PATTERN.wood });
    for (const side of [2.4, -2.4, 0]) k.limb(m.trim, along(J, 15), along(J, 19.5, side), 0.6);
    k.e(m.glow, along(J, 19.5), [2.6, 2.6, 2.6], { glow: 7 * p.glow });
  },
};

const harpoon: WeaponDef = {
  reach: [12, 23],
  draw: (k, J, m) => {
    k.limb(m.wood, along(J, -8), along(J, 1.5), 1.8, { pattern: PATTERN.wood });
    k.limb(m.metal, along(J, 0), along(J, 13), 1.3, metal);
    k.e(m.trim, along(J, 6, 2.2), [1.8, 1.8, 1.8], metal);
    k.limb(m.metal, along(J, 12), along(J, 20), 0.6, metal);
    k.e(m.metal, along(J, 21.5), [2.2, 1.7, 0.4], { ...metal, d: J.wdR, n: SIDE_X });
  },
};

const lantern: WeaponDef = {
  reach: [14, 18],
  draw: (k, J, m, p) => {
    k.limb(m.wood, along(J, -6), along(J, 14), 0.9, { pattern: PATTERN.wood });
    const hook = along(J, 14);
    const lamp = add(hook, [0, -4, 0]);
    k.limb(m.metal, hook, lamp, 0.4, metal);
    k.e(m.metal, add(lamp, [0, -1.2, 0]), [2.6, 0.8, 2.6], metal);
    k.e(m.glow, add(lamp, [0, -3.6, 0]), [2, 2.6, 2], { glow: 9 * p.glow });
    k.e(m.metal, add(lamp, [0, -6.2, 0]), [2.6, 0.8, 2.6], metal);
  },
};

const claws: WeaponDef = {
  reach: [2, 7.5],
  draw: (k, J, m) => {
    for (const [hand, fore] of [
      [J.handR, J.foreR],
      [J.handL, J.foreL],
    ] as const) {
      for (const o of [-1.6, 0, 1.6]) {
        k.limb(m.trim, add(hand, add(scale(fore, 2), [o, 0, 0])), add(hand, add(scale(fore, 6.5), [o * 1.3, 0, 0])), 0.7);
      }
    }
  },
};

const none: WeaponDef = { reach: [0, 4], draw: () => undefined };

export const WEAPONS: Record<WeaponPart, WeaponDef> = {
  [WeaponPart.None]: none,
  [WeaponPart.Anchor]: anchor,
  [WeaponPart.Cutlass]: cutlass,
  [WeaponPart.Trident]: trident,
  [WeaponPart.Staff]: staff,
  [WeaponPart.Harpoon]: harpoon,
  [WeaponPart.Lantern]: lantern,
  [WeaponPart.Claws]: claws,
};
