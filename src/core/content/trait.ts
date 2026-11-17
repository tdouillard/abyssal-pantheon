// Trait definition: thresholds unlock tiers, and each tier grants a modifier bundle.
import type { ModifierBundle } from './effects';

export const TraitScope = { Holders: 'holders', Team: 'team' } as const;
export type TraitScope = (typeof TraitScope)[keyof typeof TraitScope];

export interface TraitTier extends ModifierBundle {
  readonly count: number;
  readonly scope: TraitScope;
}

export interface TraitDef {
  readonly id: string;
  readonly color: string;
  readonly icon: string;
  readonly tiers: readonly TraitTier[];
}
