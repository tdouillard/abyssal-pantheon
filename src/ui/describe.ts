// Turns effect primitives and content into readable text, so descriptions never drift from the data.
import { COMBAT } from '../config/combat';
import { STAR_SCALE } from '../config/balance';
import type { Content } from '../core/content';
import { Affects, EffectKind, scaled, Trigger, type Effect, type ModifierBundle, type Passive, type Scaled } from '../core/content/effects';
import type { ItemDef } from '../core/content/item';
import { ModOp, type StatMod } from '../core/content/stats';
import type { TraitDef } from '../core/content/trait';
import type { UnitDef } from '../core/content/unit';
import { t, text } from '../i18n';
import { Cls } from './classes';
import { h, type Child } from './dom';

const PERCENT = 100;
const FRACTION_STATS = new Set(['critChance']);

const secs = (ticks: number): string => (ticks / COMBAT.ticksPerSecond).toFixed(1).replace(/\.0$/, '');
const amount = (value: Scaled, star: number): string =>
  typeof value === 'number' ? String(Math.round(value)) : star > 0 ? String(scaled(value, star)) : value.join('/');

export function describeMod(mod: StatMod): string {
  const name = t(`stat.${mod.stat}`);
  if (mod.op === ModOp.Mul) return `${mod.value > 0 ? '+' : ''}${Math.round(mod.value * PERCENT)}% ${name}`;
  const value = FRACTION_STATS.has(mod.stat) ? `${Math.round(mod.value * PERCENT)}%` : String(mod.value);
  return `${mod.value > 0 ? '+' : ''}${value} ${name}`;
}

/** One effect as a short phrase. `star` 0 shows all star values (1/2/3). */
export function describeEffect(effect: Effect, star = 0): string {
  switch (effect.kind) {
    case EffectKind.Damage: {
      const base = t(`fx.damage.${effect.damageType}`, { n: amount(effect.amount, star) });
      return effect.adRatio ? base + t('fx.adRatio', { n: Math.round(effect.adRatio * PERCENT) }) : base;
    }
    case EffectKind.Heal:
      return effect.pctMaxHp ? t('fx.healPct', { n: Math.round(effect.pctMaxHp * PERCENT) }) : t('fx.heal', { n: amount(effect.amount, star) });
    case EffectKind.Shield:
      return t('fx.shield', { n: amount(effect.amount, star), s: secs(effect.durationTicks) });
    case EffectKind.Status:
      return t(`fx.status.${effect.status}`, { s: secs(effect.durationTicks) });
    case EffectKind.Buff:
      return t('fx.buff', { mods: effect.mods.map(describeMod).join(', '), s: secs(effect.durationTicks) });
    case EffectKind.Dot:
      return t('fx.dot', { n: amount(effect.amount, star), s: secs(effect.durationTicks) });
    case EffectKind.Mana:
      return t('fx.mana', { n: effect.amount });
    case EffectKind.Knockback:
      return t('fx.knockback', { n: effect.distance });
    case EffectKind.Summon:
      return t('fx.summon', { n: effect.count, unit: text.unit(effect.unitId) });
    case EffectKind.Area: {
      const list = effect.effects.map((inner) => describeEffect(inner, star)).join(', ');
      return t(effect.affects === Affects.Allies ? 'fx.areaAllies' : 'fx.areaEnemies', { n: effect.radius, list });
    }
  }
}

function describeTrigger(passive: Passive): string {
  if (passive.trigger === Trigger.OnAttack && (passive.every ?? 1) > 1) return t('trigger.onAttackEvery', { n: passive.every ?? 1 });
  if (passive.trigger === Trigger.Periodic) return t('trigger.periodic', { s: secs(passive.every ?? 1) });
  if (passive.trigger === Trigger.HpBelow) return t('trigger.hpBelow', { n: Math.round((passive.every ?? 0) * PERCENT) });
  return t(`trigger.${passive.trigger}`);
}

export function describePassive(passive: Passive): string {
  return `${describeTrigger(passive)} (${t(`target.${passive.target}`)}): ${passive.effects.map((effect) => describeEffect(effect)).join(', ')}`;
}

export function describeBundle(bundle: ModifierBundle): string[] {
  return [...(bundle.mods ?? []).map(describeMod), ...(bundle.passives ?? []).map(describePassive)];
}

const row = (...children: Child[]): HTMLElement => h('div', { cls: Cls.TipRow }, ...children);

/** Tooltip body for a unit. `star` 0 is used in the shop (shows 1/2/3-star values). */
export function unitTooltip(content: Content, def: UnitDef, star: number, items: readonly string[] = []): HTMLElement {
  const scale = STAR_SCALE[Math.max(1, star)] ?? 1;
  const stats = def.stats;
  const ability = def.ability;
  return h(
    'div',
    {},
    h('div', { cls: Cls.TipTitle, text: `${text.unit(def.id)} ${star > 0 ? t('tip.star', { n: star }) : ''}` }),
    h('div', { cls: Cls.TipSub, text: [def.cost > 0 ? t('tip.cost', { n: def.cost }) : '', ...def.traits.map(text.trait)].filter(Boolean).join(' · ') }),
    h(
      'div',
      { cls: Cls.TipStats },
      `${t('stat.hp')} ${Math.round(stats.hp * scale)}`,
      `${t('stat.attackDamage')} ${Math.round(stats.attackDamage * scale)}`,
      `${t('stat.range')} ${stats.range}`,
      `${t('stat.armor')} ${stats.armor}`,
      `${t('stat.resist')} ${stats.resist}`,
      `${t('stat.attackSpeed')} ${stats.attackSpeed}`,
    ),
    ability
      ? row(h('b', { text: `${text.ability(def.id)} ` }), `(${t(`target.${ability.target}`)}, ${t('tip.mana', { cur: stats.startMana, max: stats.maxMana })}): `, ability.effects.map((effect) => describeEffect(effect, star)).join(', '))
      : row(h('span', { cls: Cls.TipMuted, text: t('tip.noAbility') })),
    items.length > 0 ? row(items.map((id) => `${content.items.get(id).icon} ${text.item(id)}`).join(', ')) : null,
  );
}

export function itemTooltip(item: ItemDef): HTMLElement {
  const recipe = item.recipe;
  return h(
    'div',
    {},
    h('div', { cls: Cls.TipTitle, text: `${item.icon} ${text.item(item.id)}` }),
    recipe ? h('div', { cls: Cls.TipSub, text: t('codex.recipe', { a: text.item(recipe[0]), b: text.item(recipe[1]) }) }) : h('div', { cls: Cls.TipSub, text: t('tip.components') }),
    ...describeBundle(item).map((line) => row(line)),
    item.emblemTrait ? row(text.traitDesc(item.emblemTrait)) : null,
  );
}

export function traitTooltip(trait: TraitDef, count: number): HTMLElement {
  return h(
    'div',
    {},
    h('div', { cls: Cls.TipTitle, text: `${trait.icon} ${text.trait(trait.id)} (${count})` }),
    row(text.traitDesc(trait.id)),
    ...trait.tiers.map((tier) => row(h('b', { text: `${tier.count}: ` }), describeBundle(tier).join('; '))),
  );
}
