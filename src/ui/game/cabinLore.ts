// Lore lines of the hub's set pieces: statues, serpent and titan vary by stage, Wick's beacons by how many are lit.
import type { CrewContext } from '../../core/run/crewTalk';
import type { CrewUiKey } from '../../i18n/en/crew';
import { CabinHotspot } from '../../render/hub/types';

/** One or more line keys; a set is never empty, so a pick always has a line. */
export type LoreKeys = readonly [CrewUiKey, ...CrewUiKey[]];
type LineSet = readonly LoreKeys[];

/** Line sets indexed by stage (0, 1, 2). Each set holds the keys one click picks from. */
const BY_STAGE: Partial<Record<CabinHotspot, LineSet>> = {
  [CabinHotspot.StatueKing]: [
    ['object.statueKing.0.1', 'object.statueKing.0.2'],
    ['object.statueKing.1.1', 'object.statueKing.1.2'],
    ['object.statueKing.2.1', 'object.statueKing.2.2'],
  ],
  [CabinHotspot.StatueSiren]: [
    ['object.statueSiren.0.1', 'object.statueSiren.0.2'],
    ['object.statueSiren.1.1', 'object.statueSiren.1.2'],
    ['object.statueSiren.2.1', 'object.statueSiren.2.2'],
  ],
  [CabinHotspot.Serpent]: [
    ['object.serpent.0.1', 'object.serpent.0.2'],
    ['object.serpent.1.1', 'object.serpent.1.2'],
    ['object.serpent.2.1', 'object.serpent.2.2'],
  ],
  [CabinHotspot.Titan]: [
    ['object.titan.0.1', 'object.titan.0.2'],
    ['object.titan.1.1', 'object.titan.1.2'],
    ['object.titan.2.1', 'object.titan.2.2'],
  ],
};

/** Line sets indexed by beacons lit (0 to 3). */
const BY_BEACONS: LineSet = [
  ['object.lantern.0.1', 'object.lantern.0.2'],
  ['object.lantern.1.1', 'object.lantern.1.2'],
  ['object.lantern.2.1', 'object.lantern.2.2'],
  ['object.lantern.3.1', 'object.lantern.3.2'],
];

/** The lore keys a hotspot can say now, or null when it has no lore. */
export function loreKeysFor(id: CabinHotspot, ctx: Pick<CrewContext, 'zone' | 'chapter'>): LoreKeys | null {
  if (id === CabinHotspot.Lantern) return setAt(BY_BEACONS, ctx.chapter);
  const sets = BY_STAGE[id];
  return sets ? setAt(sets, ctx.zone) : null;
}

/** Picks one key from a set; `random` is a value in [0, 1). */
export function pickLore(keys: LoreKeys, random: number): CrewUiKey {
  const index = Math.min(keys.length - 1, Math.floor(random * keys.length));
  return keys[index] ?? keys[0];
}

function setAt(sets: LineSet, index: number): LoreKeys | null {
  return sets[Math.min(sets.length - 1, Math.max(0, Math.floor(index)))] ?? null;
}
