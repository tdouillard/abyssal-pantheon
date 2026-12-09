// Trait counting and tier activation. Each unique unit counts once per trait.
import type { Content } from './content';
import { AugmentEffectKind } from './content/augment';
import { RunFlag } from './content/story';
import type { TraitDef, TraitTier } from './content/trait';
import type { RunState, UnitInstance } from './run/state';

export interface TraitStatus {
  readonly trait: TraitDef;
  readonly count: number;
  /** Highest tier reached, or null when below the first threshold. */
  readonly tier: TraitTier | null;
  readonly tierIndex: number;
  readonly nextCount: number | null;
}

/** Trait ids a unit carries: its own plus emblems from items. */
export function unitTraits(unit: UnitInstance, content: Content): string[] {
  const emblems = unit.items
    .map((id) => content.items.get(id).emblemTrait)
    .filter((trait): trait is string => trait !== undefined);
  return [...new Set([...content.units.get(unit.defId).traits, ...emblems])];
}

/** Extra trait counts from augments and story flags, not tied to a unit. */
function bonusCounts(state: RunState, content: Content): Map<string, number> {
  const bonus = new Map<string, number>();
  for (const id of state.augments) {
    for (const effect of content.augments.get(id).effects) {
      if (effect.kind === AugmentEffectKind.Emblem) bonus.set(effect.traitId, (bonus.get(effect.traitId) ?? 0) + 1);
    }
  }
  const flag = state.flags[RunFlag.TraitBonus];
  if (flag?.ref) bonus.set(flag.ref, (bonus.get(flag.ref) ?? 0) + flag.value);
  return bonus;
}

export function traitStatuses(state: RunState, content: Content): TraitStatus[] {
  const counts = bonusCounts(state, content);
  const seen = new Set<string>();
  for (const { unit } of state.board) {
    if (seen.has(unit.defId)) continue;
    seen.add(unit.defId);
    for (const trait of unitTraits(unit, content)) counts.set(trait, (counts.get(trait) ?? 0) + 1);
  }
  return statusesFromCounts(counts, content);
}

/** Tier status per trait from raw counts, sorted with reached tiers first. Traits with no entry are left out. */
export function statusesFromCounts(counts: ReadonlyMap<string, number>, content: Content): TraitStatus[] {
  const statuses = [...counts.entries()].map(([traitId, count]): TraitStatus => {
    const trait = content.traits.get(traitId);
    const tierIndex = trait.tiers.reduce((best, tier, index) => (count >= tier.count ? index : best), -1);
    const next = trait.tiers[tierIndex + 1];
    return { trait, count, tier: trait.tiers[tierIndex] ?? null, tierIndex, nextCount: next ? next.count : null };
  });
  return statuses.sort((a, b) => b.tierIndex - a.tierIndex || b.count - a.count || a.trait.id.localeCompare(b.trait.id));
}
