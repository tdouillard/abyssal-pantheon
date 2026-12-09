// Bar values for a unit in the plan phase: full health and starting mana, before any combat has run.
import type { Stats } from '../core/content/stats';
import type { Vitals } from './unitView';

/** Plan-phase vitals; only units with an ability show a mana bar, as in combat. */
export function planVitals(stats: Stats, hasAbility: boolean): Vitals {
  return { hp: stats.hp, maxHp: stats.hp, mana: stats.startMana, maxMana: hasAbility ? stats.maxMana : 0, shield: 0 };
}
