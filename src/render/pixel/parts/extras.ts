// Optional parts layered on any body: shells, armour, shields, tanks, capes, fins and spikes.
import { Extra } from '../../../core/content/unit';
import { PATTERN } from '../model';
import { add, scale, SIDE_X } from '../vec';
import type { PartBuilder } from './heads';

const SIDES = [1, -1] as const;
const metal = { metal: true } as const;

export const EXTRAS: Record<Extra, PartBuilder> = {
  [Extra.Carapace]: (k, J, m) => {
    k.e(m.main, J.up([0, 14, -5]), [11, 10, 4.5], { pattern: PATTERN.barnacles, alt: (q) => q[2] < -0.6, altRamp: m.trim });
    for (const x of [-5, 0, 5]) k.limb(m.trim, J.up([x, 20, -6]), J.up([x * 1.3, 25, -9]), 1.2);
  },
  [Extra.Pauldrons]: (k, J, m) => {
    k.e(m.metal, J.shL, [4.6, 3.4, 4.6], { ...metal, pattern: PATTERN.plates });
    k.e(m.metal, J.shR, [4.6, 3.4, 4.6], { ...metal, pattern: PATTERN.plates });
  },
  [Extra.ClawOffhand]: (k, J, m) => {
    k.e(m.main, add(J.handL, scale(J.foreL, 3.5)), [5.5, 3.4, 3], { d: J.foreL, n: SIDE_X, pattern: PATTERN.plates });
    k.e(m.trim, add(add(J.handL, scale(J.foreL, 5)), scale(J.dnL, -3)), [4, 1.5, 1.6], { d: J.foreL, n: SIDE_X });
  },
  [Extra.Shield]: (k, J, m) => {
    const center = add(add(J.elL, scale(J.foreL, 4)), [2.4, 0, 1]);
    k.e(m.metal, center, [1.1, 7, 6.5], { ...metal, pattern: PATTERN.rivets });
    k.e(m.trim, add(center, [1, 0, 0]), [0.9, 2, 2], metal);
  },
  [Extra.Tanks]: (k, J, m) => {
    for (const s of SIDES) {
      k.limb(m.metal, J.up([s * 2.7, 7, -6.2]), J.up([s * 2.7, 19, -6.2]), 2.6, { ...metal, pattern: PATTERN.rivets });
      k.e(m.trim, J.up([s * 2.7, 20, -6.2]), [1.2, 1, 1.2], metal);
    }
    k.limb(m.leather, J.up([0, 22, -5.5]), J.up([2.7, 20, -6.5]), 1);
  },
  [Extra.Kelp]: (k, J, m, p) => {
    for (const x of [-3.5, -1.2, 1.2, 3.5]) k.limb(m.kelp, J.up([x, 25, -4.2]), J.up([x + p.sway * 0.8, 15 + Math.abs(x) * 0.5, -6]), 0.9);
  },
  [Extra.Cape]: (k, J, m, p) => {
    k.e(m.cloth, J.up([p.sway * 0.5, 8, -4.8]), [6.5, 11, 1.1], { pattern: PATTERN.folds, d: [0, 1, 0.15], n: [0, 0, 1] });
  },
  [Extra.Crest]: (k, J, m) => {
    k.e(m.glow, J.up([0, 31.5, 0]), [0.9, 2.4, 5], { pattern: PATTERN.plates });
  },
  [Extra.Fins]: (k, J, m) => {
    for (const s of SIDES) k.e(m.trim, J.up([s * 5.5, 14, -4]), [0.7, 5, 3], { d: [s * 0.5, 1, -0.6], n: SIDE_X });
  },
  [Extra.Spikes]: (k, J, m) => {
    for (const x of [-6, -3, 0, 3, 6]) k.limb(m.trim, J.up([x, 17, -4]), J.up([x * 1.3, 22 - Math.abs(x) * 0.3, -8.5]), 1.1);
  },
};
