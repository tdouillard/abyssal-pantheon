// Serializable run state. Every core command reads and mutates this plain object.
import type { Outcome, RunFlag } from '../content/story';
import type { PlanSlot } from '../plan';
import type { JournalEntry } from './journal';

export interface UnitInstance {
  uid: number;
  defId: string;
  star: number;
  items: string[];
}

/** A unit on the player's half of the board. Row 0 is the front line, row 3 the back. */
export interface BoardSlot {
  unit: UnitInstance;
  col: number;
  row: number;
}

export const Phase = {
  Choice: 'choice',
  Plan: 'plan',
  Combat: 'combat',
  Result: 'result',
  Ended: 'ended',
} as const;
export type Phase = (typeof Phase)[keyof typeof Phase];

export const RunOutcome = { Victory: 'victory', Defeat: 'defeat' } as const;
export type RunOutcome = (typeof RunOutcome)[keyof typeof RunOutcome];

export const PendingKind = {
  Augment: 'augment',
  Drift: 'drift',
  Story: 'story',
  Carrier: 'carrier',
} as const;
export type PendingKind = (typeof PendingKind)[keyof typeof PendingKind];

export interface DriftOption {
  unitId: string;
  itemId: string;
}

/** A decision the player must make before the plan phase continues. */
export type Pending =
  | { kind: typeof PendingKind.Augment; options: string[]; relic: boolean }
  | { kind: typeof PendingKind.Drift; options: DriftOption[] }
  | { kind: typeof PendingKind.Story; storyId: string; beat: number; choiceIds: string[]; auto: boolean }
  | { kind: typeof PendingKind.Carrier; storyId: string };

export interface StoryProgress {
  storyId: string;
  /** Global round index of each beat. */
  beatRounds: number[];
  progress: number;
  /** Times each choice was picked, for per-pick scaling text and the codex. */
  picks: Record<string, number>;
  carrierUid: number | null;
  done: boolean;
}

export interface FlagValue {
  value: number;
  /** Last round index on which the flag is active. */
  untilRound: number;
  ref?: string;
}

/** A fight that replaces a round's authored wave (story fights, realms, secret bosses). */
export interface FightOverride {
  roundIndex: number;
  waveId: string;
  worldId?: string;
  win: Outcome[];
  lose: Outcome[];
}

export interface RunStats {
  roundsWon: number;
  roundsLost: number;
  bossesKilled: number;
  goldEarned: number;
  storiesSeen: string[];
  /** Codex ids of spine chapters whose beat was shown this run. */
  chaptersSeen: string[];
}

/** One way the ship can sail for the next leg. waveIds[k] is fought on legRounds[k]. */
export interface HeadingOption {
  worldId: string;
  waveIds: string[];
  /** Stories whose next beat falls in this leg and whose world anchor matches worldId. */
  storyIds: string[];
  /** The UI hides the world name ("the chart is blank here"). */
  uncharted: boolean;
}

/** An open route choice. Option 0 is always the course planned at run creation. */
export interface HeadingOffer {
  legRounds: number[];
  options: HeadingOption[];
}

/** Gold earned in one round, by source. */
export interface IncomeBreakdown {
  base: number;
  win: number;
  streak: number;
  interest: number;
  augments: number;
  total: number;
}

/** Summary of the round just fought: what the log, the cabin and the crew talk read. */
export interface RoundReport {
  readonly won: boolean;
  readonly label: string;
  readonly hullLost: number;
  readonly income: IncomeBreakdown;
  readonly dropGold: number;
  readonly dropItems: readonly string[];
}

export interface RunState {
  seed: number;
  rngState: { shop: number; loot: number; combat: number; events: number };
  roundIndex: number;
  phase: Phase;
  outcome: RunOutcome | null;
  gold: number;
  xp: number;
  level: number;
  hull: number;
  maxHull: number;
  /** Positive for a win streak, negative for a loss streak. */
  streak: number;
  bench: Array<UnitInstance | null>;
  board: BoardSlot[];
  /** The player's team preview for the next board. Never affects combat directly. */
  plan: PlanSlot[];
  shop: { slots: Array<string | null>; locked: boolean; freeRerolls: number };
  pool: Record<string, number>;
  inventory: string[];
  augments: string[];
  interestCapBonus: number;
  tidePowerUses: number;
  flags: Partial<Record<RunFlag, FlagValue>>;
  /** World id and wave id chosen for each round when the run was created. */
  route: string[];
  waves: string[];
  /** The route choice open for the next leg, or null when the ship is not at a leg start. */
  heading: HeadingOffer | null;
  stories: StoryProgress[];
  /** Highest spine chapter reached this run (0 = none). */
  chapter: number;
  overrides: FightOverride[];
  pending: Pending[];
  nextUid: number;
  /** Meta unlock ids owned when the run started, plus ones earned during it. */
  unlocked: string[];
  earnedUnlocks: string[];
  stats: RunStats;
  /** Every round, story beat, chapter and discovery so far; the captain's log reads it. */
  journal: JournalEntry[];
  /** The round just fought, kept so the log and cabin still read it after a reload. */
  lastReport: RoundReport | null;
}

export const FailReason = {
  WrongPhase: 'wrongPhase',
  NoGold: 'noGold',
  BenchFull: 'benchFull',
  BoardFull: 'boardFull',
  EmptySlot: 'emptySlot',
  MaxLevel: 'maxLevel',
  ItemsFull: 'itemsFull',
  NoRecipe: 'noRecipe',
  Invalid: 'invalid',
} as const;
export type FailReason = (typeof FailReason)[keyof typeof FailReason];

export type CommandResult = { ok: true } | { ok: false; reason: FailReason };

export const OK: CommandResult = { ok: true };

export function fail(reason: FailReason): CommandResult {
  return { ok: false, reason };
}

/**
 * True when the player may shop and rearrange. This includes the fight and its result screen:
 * the running fight is a frozen snapshot, so moves and purchases only shape the next round.
 */
export function canManage(state: RunState): boolean {
  return state.phase === Phase.Plan || state.phase === Phase.Combat || state.phase === Phase.Result;
}

/** Every unit the player owns, board first so merges keep board positions. */
export function ownedUnits(state: RunState): UnitInstance[] {
  const benchUnits = state.bench.filter((unit): unit is UnitInstance => unit !== null);
  return [...state.board.map((slot) => slot.unit), ...benchUnits];
}
