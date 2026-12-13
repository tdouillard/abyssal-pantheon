// Resolves the ids in story outcomes to player-facing names for the consequence chips.
import type { Content } from '../../core/content';
import { text } from '../../i18n';
import type { ChipNames } from './outcomeChips';
import { unlockTargetName } from './requirements';

/** Chip name lookups backed by the content bundle and the i18n tables. */
export function chipNames(content: Content): ChipNames {
  return {
    unit: text.unit,
    item: text.item,
    augment: text.augment,
    world: text.worldName,
    trait: text.trait,
    itemIcon: (id) => content.items.get(id).icon,
    unlock: (id) => unlockTargetName(content, content.unlocks.get(id).targetId),
    waveBoss: (waveId) => {
      const bossId = content.waves.get(waveId).bossId;
      return bossId ? text.boss(bossId) : undefined;
    },
  };
}
