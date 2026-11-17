// Augments and relics: run-wide modifiers picked 1 of 3. Relics reuse the same shape.
import type { ModifierBundle } from './effects';

export const AugmentTier = { Silver: 'silver', Gold: 'gold', Prismatic: 'prismatic' } as const;
export type AugmentTier = (typeof AugmentTier)[keyof typeof AugmentTier];

export const AugmentEffectKind = {
  GoldNow: 'goldNow',
  GoldPerRound: 'goldPerRound',
  XpPerRound: 'xpPerRound',
  FreeRerolls: 'freeRerolls',
  InterestCap: 'interestCap',
  HullNow: 'hullNow',
  Components: 'components',
  CompletedItems: 'completedItems',
  BoardSlots: 'boardSlots',
  HullDamageReduction: 'hullDamageReduction',
  TeamBundle: 'teamBundle',
  TraitBundle: 'traitBundle',
  Emblem: 'emblem',
} as const;
export type AugmentEffectKind = (typeof AugmentEffectKind)[keyof typeof AugmentEffectKind];

type BundleKinds =
  | typeof AugmentEffectKind.TeamBundle
  | typeof AugmentEffectKind.TraitBundle
  | typeof AugmentEffectKind.Emblem;

export type AugmentEffect =
  | { kind: Exclude<AugmentEffectKind, BundleKinds>; amount: number }
  | { kind: typeof AugmentEffectKind.TeamBundle; bundle: ModifierBundle }
  | { kind: typeof AugmentEffectKind.TraitBundle; traitId: string; bundle: ModifierBundle }
  | { kind: typeof AugmentEffectKind.Emblem; traitId: string };

export interface AugmentDef {
  readonly id: string;
  readonly tier: AugmentTier;
  readonly icon: string;
  readonly effects: readonly AugmentEffect[];
  /** Relics come only from stories and never appear in normal augment offers. */
  readonly relic?: boolean;
  /** Hidden from offers until this meta unlock is owned. */
  readonly unlockId?: string;
}
