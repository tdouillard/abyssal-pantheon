// The voyage journal: a compact, serializable record of rounds, story beats, chapters and discoveries.
import { JOURNAL } from '../../config/balance';
import type { WaveKind } from '../content/wave';

export const JournalKind = { Round: 'round', Story: 'story', Discovery: 'discovery', Chapter: 'chapter' } as const;
export type JournalKind = (typeof JournalKind)[keyof typeof JournalKind];

export const Discovery = {
  Realm: 'realm',
  Relic: 'relic',
  Unlock: 'unlock',
  BossReplaced: 'bossReplaced',
  BossDefeated: 'bossDefeated',
} as const;
export type Discovery = (typeof Discovery)[keyof typeof Discovery];

/** One fought round: where, what kind of wave, how it went, and what it paid. */
export interface RoundEntry {
  kind: typeof JournalKind.Round;
  roundIndex: number;
  label: string;
  worldId: string;
  waveKind: WaveKind;
  bossId: string | null;
  won: boolean;
  hullLost: number;
  dropGold: number;
  income: number;
  items: string[];
}

/** A story beat resolved on a round. `choiceId` is null for beats that only tell the story. */
export interface StoryEntry {
  kind: typeof JournalKind.Story;
  roundIndex: number;
  storyId: string;
  beat: number;
  choiceId: string | null;
}

export interface DiscoveryEntry {
  kind: typeof JournalKind.Discovery;
  roundIndex: number;
  discovery: Discovery;
  /** A world id (realm), augment id (relic), unlock id, or boss id. */
  id: string;
}

export interface ChapterEntry {
  kind: typeof JournalKind.Chapter;
  roundIndex: number;
  chapter: number;
}

export type JournalEntry = RoundEntry | StoryEntry | DiscoveryEntry | ChapterEntry;

/** The part of a run the journal reads and writes. Structural, so run state imports nothing from here. */
export interface JournalHost {
  journal: JournalEntry[];
  roundIndex: number;
}

/** Appends an entry, dropping the oldest ones past the cap. */
export function appendJournal(journal: JournalEntry[], entry: JournalEntry): void {
  journal.push(entry);
  const excess = journal.length - JOURNAL.maxEntries;
  if (excess > 0) journal.splice(0, excess);
}

export function noteRound(host: JournalHost, entry: Omit<RoundEntry, 'kind' | 'roundIndex'>): void {
  appendJournal(host.journal, { kind: JournalKind.Round, roundIndex: host.roundIndex, ...entry });
}

export function noteStory(host: JournalHost, storyId: string, beat: number, choiceId: string | null): void {
  appendJournal(host.journal, { kind: JournalKind.Story, roundIndex: host.roundIndex, storyId, beat, choiceId });
}

export function noteChapter(host: JournalHost, chapter: number): void {
  appendJournal(host.journal, { kind: JournalKind.Chapter, roundIndex: host.roundIndex, chapter });
}

export function discover(host: JournalHost, discovery: Discovery, id: string): void {
  appendJournal(host.journal, { kind: JournalKind.Discovery, roundIndex: host.roundIndex, discovery, id });
}

/** Every fought round, oldest first. */
export function roundEntries(journal: readonly JournalEntry[]): RoundEntry[] {
  return journal.filter((entry): entry is RoundEntry => entry.kind === JournalKind.Round);
}

/** Every entry recorded on one round, in the order it happened. */
export function entriesOn(journal: readonly JournalEntry[], roundIndex: number): JournalEntry[] {
  return journal.filter((entry) => entry.roundIndex === roundIndex);
}
