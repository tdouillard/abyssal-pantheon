// Live trait list of the planned team: count, tier thresholds, and the reached tiers lit in the trait colour.
import type { TraitStatus } from '../../core/traits';
import { text } from '../../i18n';
import { Cls } from '../classes';
import { h, type Child } from '../dom';

const SEPARATOR = '/';

/** One row per trait. Traits with no tier reached are dimmed; the order comes from planTraitCounts. */
export function traitRows(statuses: readonly TraitStatus[]): HTMLElement[] {
  return statuses.map((status) => {
    const { trait, count, tierIndex } = status;
    const pills = trait.tiers.flatMap((tier, index): Child[] => {
      const pill = h('span', { cls: [Cls.PlannerPill, count >= tier.count && Cls.PlannerPillLit], text: String(tier.count) });
      return index === 0 ? [pill] : [h('span', { text: SEPARATOR }), pill];
    });
    return h(
      'div',
      { cls: [Cls.PlannerTrait, tierIndex < 0 && Cls.PlannerTraitDim], vars: { '--tc': trait.color } },
      h(
        'div',
        { cls: Cls.PlannerTraitHead },
        h('span', { text: trait.icon }),
        h('b', { cls: Cls.PlannerTraitName, text: text.trait(trait.id) }),
        h('span', { cls: Cls.PlannerTraitCount, text: String(count) }),
      ),
      h('div', { cls: Cls.PlannerPills }, ...pills),
    );
  });
}
