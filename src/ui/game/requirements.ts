// Player-facing text for story choice requirements (gold, trait, run flag, meta unlock).
import type { Content } from '../../core/content';
import { RunFlag, type ChoiceRequirement } from '../../core/content/story';
import { t, text, type UiKey } from '../../i18n';

const FLAG_LABEL: Partial<Record<RunFlag, UiKey>> = { [RunFlag.WickLamp]: 'flag.wickLamp' };

/** Display name of whatever an unlock opens (unit, realm, boss or augment). */
export function unlockTargetName(content: Content, targetId: string): string {
  if (content.units.has(targetId)) return text.unit(targetId);
  if (content.worlds.has(targetId)) return text.worldName(targetId);
  if (content.bosses.has(targetId)) return text.boss(targetId);
  return text.augment(targetId);
}

/** One line per requirement the player can see; progress and pick gates hide the choice instead. */
export function requirementTexts(content: Content, need: ChoiceRequirement | undefined): string[] {
  if (!need) return [];
  const lines: string[] = [];
  if (need.minGold) lines.push(t('modal.requiresGold', { n: need.minGold }));
  if (need.trait) lines.push(t('modal.requiresTrait', { n: need.trait.count, trait: text.trait(need.trait.traitId) }));
  if (need.flag) {
    const label = FLAG_LABEL[need.flag];
    const name = label ? t(label) : text.flagName(need.flag);
    lines.push(name ? t('modal.requiresFlag', { name }) : t('modal.locked'));
  }
  if (need.unlock) lines.push(t('modal.requiresUnlock', { name: unlockTargetName(content, content.unlocks.get(need.unlock).targetId) }));
  return lines;
}
