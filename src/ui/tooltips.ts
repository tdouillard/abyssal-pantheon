// Tooltip bodies for units, items and traits, built from stat lines so every description reads the same way.
import { STAR_SCALE } from '../config/balance';
import type { Content } from '../core/content';
import type { ItemDef } from '../core/content/item';
import { StatKey } from '../core/content/stats';
import type { TraitDef } from '../core/content/trait';
import type { UnitDef } from '../core/content/unit';
import { t, text } from '../i18n';
import { itemIconUrl } from '../render/pixel/itemIcon';
import { Cls } from './classes';
import { h, img } from './dom';
import { bundleLines, effectLine, STAT_TONE, statList, type StatLine } from './statLines';

/** Pixel icon image for an item. */
export function itemIcon(item: ItemDef): HTMLImageElement {
  return img(itemIconUrl(item.icon), Cls.ItemIcon, text.item(item.id));
}

/** Base stats of a unit at a star level, as toned lines. */
export function unitStatLines(def: UnitDef, star: number): StatLine[] {
  const scale = STAR_SCALE[Math.max(1, star)] ?? 1;
  const s = def.stats;
  const line = (stat: StatKey, value: number | string): StatLine => ({ tone: STAT_TONE[stat], text: `${t(`stat.${stat}`)} ${value}` });
  return [
    line(StatKey.Hp, Math.round(s.hp * scale)),
    line(StatKey.AttackDamage, Math.round(s.attackDamage * scale)),
    line(StatKey.AttackSpeed, s.attackSpeed),
    line(StatKey.Range, s.range),
    line(StatKey.Armor, s.armor),
    line(StatKey.Resist, s.resist),
  ];
}

/** Ability header plus one toned line per effect. `star` 0 shows every star value. */
export function abilityBlock(def: UnitDef, star: number): HTMLElement {
  const ability = def.ability;
  if (!ability) return h('div', { cls: Cls.TipMuted, text: t('tip.noAbility') });
  return h(
    'div',
    { cls: Cls.TipAbility },
    h('div', {}, h('b', { text: text.ability(def.id) }), h('span', { cls: Cls.TipMuted, text: ` · ${t(`target.${ability.target}`)} · ${t('tip.mana', { cur: def.stats.startMana, max: def.stats.maxMana })}` })),
    statList(ability.effects.map((effect) => effectLine(effect, star))),
  );
}

/** Tooltip body for a unit. `star` 0 is used in the shop (shows 1/2/3-star values). */
export function unitTooltip(content: Content, def: UnitDef, star: number, items: readonly string[] = []): HTMLElement {
  return h(
    'div',
    {},
    h('div', { cls: Cls.TipTitle, text: `${text.unit(def.id)} ${star > 0 ? t('tip.star', { n: star }) : ''}` }),
    h('div', { cls: Cls.TipSub, text: [def.cost > 0 ? t('tip.cost', { n: def.cost }) : '', ...def.traits.map(text.trait)].filter(Boolean).join(' · ') }),
    h('div', { cls: Cls.TipStats }, statList(unitStatLines(def, star))),
    abilityBlock(def, star),
    items.length > 0 ? h('div', { cls: Cls.TipItems }, ...items.map((id) => itemIcon(content.items.get(id)))) : null,
  );
}

export function itemTooltip(item: ItemDef): HTMLElement {
  const recipe = item.recipe;
  return h(
    'div',
    {},
    h('div', { cls: [Cls.TipTitle, Cls.TipWithIcon] }, itemIcon(item), text.item(item.id)),
    h('div', { cls: Cls.TipSub, text: recipe ? t('codex.recipe', { a: text.item(recipe[0]), b: text.item(recipe[1]) }) : t('tip.components') }),
    statList(bundleLines(item)),
    item.emblemTrait ? h('div', { cls: Cls.TipRow, text: text.traitDesc(item.emblemTrait) }) : null,
  );
}

export function traitTooltip(trait: TraitDef, count: number): HTMLElement {
  return h(
    'div',
    {},
    h('div', { cls: Cls.TipTitle, text: `${trait.icon} ${text.trait(trait.id)} (${count})` }),
    h('div', { cls: Cls.TipRow, text: text.traitDesc(trait.id) }),
    ...trait.tiers.map((tier) => h('div', { cls: [Cls.TipTier, count >= tier.count && Cls.TipTierActive] }, h('b', { text: String(tier.count) }), statList(bundleLines(tier)))),
  );
}
