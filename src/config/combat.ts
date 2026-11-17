// Combat simulation constants. One tick is 50 ms of simulated time.
import { DamageType, EffectKind } from '../core/content/effects';
import type { Stats } from '../core/content/stats';
import { HazardPattern, HazardSide, type HazardDef } from '../core/content/world';

export const COMBAT = {
  ticksPerSecond: 20,
  /** Hard stop so a stalemate always resolves (as a loss for the player). */
  maxTicks: 1200,
  /** After this tick every unit takes escalating true damage, to end kiting stalemates. */
  overtimeTick: 800,
  overtimePctPerSecond: 0.06,
  /** Ticks to cross one hex at 100 move speed. */
  moveTicks: 7,
  manaPerAttack: 10,
  manaPerHitTaken: 4,
  /** Damage taken as a fraction of max HP converts to this much extra mana. */
  manaPerPctHpLost: 60,
  maxManaFromHit: 30,
  castLockTicks: 8,
  armorConstant: 100,
  critMultiplier: 1.5,
  minAttackSpeed: 0.2,
  maxAttackSpeed: 5,
  meleeRange: 1,
  /** Summons and revived units use this fraction of their summoner's star scaling. */
  dotTickInterval: 20,
  maxEvents: 20000,
} as const;

/** Stats every unit has unless something modifies them. */
export const DEFAULT_STATS: Pick<Stats, 'abilityPower' | 'critChance' | 'omnivamp' | 'damageAmp' | 'moveSpeed'> = {
  abilityPower: 100,
  critChance: 0.1,
  omnivamp: 0,
  damageAmp: 0,
  moveSpeed: 100,
};

export const BOSS = {
  partBreakStunTicks: 30,
} as const;

export const FEATURES = {
  gearEveryTicks: 80,
  wreckGold: 1,
  treasureGold: 2,
  /** Ticks between heal-block refreshes on brine hexes. */
  brineRefreshTicks: 10,
} as const;

/** Story curse from the Storm-Feather Pilgrim: lightning keeps finding the player's formation. */
export const STORM_CURSE: HazardDef = {
  id: 'stormCurse',
  everyTicks: 160,
  telegraphTicks: 20,
  pattern: HazardPattern.Densest,
  count: 1,
  side: HazardSide.Player,
  effects: [{ kind: EffectKind.Damage, amount: 260, damageType: DamageType.Magic }],
};
