// The ten traits. Each tier is a modifier bundle for its holders or for the whole team.
import { TargetRule as T, Trigger } from '../core/content/effects';
import { StatKey as S } from '../core/content/stats';
import { TraitScope, type TraitDef, type TraitTier } from '../core/content/trait';
import { add, areaAllies, heal, magic, mana, mul, passive, poison, sec, shield, stun } from './fx';
import { TraitId } from './ids';

const holders = (count: number, bundle: Omit<TraitTier, 'count' | 'scope'>): TraitTier => ({
  count,
  scope: TraitScope.Holders,
  ...bundle,
});
const team = (count: number, bundle: Omit<TraitTier, 'count' | 'scope'>): TraitTier => ({
  count,
  scope: TraitScope.Team,
  ...bundle,
});

export const TRAITS: readonly TraitDef[] = [
  {
    id: TraitId.Tidecaller,
    color: '#35C8E0',
    icon: '🌊',
    tiers: [
      team(2, { mods: [add(S.AbilityPower, 15)] }),
      team(4, { mods: [add(S.AbilityPower, 35), add(S.StartMana, 10)] }),
      team(6, { mods: [add(S.AbilityPower, 65), add(S.StartMana, 20)] }),
    ],
  },
  {
    id: TraitId.Abyssal,
    color: '#8A5CF0',
    icon: '🦑',
    tiers: [
      holders(2, { mods: [add(S.Omnivamp, 10), mul(S.AttackDamage, 0.1)] }),
      holders(4, { mods: [add(S.Omnivamp, 18), mul(S.AttackDamage, 0.25)] }),
      holders(6, { mods: [add(S.Omnivamp, 30), mul(S.AttackDamage, 0.45)] }),
    ],
  },
  {
    id: TraitId.CoralGuard,
    color: '#FF7E6B',
    icon: '🪸',
    tiers: [
      team(2, { mods: [add(S.Armor, 15)] }),
      team(4, { mods: [add(S.Armor, 35), add(S.Resist, 15)] }),
      team(6, { mods: [add(S.Armor, 60), add(S.Resist, 35)] }),
    ],
  },
  {
    id: TraitId.Storm,
    color: '#F2D24B',
    icon: '⚡',
    tiers: [
      holders(2, { passives: [passive(Trigger.OnAttack, T.RandomEnemy, [magic(55)], 3)] }),
      holders(4, { passives: [passive(Trigger.OnAttack, T.RandomEnemy, [magic(120)], 3)] }),
      holders(6, { passives: [passive(Trigger.OnAttack, T.RandomEnemy, [magic(230), stun(0.5)], 3)] }),
    ],
  },
  {
    id: TraitId.Spirit,
    color: '#9AD8FF',
    icon: '👻',
    tiers: [
      holders(2, { passives: [passive(Trigger.OnDeath, T.Self, [areaAllies(2, heal(140), mana(15))])] }),
      holders(4, { passives: [passive(Trigger.OnDeath, T.Self, [areaAllies(2, heal(300), mana(30))])] }),
      holders(6, { passives: [passive(Trigger.OnDeath, T.Self, [areaAllies(3, heal(550), mana(50))])] }),
    ],
  },
  {
    id: TraitId.MechDiver,
    color: '#D9A441',
    icon: '⚙️',
    tiers: [
      holders(2, { mods: [mul(S.AttackSpeed, 0.15), add(S.Armor, 10)] }),
      holders(4, { mods: [mul(S.AttackSpeed, 0.35), add(S.Armor, 20)] }),
      holders(6, { mods: [mul(S.AttackSpeed, 0.6), add(S.Armor, 35)] }),
    ],
  },
  {
    id: TraitId.Leviathankin,
    color: '#4FA3A0',
    icon: '🐋',
    tiers: [
      holders(2, { mods: [add(S.Hp, 250)], passives: [passive(Trigger.HpBelow, T.Self, [heal(0, 0.12)], 0.5)] }),
      holders(4, { mods: [add(S.Hp, 600)], passives: [passive(Trigger.HpBelow, T.Self, [heal(0, 0.25)], 0.5)] }),
    ],
  },
  {
    id: TraitId.Siren,
    color: '#FF6F91',
    icon: '🎶',
    tiers: [
      holders(2, { passives: [passive(Trigger.OnCast, T.RandomEnemy, [stun(0.75)])] }),
      holders(4, { passives: [passive(Trigger.OnCast, T.RandomEnemy, [stun(1.25), magic(80)])] }),
      holders(6, { passives: [passive(Trigger.OnCast, T.RandomEnemy, [stun(1.75), magic(200)])] }),
    ],
  },
  {
    id: TraitId.DrownedKnight,
    color: '#8FA3B8',
    icon: '⚓',
    tiers: [
      holders(2, { mods: [add(S.Armor, 20), add(S.Resist, 20)] }),
      holders(4, {
        mods: [add(S.Armor, 40), add(S.Resist, 40)],
        passives: [passive(Trigger.HpBelow, T.Self, [shield(350, 6)], 0.4)],
      }),
      holders(6, {
        mods: [add(S.Armor, 75), add(S.Resist, 75)],
        passives: [passive(Trigger.HpBelow, T.Self, [shield(750, 6)], 0.4)],
      }),
    ],
  },
  {
    id: TraitId.AncientSerpent,
    color: '#39D98A',
    icon: '🐍',
    tiers: [
      holders(2, { passives: [passive(Trigger.OnAttack, T.CurrentTarget, [poison(14, 3)], 2)] }),
      holders(4, { passives: [passive(Trigger.OnAttack, T.CurrentTarget, [poison(32, 3)], 2)] }),
      holders(6, { passives: [passive(Trigger.OnAttack, T.CurrentTarget, [poison(65, 3)], 2)] }),
    ],
  },
];

/** Passive tick period helper, re-exported for items that share the trait cadence. */
export const TRAIT_PULSE_TICKS = sec(3);
