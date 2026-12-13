// Story definition: a short chain of event beats with choices built from outcome primitives.
import type { AugmentTier } from './augment';

export const OutcomeKind = {
  Gold: 'gold',
  Hull: 'hull',
  MaxHull: 'maxHull',
  Components: 'components',
  CompletedItems: 'completedItems',
  Item: 'item',
  Unit: 'unit',
  Relic: 'relic',
  RelicChoice: 'relicChoice',
  AugmentChoice: 'augmentChoice',
  Fight: 'fight',
  Flag: 'flag',
  Unlock: 'unlock',
  LoseBestItem: 'loseBestItem',
  UpgradeAugment: 'upgradeAugment',
  InterestCap: 'interestCap',
  Progress: 'progress',
  Realm: 'realm',
  ReplaceBoss: 'replaceBoss',
  Chapter: 'chapter',
} as const;
export type OutcomeKind = (typeof OutcomeKind)[keyof typeof OutcomeKind];

/** Run flags that core systems read. Each has a numeric value and an optional expiry. */
export const RunFlag = {
  RevealNextWave: 'revealNextWave',
  ExtraElite: 'extraElite',
  EnemyAttackSpeed: 'enemyAttackSpeed',
  TraitCostPenalty: 'traitCostPenalty',
  TraitBonus: 'traitBonus',
  BossHp: 'bossHp',
  BossHaste: 'bossHaste',
  BossMissingPart: 'bossMissingPart',
  BossBonusItems: 'bossBonusItems',
  SkipWave: 'skipWave',
  StormCurse: 'stormCurse',
  CarrierHaste: 'carrierHaste',
  WickLamp: 'wickLamp',
  /** Story memory: the sirens owe the captain a debt (no effect of its own; echo choices read it). */
  SongOwed: 'songOwed',
  /** Story memory: the Ys bell has rung in this run. */
  BellRung: 'bellRung',
  /** Story memory: the strait's tithe was paid (Scylla's oath). */
  TideOath: 'tideOath',
  /** Set when a story replaces the final boss; the two replacements exclude each other. */
  FinalBossSwapped: 'finalBossSwapped',
} as const;
export type RunFlag = (typeof RunFlag)[keyof typeof RunFlag];

type AmountKinds =
  | typeof OutcomeKind.Gold
  | typeof OutcomeKind.Hull
  | typeof OutcomeKind.MaxHull
  | typeof OutcomeKind.Components
  | typeof OutcomeKind.CompletedItems
  | typeof OutcomeKind.InterestCap
  | typeof OutcomeKind.Progress
  | typeof OutcomeKind.Chapter;

export type Outcome =
  | { kind: AmountKinds; amount: number }
  | { kind: typeof OutcomeKind.Item; itemId: string }
  | { kind: typeof OutcomeKind.Unit; unitId: string; star: number }
  | { kind: typeof OutcomeKind.Relic; augmentId: string }
  | { kind: typeof OutcomeKind.RelicChoice; tier: AugmentTier }
  | { kind: typeof OutcomeKind.AugmentChoice | typeof OutcomeKind.UpgradeAugment | typeof OutcomeKind.LoseBestItem }
  | { kind: typeof OutcomeKind.Fight; waveId: string; win: readonly Outcome[]; lose: readonly Outcome[] }
  | { kind: typeof OutcomeKind.Flag; flag: RunFlag; value: number; rounds?: number; ref?: string }
  | { kind: typeof OutcomeKind.Unlock; unlockId: string }
  | { kind: typeof OutcomeKind.Realm; worldId: string; waveId: string }
  | { kind: typeof OutcomeKind.ReplaceBoss; waveId: string; win: readonly Outcome[] };

/** Events in the run that move a story's progress counter. */
export const StoryTrigger = {
  EliteFlawless: 'eliteFlawless',
  CarrierDied: 'carrierDied',
} as const;
export type StoryTrigger = (typeof StoryTrigger)[keyof typeof StoryTrigger];

export interface ChoiceRequirement {
  readonly minProgress?: number;
  readonly maxProgress?: number;
  readonly trait?: { readonly traitId: string; readonly count: number };
  readonly minGold?: number;
  /** Id of a choice of this story that must have been picked earlier. */
  readonly picked?: string;
  /** Meta unlock owned at the start of the run or earned during it (the hidden-ending gate). */
  readonly unlock?: string;
  /** Run flag that must be active (for example Wick's lamp). */
  readonly flag?: RunFlag;
  /** Run flag that must NOT be active (keeps two boss replacements from both happening). */
  readonly notFlag?: RunFlag;
}

/** Text lives at `story.<id>.choice.<choiceId>.label|outcome`. */
export interface StoryChoice {
  readonly id: string;
  readonly requires?: ChoiceRequirement;
  readonly outcomes: readonly Outcome[];
  /** Ends the story at once, skipping later beats. */
  readonly ends?: boolean;
}

export const AnchorKind = { World: 'world', Boss: 'boss', Run: 'run', StageRound: 'stageRound' } as const;
export type AnchorKind = (typeof AnchorKind)[keyof typeof AnchorKind];

/** Where in the run the first beat lands. Beat offsets are added to it. */
export type StoryAnchor =
  | { kind: typeof AnchorKind.World; worldIds: readonly string[] }
  | { kind: typeof AnchorKind.Boss; bossWaveId: string }
  | { kind: typeof AnchorKind.Run }
  /** A fixed round of a stage (both 0-based), so beats survive changes to zone length. */
  | { kind: typeof AnchorKind.StageRound; stage: number; round: number };

/** CSS custom properties a speaker's portrait frame may use (design tokens, never hex). */
export const AccentToken = { Brass: '--ui-brass-hi', ZoneA: '--zone-accent-a', ZoneB: '--zone-accent-b', Rune: '--ui-rune-glow' } as const;
export type AccentToken = (typeof AccentToken)[keyof typeof AccentToken];

/** Someone who talks in a story. The name lives in i18n at `speaker.<id>`; the portrait is generated from `portraitKey`. */
export interface SpeakerDef {
  readonly id: string;
  /** Asset manifest key, for example `ui/portrait-wick`. */
  readonly portraitKey: string;
  readonly accent: AccentToken;
}

/** One event round of a story. Text lives at `story.<id>.beat.<n>`. */
export interface StoryBeat {
  /** Overrides the story's speaker for this beat only. */
  readonly speaker?: string;
  /** Round offset from the story's anchor. */
  readonly offset: number;
  readonly choices: readonly StoryChoice[];
  /** The first choice whose requirement holds is applied without asking (echoes, arrivals). */
  readonly auto?: boolean;
  /** The player picks a unit to carry a story object on this beat. */
  readonly needsCarrier?: boolean;
}

/** Text lives at `story.<id>.title|zone|length|hook|payoff`. */
export interface StoryDef {
  readonly id: string;
  /** Default speaker of every beat. */
  readonly speaker: string;
  readonly icon: string;
  readonly accent: string;
  readonly gradient: readonly [string, string];
  readonly anchor: StoryAnchor;
  readonly beats: readonly StoryBeat[];
  readonly triggers?: ReadonlyArray<{ readonly on: StoryTrigger; readonly add: number }>;
  /** Marks a spine story: always scheduled and exempt from STORY.maxPerRun. */
  readonly spine?: { readonly chapter: number };
}

/** Speaker of a beat: its own override, else the story's. */
export const beatSpeaker = (story: StoryDef, beat: number): string => story.beats[beat]?.speaker ?? story.speaker;

/** Codex id of a spine chapter (1-based), shared by the run stats and the meta codex. */
export const chapterKey = (chapter: number): string => `chapter${chapter}`;

export const UnlockKind = { Unit: 'unit', Augment: 'augment', Realm: 'realm', Codex: 'codex' } as const;
export type UnlockKind = (typeof UnlockKind)[keyof typeof UnlockKind];

/** Meta-progression unlock. Cost 0 means it can only be earned through a story. */
export interface UnlockDef {
  readonly id: string;
  readonly kind: UnlockKind;
  readonly targetId: string;
  readonly cost: number;
}

/** Flag ref placeholder replaced by the story's carrier uid when the outcome is applied. */
export const CARRIER_REF = 'carrier';
