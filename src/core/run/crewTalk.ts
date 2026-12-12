// Crew small talk: which cabin line a crew member says, decided from a snapshot of the run. Pure; the lines come from data.
import type { Content } from '../content';
import type { RunFlag } from '../content/story';
import { WaveKind } from '../content/wave';
import { roundInfo, waveFor } from './route';
import type { RoundReport } from './rounds';
import type { RunState } from './state';

export const CrewPriority = { Generic: 0, News: 1, Urgent: 2 } as const;
export type CrewPriority = (typeof CrewPriority)[keyof typeof CrewPriority];

export const CrewCond = {
  Zone: 'zone',
  RunStart: 'runStart',
  HullBelow: 'hullBelow',
  GoldAtLeast: 'goldAtLeast',
  LastRound: 'lastRound',
  Streak: 'streak',
  BossAhead: 'bossAhead',
  Flag: 'flag',
  ChapterAtLeast: 'chapterAtLeast',
} as const;
export type CrewCond = (typeof CrewCond)[keyof typeof CrewCond];

export const LastRound = { Won: 'won', Lost: 'lost', None: 'none' } as const;
export type LastRound = (typeof LastRound)[keyof typeof LastRound];

export type CrewCondition =
  | { readonly kind: typeof CrewCond.Zone; readonly zone: number }
  | { readonly kind: typeof CrewCond.RunStart }
  | { readonly kind: typeof CrewCond.HullBelow; readonly fraction: number }
  | { readonly kind: typeof CrewCond.GoldAtLeast; readonly amount: number }
  | { readonly kind: typeof CrewCond.LastRound; readonly won: boolean }
  | { readonly kind: typeof CrewCond.Streak; readonly won: boolean; readonly count: number }
  | { readonly kind: typeof CrewCond.BossAhead; readonly bossId?: string }
  | { readonly kind: typeof CrewCond.Flag; readonly flag: RunFlag }
  | { readonly kind: typeof CrewCond.ChapterAtLeast; readonly chapter: number };

/** One thing a crew member can say. The words live in i18n at `crew.<id>`. */
export interface CrewLine {
  readonly id: string;
  readonly speaker: string;
  readonly priority: CrewPriority;
  readonly conditions: readonly CrewCondition[];
}

/** What the conditions can see: a plain snapshot of the run at the moment the cabin opens. */
export interface CrewContext {
  readonly zone: number;
  readonly runStart: boolean;
  readonly hullFraction: number;
  readonly gold: number;
  readonly lastRound: LastRound;
  readonly streak: number;
  /** Boss id of the fight ahead, or null when the next fight is not a boss. */
  readonly bossAhead: string | null;
  readonly flags: readonly RunFlag[];
  readonly chapter: number;
}

/** Builds the condition snapshot from the run and the last fight's report (null before the first fight). */
export function buildCrewContext(state: RunState, content: Content, report: RoundReport | null): CrewContext {
  const upcoming = waveFor(state, content);
  const bossId = upcoming.kind === WaveKind.Boss ? (upcoming.bossId ?? null) : null;
  const flags = (Object.keys(state.flags) as RunFlag[]).filter((flag) => (state.flags[flag]?.value ?? 0) !== 0);
  return {
    zone: roundInfo(content, state.roundIndex)?.stageIndex ?? 0,
    runStart: state.roundIndex === 0,
    hullFraction: state.maxHull > 0 ? state.hull / state.maxHull : 0,
    gold: state.gold,
    lastRound: report ? (report.won ? LastRound.Won : LastRound.Lost) : LastRound.None,
    streak: state.streak,
    bossAhead: bossId,
    flags,
    chapter: state.chapter,
  };
}

/** True when one condition holds in the snapshot. */
export function conditionHolds(condition: CrewCondition, ctx: CrewContext): boolean {
  switch (condition.kind) {
    case CrewCond.Zone:
      return ctx.zone === condition.zone;
    case CrewCond.RunStart:
      return ctx.runStart;
    case CrewCond.HullBelow:
      return ctx.hullFraction < condition.fraction;
    case CrewCond.GoldAtLeast:
      return ctx.gold >= condition.amount;
    case CrewCond.LastRound:
      return ctx.lastRound === (condition.won ? LastRound.Won : LastRound.Lost);
    case CrewCond.Streak:
      return condition.won ? ctx.streak >= condition.count : ctx.streak <= -condition.count;
    case CrewCond.BossAhead:
      return ctx.bossAhead !== null && (condition.bossId === undefined || ctx.bossAhead === condition.bossId);
    case CrewCond.Flag:
      return ctx.flags.includes(condition.flag);
    case CrewCond.ChapterAtLeast:
      return ctx.chapter >= condition.chapter;
  }
}

/** True when every condition of a line holds (a line with no conditions always holds). */
export function lineEligible(line: CrewLine, ctx: CrewContext): boolean {
  return line.conditions.every((condition) => conditionHolds(condition, ctx));
}

/** Lines already said during this run. Kept in memory; a new run starts with a new memory. */
export class CrewMemory {
  private readonly seen = new Set<string>();

  has(id: string): boolean {
    return this.seen.has(id);
  }

  add(id: string): void {
    this.seen.add(id);
  }
}

/** True when a crew member has an unseen, eligible line above generic small talk (shows the "!" alert). */
export function hasNews(lines: readonly CrewLine[], ctx: CrewContext, memory: CrewMemory): boolean {
  return lines.some((line) => line.priority > CrewPriority.Generic && !memory.has(line.id) && lineEligible(line, ctx));
}

/** The most important unseen eligible line, first in data order on a tie; null when there is none. */
function topNews(unseen: readonly CrewLine[]): CrewLine | null {
  let best: CrewLine | null = null;
  for (const line of unseen) {
    if (line.priority > CrewPriority.Generic && (best === null || line.priority > best.priority)) best = line;
  }
  return best;
}

/**
 * Picks what a crew member says now: the top unseen news line, else a random unseen generic line,
 * else a random eligible generic line (repeat). Marks the pick as seen. Null when nothing is eligible.
 */
export function pickCrewLine(lines: readonly CrewLine[], ctx: CrewContext, memory: CrewMemory, random: () => number): CrewLine | null {
  const eligible = lines.filter((line) => lineEligible(line, ctx));
  const unseenGeneric = eligible.filter((line) => line.priority === CrewPriority.Generic && !memory.has(line.id));
  const repeatGeneric = eligible.filter((line) => line.priority === CrewPriority.Generic);
  const pool = unseenGeneric.length > 0 ? unseenGeneric : repeatGeneric.length > 0 ? repeatGeneric : eligible;
  const news = topNews(eligible.filter((line) => !memory.has(line.id)));
  const chosen = news ?? pool[Math.floor(random() * pool.length)] ?? null;
  if (chosen) memory.add(chosen.id);
  return chosen;
}
