// Pure data for the captain's log's voyage pages: the chronicle sections and the stops on the journey map. No DOM, so it is unit-tested.
import type { Content } from '../../core/content';
import { chapterKey } from '../../core/content/story';
import type { Motif } from '../../core/content/world';
import { WaveKind } from '../../core/content/wave';
import { Discovery, JournalKind, roundEntries, type DiscoveryEntry, type JournalEntry, type RoundEntry, type StoryEntry } from '../../core/run/journal';
import { t, text, type UiKey } from '../../i18n';

export interface ChronicleSection {
  readonly title: string;
  readonly lines: string[];
}

/** One day on the journey map: its world's motif, and whether it held a boss or a story beat. */
export interface JourneyStop {
  readonly roundIndex: number;
  readonly motif: Motif;
  readonly boss: boolean;
  readonly story: boolean;
  readonly won: boolean;
}

function isStory(entry: JournalEntry): entry is StoryEntry {
  return entry.kind === JournalKind.Story;
}

function isDiscovery(discovery: (typeof Discovery)[keyof typeof Discovery]): (entry: JournalEntry) => entry is DiscoveryEntry {
  return (entry): entry is DiscoveryEntry => entry.kind === JournalKind.Discovery && entry.discovery === discovery;
}

function chapterLines(journal: readonly JournalEntry[]): string[] {
  return journal.flatMap((entry) => (entry.kind === JournalKind.Chapter ? [text.chapterTitle(chapterKey(entry.chapter))] : []));
}

function taleLine(entry: StoryEntry): string {
  const story = text.story(entry.storyId);
  const title = story?.title ?? entry.storyId;
  if (entry.choiceId === null) return t('log.chronicle.heard', { story: title });
  return t('log.chronicle.choice', { story: title, choice: story?.choices[entry.choiceId]?.[0] ?? entry.choiceId });
}

function bossLine(entry: RoundEntry): string | null {
  if (entry.bossId === null) return null;
  return t(entry.won ? 'log.chronicle.bossSunk' : 'log.chronicle.bossDrove', { boss: text.boss(entry.bossId) });
}

function voyageLine(journal: readonly JournalEntry[]): string[] {
  const rounds = roundEntries(journal);
  if (rounds.length === 0) return [];
  const won = rounds.filter((entry) => entry.won).length;
  const gold = rounds.reduce((sum, entry) => sum + entry.dropGold + entry.income, 0);
  return [t('log.chronicle.tally', { days: rounds.length, won, lost: rounds.length - won, gold })];
}

function section(key: UiKey, lines: string[]): ChronicleSection {
  return { title: t(key), lines };
}

function discoveredNames(journal: readonly JournalEntry[], discovery: (typeof Discovery)[keyof typeof Discovery], name: (id: string) => string): string[] {
  return journal.filter(isDiscovery(discovery)).map((entry) => name(entry.id));
}

/** The chronicle's sections, skipping empty ones. An empty journal gives no sections. */
export function chronicleSections(journal: readonly JournalEntry[]): ChronicleSection[] {
  const sections = [
    section('log.chronicle.chapters', chapterLines(journal)),
    section('log.chronicle.tales', journal.filter(isStory).map(taleLine)),
    section('log.chronicle.bosses', roundEntries(journal).flatMap((entry) => bossLine(entry) ?? [])),
    section('log.chronicle.relics', discoveredNames(journal, Discovery.Relic, (id) => text.augment(id))),
    section('log.chronicle.realms', discoveredNames(journal, Discovery.Realm, (id) => text.worldName(id))),
    section('log.chronicle.voyage', voyageLine(journal)),
  ];
  return sections.filter((entry) => entry.lines.length > 0);
}

/** The days sailed so far, up to and including `throughRound` (all of them by default), oldest first. */
export function journeyStops(journal: readonly JournalEntry[], content: Content, throughRound = Number.POSITIVE_INFINITY): JourneyStop[] {
  const storyRounds = new Set(journal.filter(isStory).map((entry) => entry.roundIndex));
  return roundEntries(journal)
    .filter((entry) => entry.roundIndex <= throughRound)
    .map((entry) => ({
      roundIndex: entry.roundIndex,
      motif: content.worlds.get(entry.worldId).motif,
      boss: entry.waveKind === WaveKind.Boss,
      story: storyRounds.has(entry.roundIndex),
      won: entry.won,
    }));
}
