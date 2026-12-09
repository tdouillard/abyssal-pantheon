// Stat and effect descriptions as vertical lines, each with the colour and icon of its kind (life, attack, magic...).
import { DamageType, EffectKind, type Effect, type ModifierBundle, type Passive } from '../core/content/effects';
import { StatKey, type StatMod } from '../core/content/stats';
import { Cls } from './classes';
import { describeEffect, describeMod, describePassive } from './describe';
import { h } from './dom';

/** Kinds of stat, each with a colour token (--tone-<kind> in tokens.css) and an icon. */
export const StatTone = {
  Life: 'life',
  Attack: 'attack',
  Crit: 'crit',
  Speed: 'speed',
  Magic: 'magic',
  Armor: 'armor',
  Resist: 'resist',
  Shield: 'shield',
  Mana: 'mana',
  Vamp: 'vamp',
  Control: 'control',
  Poison: 'poison',
  Range: 'range',
  True: 'true',
} as const;
export type StatTone = (typeof StatTone)[keyof typeof StatTone];

export const TONE_ICON: Record<StatTone, string> = {
  life: '💚',
  attack: '⚔️',
  crit: '💥',
  speed: '⚡',
  magic: '🔮',
  armor: '🛡️',
  resist: '🔷',
  shield: '🫧',
  mana: '💧',
  vamp: '🩸',
  control: '💫',
  poison: '☠️',
  range: '🎯',
  true: '✨',
};

export const STAT_TONE: Record<StatKey, StatTone> = {
  [StatKey.Hp]: StatTone.Life,
  [StatKey.AttackDamage]: StatTone.Attack,
  [StatKey.DamageAmp]: StatTone.Attack,
  [StatKey.CritChance]: StatTone.Crit,
  [StatKey.AttackSpeed]: StatTone.Speed,
  [StatKey.MoveSpeed]: StatTone.Speed,
  [StatKey.AbilityPower]: StatTone.Magic,
  [StatKey.Armor]: StatTone.Armor,
  [StatKey.Resist]: StatTone.Resist,
  [StatKey.MaxMana]: StatTone.Mana,
  [StatKey.StartMana]: StatTone.Mana,
  [StatKey.Omnivamp]: StatTone.Vamp,
  [StatKey.Range]: StatTone.Range,
};

const DAMAGE_TONE: Record<DamageType, StatTone> = {
  [DamageType.Physical]: StatTone.Attack,
  [DamageType.Magic]: StatTone.Magic,
  [DamageType.True]: StatTone.True,
};

export interface StatLine {
  readonly tone: StatTone;
  readonly text: string;
}

/** The kind an effect belongs to, for its colour and icon. */
export function effectTone(effect: Effect): StatTone {
  switch (effect.kind) {
    case EffectKind.Damage:
      return DAMAGE_TONE[effect.damageType];
    case EffectKind.Heal:
      return StatTone.Life;
    case EffectKind.Shield:
      return StatTone.Shield;
    case EffectKind.Dot:
      return StatTone.Poison;
    case EffectKind.Mana:
      return StatTone.Mana;
    case EffectKind.Buff:
      return effect.mods[0] ? STAT_TONE[effect.mods[0].stat] : StatTone.Control;
    case EffectKind.Area:
      return effect.effects[0] ? effectTone(effect.effects[0]) : StatTone.Control;
    default:
      return StatTone.Control;
  }
}

export const modLine = (mod: StatMod): StatLine => ({ tone: STAT_TONE[mod.stat], text: describeMod(mod) });
export const effectLine = (effect: Effect, star = 0): StatLine => ({ tone: effectTone(effect), text: describeEffect(effect, star) });
export const passiveLine = (passive: Passive): StatLine => ({ tone: passive.effects[0] ? effectTone(passive.effects[0]) : StatTone.Control, text: describePassive(passive) });

/** Every stat change and passive of an item, trait tier or augment, one line each. */
export function bundleLines(bundle: ModifierBundle): StatLine[] {
  return [...(bundle.mods ?? []).map(modLine), ...(bundle.passives ?? []).map(passiveLine)];
}

/** One coloured line with its icon. */
export function statLine(line: StatLine): HTMLElement {
  return h('div', { cls: Cls.StatLine, vars: { '--tone': `var(--tone-${line.tone})` } }, h('span', { cls: Cls.StatIcon, text: TONE_ICON[line.tone] }), h('span', { text: line.text }));
}

/** A vertical list of lines. */
export function statList(lines: readonly StatLine[]): HTMLElement {
  return h('div', { cls: Cls.StatLines }, ...lines.map(statLine));
}
