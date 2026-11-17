// Augments (offered 1 of 3 at fixed rounds) and relics (granted only by stories).
import { AugmentEffectKind as K, AugmentTier, type AugmentDef, type AugmentEffect } from '../core/content/augment';
import { TargetRule as T, Trigger, type ModifierBundle } from '../core/content/effects';
import { StatKey as S } from '../core/content/stats';
import { add, magic, mul, passive, stun } from './fx';
import { AugmentId as A, TraitId, UnlockId } from './ids';

const n = (kind: Exclude<K, 'teamBundle' | 'traitBundle' | 'emblem'>, amount: number): AugmentEffect => ({ kind, amount });
const teamBundle = (bundle: ModifierBundle): AugmentEffect => ({ kind: K.TeamBundle, bundle });

const silver = (id: string, icon: string, effects: AugmentEffect[]): AugmentDef => ({ id, icon, tier: AugmentTier.Silver, effects });
const gold = (id: string, icon: string, effects: AugmentEffect[]): AugmentDef => ({ id, icon, tier: AugmentTier.Gold, effects });
const prism = (id: string, icon: string, effects: AugmentEffect[], unlockId?: string): AugmentDef => ({
  id,
  icon,
  tier: AugmentTier.Prismatic,
  effects,
  unlockId,
});
const relic = (augment: AugmentDef): AugmentDef => ({ ...augment, relic: true });

export const AUGMENTS: readonly AugmentDef[] = [
  silver(A.SmallFortune, '💰', [n(K.GoldNow, 10)]),
  silver(A.SteadyCurrent, '🌊', [n(K.GoldPerRound, 1)]),
  silver(A.TinkersKit, '🧰', [n(K.Components, 1), n(K.GoldNow, 3)]),
  silver(A.SecondWind, '🫁', [n(K.HullNow, 15), n(K.HullDamageReduction, 1)]),
  silver(A.DeepPockets, '👝', [n(K.InterestCap, 2)]),
  silver(A.QuickStudy, '📘', [n(K.XpPerRound, 2)]),
  silver(A.CoralSkin, '🪸', [teamBundle({ mods: [add(S.Armor, 12), add(S.Resist, 12)] })]),
  silver(A.FreeTides, '🔄', [n(K.FreeRerolls, 1)]),
  gold(A.TreasureMap, '🗺️', [n(K.Components, 2), n(K.GoldNow, 4)]),
  gold(A.CrewQuarters, '🛏️', [n(K.BoardSlots, 1)]),
  gold(A.TidalSurge, '💨', [teamBundle({ mods: [mul(S.AttackSpeed, 0.12)] })]),
  gold(A.ForgeMaster, '⚒️', [n(K.CompletedItems, 1)]),
  gold(A.SirensSong, '🎶', [{ kind: K.Emblem, traitId: TraitId.Siren }, n(K.GoldNow, 4)]),
  gold(A.EyeOfTheStorm, '🌩️', [{ kind: K.Emblem, traitId: TraitId.Storm }, n(K.GoldNow, 4)]),
  gold(A.AbyssalHunger, '🦑', [{ kind: K.TraitBundle, traitId: TraitId.Abyssal, bundle: { mods: [add(S.Omnivamp, 15), mul(S.AttackDamage, 0.15)] } }]),
  gold(A.ReinforcedHull, '🔩', [n(K.HullNow, 10), n(K.HullDamageReduction, 3)]),
  prism(A.GoldenTide, '🌅', [n(K.GoldPerRound, 3)], UnlockId.GoldenTide),
  prism(A.PantheonsFavor, '🏛️', [teamBundle({ mods: [add(S.AbilityPower, 30), mul(S.AttackDamage, 0.15), add(S.Hp, 200)] })], UnlockId.PantheonsFavor),
  prism(A.LeviathansCall, '🐋', [n(K.BoardSlots, 1), n(K.Components, 2)]),
  prism(A.EndlessTide, '♾️', [n(K.FreeRerolls, 2), n(K.GoldNow, 10)]),
  prism(A.KingOfTheDeep, '👑', [n(K.CompletedItems, 2)]),
  // Relics
  relic(gold(A.YsBell, '🔔', [teamBundle({ passives: [passive(Trigger.CombatStart, T.AllEnemies, [stun(1.5)])] })])),
  relic(gold(A.TridentShard, '🔱', [teamBundle({ mods: [mul(S.AttackDamage, 0.15), add(S.AbilityPower, 15)] })])),
  relic(gold(A.CoralCrown, '🪸', [teamBundle({ mods: [add(S.Armor, 25), add(S.Resist, 25)] })])),
  relic(prism(A.VaultCrown, '👑', [n(K.GoldPerRound, 2), n(K.BoardSlots, 1)])),
  relic(prism(A.PoseidonsTrident, '🔱', [teamBundle({ passives: [passive(Trigger.OnAttack, T.CurrentTarget, [magic(90)], 4)] })])),
  relic(prism(A.TritonsHorn, '📯', [n(K.HullNow, 30), n(K.HullDamageReduction, 4)])),
  relic(prism(A.SleepersEye, '👁️', [teamBundle({ mods: [add(S.DamageAmp, 20), add(S.AbilityPower, 30)] })])),
];
