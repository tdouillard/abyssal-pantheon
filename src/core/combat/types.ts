// Combat data model: setup input, live unit state, the event stream and the result.
import type { Rng } from '../../utils/rng';
import type { Hex } from '../../utils/hex';
import type { Content } from '../content';
import type { AbilityDef, DamageType, Passive, StatusKind } from '../content/effects';
import type { StatMod, Stats } from '../content/stats';
import type { BossDef } from '../content/wave';
import type { BoardRule, FeatureKind, HazardDef } from '../content/world';

export const Team = { Player: 'player', Enemy: 'enemy' } as const;
export type Team = (typeof Team)[keyof typeof Team];

/** A fully resolved unit entering combat: all item, trait and augment bonuses already applied. */
export interface UnitSpec {
  readonly defId: string;
  readonly team: Team;
  readonly star: number;
  readonly pos: Hex;
  readonly stats: Stats;
  readonly passives: readonly Passive[];
  readonly ability?: AbilityDef;
  readonly immobile?: boolean;
  /** Player roster uid, to map combat results back to owned units. */
  readonly sourceUid?: number;
  /** Item ids the player unit carries, for the battle view only; no combat rule reads them. */
  readonly itemIds?: readonly string[];
  readonly partId?: string;
  readonly isCore?: boolean;
}

export interface CombatSetup {
  readonly seed: number;
  readonly units: readonly UnitSpec[];
  readonly rule: BoardRule;
  readonly boss?: BossDef;
  /** Multiplier on boss hazard intervals (below 1 is faster). */
  readonly bossHazardRate?: number;
  readonly extraHazards?: readonly HazardDef[];
}

export interface TimedMods {
  mods: readonly StatMod[];
  until: number;
}

export interface ActiveDot {
  perTick: number;
  damageType: DamageType;
  nextAt: number;
  until: number;
  sourceId: number | null;
}

export interface CombatUnit {
  readonly id: number;
  readonly defId: string;
  readonly team: Team;
  readonly star: number;
  readonly sourceUid?: number;
  readonly itemIds: readonly string[];
  readonly partId?: string;
  readonly isCore: boolean;
  readonly isSummon: boolean;
  readonly immobile: boolean;
  readonly ability?: AbilityDef;
  readonly passives: readonly Passive[];
  baseStats: Stats;
  stats: Stats;
  pos: Hex;
  hp: number;
  mana: number;
  shield: number;
  shieldUntil: number;
  statuses: Partial<Record<StatusKind, number>>;
  buffs: TimedMods[];
  dots: ActiveDot[];
  attackReadyAt: number;
  busyUntil: number;
  targetId: number | null;
  attackCount: number;
  alive: boolean;
  wasHit: boolean;
  firedHpPassives: number[];
  damageDealt: number;
}

export const EventKind = {
  Spawn: 'spawn',
  Move: 'move',
  Attack: 'attack',
  Damage: 'damage',
  Heal: 'heal',
  Shield: 'shield',
  Cast: 'cast',
  Status: 'status',
  Death: 'death',
  Telegraph: 'telegraph',
  Hazard: 'hazard',
  Phase: 'phase',
  Miss: 'miss',
  TidePower: 'tidePower',
} as const;
export type EventKind = (typeof EventKind)[keyof typeof EventKind];

export type CombatEvent =
  | { kind: typeof EventKind.Spawn; id: number }
  | { kind: typeof EventKind.Move; id: number; from: Hex; to: Hex; ticks: number }
  | { kind: typeof EventKind.Attack; id: number; targetId: number; ranged: boolean }
  | { kind: typeof EventKind.Damage; id: number; amount: number; damageType: DamageType; crit: boolean }
  | { kind: typeof EventKind.Heal; id: number; amount: number }
  | { kind: typeof EventKind.Shield; id: number; amount: number }
  | { kind: typeof EventKind.Cast; id: number }
  | { kind: typeof EventKind.Status; id: number; status: StatusKind; ticks: number }
  | { kind: typeof EventKind.Death; id: number }
  | { kind: typeof EventKind.Miss; id: number }
  | { kind: typeof EventKind.Telegraph; hazardId: string; hexes: Hex[]; ticks: number }
  | { kind: typeof EventKind.Hazard; hazardId: string; hexes: Hex[] }
  | { kind: typeof EventKind.Phase; index: number }
  | { kind: typeof EventKind.TidePower };

export interface HazardRuntime {
  def: HazardDef;
  nextAt: number;
  marked: Hex[];
  pending: Array<{ at: number; hexes: Hex[] }>;
  fromBoss: boolean;
}

export interface BossRuntime {
  def: BossDef;
  coreId: number;
  phaseIndex: number;
  hazardRate: number;
}

export interface CombatResult {
  winner: Team;
  ticks: number;
  survivors: Record<Team, number>;
  /** Roster uids of player units that died. */
  deadPlayerUids: number[];
  bonusGold: number;
  damageByUid: Record<number, number>;
}

/** Callbacks the orchestrator installs so low-level modules never import high-level ones. */
export interface CombatHooks {
  onDeath: (unit: CombatUnit, killer: CombatUnit | null) => void;
  onDamaged: (unit: CombatUnit) => void;
}

/** The whole mutable combat state, passed to every combat module. */
export interface Sim {
  readonly content: Content;
  readonly rng: Rng;
  readonly rule: BoardRule;
  tick: number;
  units: CombatUnit[];
  events: CombatEvent[];
  features: Map<string, FeatureKind>;
  hazards: HazardRuntime[];
  boss: BossRuntime | null;
  bonusGold: number;
  treasureGold: number;
  nextId: number;
  hooks: CombatHooks;
  result: CombatResult | null;
}
