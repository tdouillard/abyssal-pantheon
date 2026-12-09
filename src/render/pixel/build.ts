// Assembles one frame's model from a look: body, head, weapon and extras.
import type { RigLook } from '../../core/content/unit';
import { Kit, matsOf, type Joints, type Mats, type Pose, type Prim } from './model';
import { ARMED_BODIES, BODIES } from './parts/bodies';
import { EXTRAS } from './parts/extras';
import { HEADS } from './parts/heads';
import { WEAPONS } from './parts/weapons';

export interface Model {
  readonly prims: readonly Prim[];
  readonly joints: Joints;
}

const mats = new WeakMap<RigLook, Mats>();

function matsFor(look: RigLook): Mats {
  let value = mats.get(look);
  if (!value) {
    value = matsOf(look);
    mats.set(look, value);
  }
  return value;
}

/** Skeleton only (no primitives): used to sweep smear trails cheaply. */
export function jointsFor(look: RigLook, pose: Pose): Joints {
  return BODIES[look.body](new Kit(), matsFor(look), pose);
}

export function buildModel(look: RigLook, pose: Pose): Model {
  const k = new Kit();
  const m = matsFor(look);
  const joints = BODIES[look.body](k, m, pose);
  HEADS[look.head](k, joints, m, pose);
  if (ARMED_BODIES.has(look.body)) WEAPONS[look.weapon].draw(k, joints, m, pose);
  for (const extra of look.extras ?? []) EXTRAS[extra](k, joints, m, pose);
  return { prims: k.prims, joints };
}

/** Distance from the hand to the smear start and the weapon tip. */
export function reachOf(look: RigLook): readonly [number, number] {
  return ARMED_BODIES.has(look.body) ? WEAPONS[look.weapon].reach : WEAPONS.none.reach;
}
