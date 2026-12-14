import { describe, expect, it } from 'vitest';
import { botPlayRun } from '../../src/core/bot';
import { chapterKey } from '../../src/core/content/story';
import { WaveKind } from '../../src/core/content/wave';
import { Discovery, entriesOn, JournalKind, roundEntries, type JournalEntry, type RoundEntry } from '../../src/core/run/journal';
import { Run } from '../../src/core/run/run';
import { StoryId, WorldId } from '../../src/data/ids';
import { t, text } from '../../src/i18n';
import { chronicleSections, journeyStops } from '../../src/ui/game/chronicleText';
import { dayNumber, lootLine, pastDayText, pastLines, pastRoundText, pastStoryText } from '../../src/ui/game/logText';
import { content } from '../helpers';

const SEED = 7;

function roundOf(overrides: Partial<RoundEntry> = {}): RoundEntry {
  return {
    kind: JournalKind.Round,
    roundIndex: 3,
    label: '1-4',
    worldId: WorldId.KelpMaze,
    waveKind: WaveKind.Elite,
    bossId: null,
    won: true,
    hullLost: 0,
    dropGold: 0,
    income: 5,
    items: [],
    ...overrides,
  };
}

function firstChoice(storyId: string): { id: string; label: string } {
  const choice = content.stories.get(storyId).beats[0]?.choices[0];
  if (!choice) throw new Error(`no choice in ${storyId}`);
  return { id: choice.id, label: text.story(storyId)?.choices[choice.id]?.[0] ?? '' };
}

describe('past journal pages', () => {
  it('writes the day as the round number and the world it was in', () => {
    expect(dayNumber(3)).toBe(4);
    expect(pastDayText(roundOf())).toBe(t('log.past.day', { day: 4, world: text.worldName(WorldId.KelpMaze) }));
  });

  it('says the elites broke on our line and that nothing was lost but sleep', () => {
    expect(pastRoundText(roundOf({ won: true, waveKind: WaveKind.Elite }))).toBe(t('log.past.wonElite'));
    expect(t('log.past.wonElite')).toContain('lost nothing but sleep');
  });

  it('tells a lost round with what the hull took', () => {
    expect(pastRoundText(roundOf({ won: false, hullLost: 7, waveKind: WaveKind.Boss }))).toBe(`${t('log.past.lostBoss')} ${t('log.past.hull', { lost: 7 })}`);
  });

  it('names the choice a captain made in a story', () => {
    const choice = firstChoice(StoryId.WickShallows);
    const title = text.story(StoryId.WickShallows)?.title ?? '';
    expect(choice.label).not.toBe('');
    expect(pastStoryText({ kind: JournalKind.Story, roundIndex: 3, storyId: StoryId.WickShallows, beat: 0, choiceId: choice.id })).toBe(
      t('log.past.choice', { story: title, choice: choice.label }),
    );
    expect(pastStoryText({ kind: JournalKind.Story, roundIndex: 3, storyId: StoryId.WickShallows, beat: 0, choiceId: null })).toBe(
      t('log.past.heard', { story: title }),
    );
  });

  it('writes the loot as it was found, and nothing when there was none', () => {
    expect(lootLine({ dropItems: [], dropGold: 0 })).toBeNull();
    expect(lootLine({ dropItems: [], dropGold: 4 })).toBe(t('log.gold', { gold: 4 }));
  });

  it('builds a page from the entries of one round, in the order they happened', () => {
    const story: JournalEntry = { kind: JournalKind.Story, roundIndex: 3, storyId: StoryId.WickShallows, beat: 0, choiceId: null };
    const relic: JournalEntry = { kind: JournalKind.Discovery, roundIndex: 3, discovery: Discovery.Relic, id: 'anchor' };
    const lines = pastLines([story, relic, roundOf({ dropGold: 2 })]);
    expect(lines[0]).toBe(pastStoryText(story));
    expect(lines[1]).toBe(t('log.past.relic', { relic: text.augment('anchor') }));
    expect(lines[2]).toBe(t('log.past.wonElite'));
    expect(lines[3]).toBe(t('log.gold', { gold: 2 }));
  });

  it('writes a discovered boss as gone, and a chapter by its title', () => {
    const lines = pastLines([
      { kind: JournalKind.Discovery, roundIndex: 3, discovery: Discovery.BossDefeated, id: 'kraken' },
      { kind: JournalKind.Chapter, roundIndex: 3, chapter: 1 },
    ]);
    expect(lines).toEqual([
      t('log.past.bossDefeated', { boss: text.boss('kraken') }),
      t('log.past.chapter', { title: text.chapterTitle(chapterKey(1)) }),
    ]);
  });
});

describe('chronicle and journey', () => {
  it('has no sections for an empty journal', () => {
    expect(chronicleSections([])).toEqual([]);
  });

  it('summarises a played voyage with a tally of its rounds', () => {
    const run = botPlayRun(Run.create(content, SEED));
    const sections = chronicleSections(run.state.journal);
    const voyage = sections.find((section) => section.title === t('log.chronicle.voyage'));
    const rounds = roundEntries(run.state.journal);
    const won = rounds.filter((entry) => entry.won).length;
    expect(voyage?.lines).toEqual([
      t('log.chronicle.tally', { days: rounds.length, won, lost: rounds.length - won, gold: rounds.reduce((sum, entry) => sum + entry.dropGold + entry.income, 0) }),
    ]);
  });

  it('lists every boss the voyage met, with its outcome', () => {
    const run = botPlayRun(Run.create(content, SEED));
    const bosses = roundEntries(run.state.journal).filter((entry) => entry.bossId !== null);
    const section = chronicleSections(run.state.journal).find((entry) => entry.title === t('log.chronicle.bosses'));
    expect(section?.lines.length ?? 0).toBe(bosses.length);
  });

  it('maps one stop per fought day, flagging bosses and story days', () => {
    const run = botPlayRun(Run.create(content, SEED));
    const stops = journeyStops(run.state.journal, content);
    expect(stops.length).toBe(roundEntries(run.state.journal).length);
    expect(stops.filter((stop) => stop.boss).length).toBe(roundEntries(run.state.journal).filter((entry) => entry.waveKind === WaveKind.Boss).length);
    for (const stop of stops) {
      expect(entriesOn(run.state.journal, stop.roundIndex).some((entry) => entry.kind === JournalKind.Round)).toBe(true);
    }
  });

  it('stops the map at the round asked for', () => {
    const run = botPlayRun(Run.create(content, SEED));
    const first = roundEntries(run.state.journal)[0];
    expect(journeyStops(run.state.journal, content, first?.roundIndex ?? -1)).toHaveLength(1);
  });
});
