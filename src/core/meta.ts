// Meta progression between runs: pearls, unlock purchases and codex discoveries. Pure, no storage.
import type { Content } from './content';
import { pearlsEarned } from './run/rounds';
import type { RunState } from './run/state';

export interface Codex {
  units: string[];
  worlds: string[];
  bosses: string[];
  stories: string[];
  /** Codex ids of spine chapters seen (see chapterKey). */
  chapters: string[];
}

export interface MetaProgress {
  pearls: number;
  unlocks: string[];
  codex: Codex;
  runs: number;
  victories: number;
  bestRound: number;
  /** Highest spine chapter reached in any run; 4 = hidden ending. */
  chapter: number;
}

export function emptyMeta(): MetaProgress {
  return { pearls: 0, unlocks: [], codex: { units: [], worlds: [], bosses: [], stories: [], chapters: [] }, runs: 0, victories: 0, bestRound: 0, chapter: 0 };
}

export function canBuyUnlock(meta: MetaProgress, content: Content, unlockId: string): boolean {
  const unlock = content.unlocks.get(unlockId);
  return unlock.cost > 0 && !meta.unlocks.includes(unlockId) && meta.pearls >= unlock.cost;
}

export function buyUnlock(meta: MetaProgress, content: Content, unlockId: string): boolean {
  if (!canBuyUnlock(meta, content, unlockId)) return false;
  meta.pearls -= content.unlocks.get(unlockId).cost;
  meta.unlocks.push(unlockId);
  return true;
}

function addAll(list: string[], ids: Iterable<string>): void {
  for (const id of ids) if (!list.includes(id)) list.push(id);
}

/** Records what a run discovered (called during the run so the codex fills as you play). */
export function discover(meta: MetaProgress, codex: Partial<Codex>): void {
  addAll(meta.codex.units, codex.units ?? []);
  addAll(meta.codex.worlds, codex.worlds ?? []);
  addAll(meta.codex.bosses, codex.bosses ?? []);
  addAll(meta.codex.stories, codex.stories ?? []);
  addAll(meta.codex.chapters, codex.chapters ?? []);
}

/** Banks a finished (or abandoned) run: pearls, story unlocks and records. Returns pearls earned. */
export function bankRun(meta: MetaProgress, state: RunState, victory: boolean): number {
  const pearls = pearlsEarned(state);
  meta.pearls += pearls;
  meta.runs += 1;
  if (victory) meta.victories += 1;
  meta.bestRound = Math.max(meta.bestRound, state.roundIndex);
  addAll(meta.unlocks, state.earnedUnlocks);
  addAll(meta.codex.stories, state.stats.storiesSeen);
  addAll(meta.codex.chapters, state.stats.chaptersSeen);
  meta.chapter = Math.max(meta.chapter, state.chapter);
  return pearls;
}
