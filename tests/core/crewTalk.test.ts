// Crew talk: conditions, line selection, alerts, and the data/text consistency for every cabin line.
import { describe, expect, it } from 'vitest';
import { ALL_CREW_LINES, CAT_LINES, CREW_LINES, CREW_SPEAKERS } from '../../src/data/crew';
import { BossId, SpeakerId } from '../../src/data/ids';
import { RunFlag } from '../../src/core/content/story';
import {
  buildCrewContext,
  conditionHolds,
  CrewCond,
  CrewMemory,
  CrewPriority,
  hasNews,
  LastRound,
  lineEligible,
  pickCrewLine,
  type CrewContext,
  type CrewLine,
} from '../../src/core/run/crewTalk';
import { CREW_TEXT } from '../../src/i18n/en/crew';
import { isMissing, text } from '../../src/i18n';
import { content, planRun } from '../helpers';

const base: CrewContext = {
  zone: 0,
  runStart: false,
  hullFraction: 1,
  gold: 0,
  lastRound: LastRound.None,
  streak: 0,
  bossAhead: null,
  flags: [],
  chapter: 0,
};
const ctx = (patch: Partial<CrewContext> = {}): CrewContext => ({ ...base, ...patch });
const line = (id: string, priority: CrewLine['priority'] = CrewPriority.Generic, conditions: CrewLine['conditions'] = []): CrewLine => ({
  id,
  speaker: SpeakerId.Cook,
  priority,
  conditions,
});
const sequence = (values: number[]): (() => number) => {
  let index = 0;
  return () => values[index++ % values.length] ?? 0;
};

describe('crew conditions', () => {
  it('matches the zone, run start, hull, gold, last round, streaks, boss, flags and chapter', () => {
    expect(conditionHolds({ kind: CrewCond.Zone, zone: 1 }, ctx({ zone: 1 }))).toBe(true);
    expect(conditionHolds({ kind: CrewCond.Zone, zone: 1 }, ctx({ zone: 2 }))).toBe(false);
    expect(conditionHolds({ kind: CrewCond.RunStart }, ctx({ runStart: true }))).toBe(true);
    expect(conditionHolds({ kind: CrewCond.HullBelow, fraction: 0.5 }, ctx({ hullFraction: 0.4 }))).toBe(true);
    expect(conditionHolds({ kind: CrewCond.HullBelow, fraction: 0.5 }, ctx({ hullFraction: 0.5 }))).toBe(false);
    expect(conditionHolds({ kind: CrewCond.GoldAtLeast, amount: 30 }, ctx({ gold: 30 }))).toBe(true);
    expect(conditionHolds({ kind: CrewCond.LastRound, won: true }, ctx({ lastRound: LastRound.Won }))).toBe(true);
    expect(conditionHolds({ kind: CrewCond.LastRound, won: false }, ctx({ lastRound: LastRound.Won }))).toBe(false);
    expect(conditionHolds({ kind: CrewCond.Streak, won: true, count: 3 }, ctx({ streak: 3 }))).toBe(true);
    expect(conditionHolds({ kind: CrewCond.Streak, won: false, count: 2 }, ctx({ streak: -2 }))).toBe(true);
    expect(conditionHolds({ kind: CrewCond.Streak, won: false, count: 2 }, ctx({ streak: 2 }))).toBe(false);
    expect(conditionHolds({ kind: CrewCond.BossAhead }, ctx({ bossAhead: BossId.Kraken }))).toBe(true);
    expect(conditionHolds({ kind: CrewCond.BossAhead }, ctx())).toBe(false);
    expect(conditionHolds({ kind: CrewCond.BossAhead, bossId: BossId.Jormungandr }, ctx({ bossAhead: BossId.Kraken }))).toBe(false);
    expect(conditionHolds({ kind: CrewCond.Flag, flag: RunFlag.WickLamp }, ctx({ flags: [RunFlag.WickLamp] }))).toBe(true);
    expect(conditionHolds({ kind: CrewCond.ChapterAtLeast, chapter: 2 }, ctx({ chapter: 1 }))).toBe(false);
  });

  it('a line is eligible only when all its conditions hold', () => {
    const both = line('x', CrewPriority.News, [{ kind: CrewCond.Zone, zone: 1 }, { kind: CrewCond.RunStart }]);
    expect(lineEligible(both, ctx({ zone: 1 }))).toBe(false);
    expect(lineEligible(both, ctx({ zone: 1, runStart: true }))).toBe(true);
    expect(lineEligible(line('free'), ctx())).toBe(true);
  });
});

describe('crew line selection', () => {
  it('says the highest-priority unseen news line first, then marks it seen', () => {
    const lines = [line('calm'), line('warn', CrewPriority.News), line('alarm', CrewPriority.Urgent), line('later', CrewPriority.News)];
    const memory = new CrewMemory();
    expect(pickCrewLine(lines, ctx(), memory, sequence([0]))?.id).toBe('alarm');
    expect(memory.has('alarm')).toBe(true);
    expect(pickCrewLine(lines, ctx(), memory, sequence([0]))?.id).toBe('warn');
  });

  it('then picks unseen generic lines at random, and repeats once they are all said', () => {
    const lines = [line('a'), line('b')];
    const memory = new CrewMemory();
    expect(pickCrewLine(lines, ctx(), memory, sequence([0.9]))?.id).toBe('b');
    expect(pickCrewLine(lines, ctx(), memory, sequence([0.1]))?.id).toBe('a');
    const repeat = pickCrewLine(lines, ctx(), memory, sequence([0.9]));
    expect(['a', 'b']).toContain(repeat?.id);
  });

  it('skips lines whose conditions do not hold and returns null when nothing is eligible', () => {
    const lines = [line('zone2', CrewPriority.Urgent, [{ kind: CrewCond.Zone, zone: 2 }])];
    expect(pickCrewLine(lines, ctx({ zone: 0 }), new CrewMemory(), sequence([0]))).toBeNull();
    expect(pickCrewLine(lines, ctx({ zone: 2 }), new CrewMemory(), sequence([0]))?.id).toBe('zone2');
  });

  it('raises an alert only for an unseen eligible line above generic', () => {
    const memory = new CrewMemory();
    expect(hasNews([line('a')], ctx(), memory)).toBe(false);
    expect(hasNews([line('a'), line('n', CrewPriority.News)], ctx(), memory)).toBe(true);
    memory.add('n');
    expect(hasNews([line('n', CrewPriority.News)], ctx(), memory)).toBe(false);
  });
});

describe('crew snapshot from the run', () => {
  it('a fresh run starts at round 0 with no last result and no boss ahead', () => {
    const snapshot = buildCrewContext(planRun().state, content, null);
    expect(snapshot.runStart).toBe(true);
    expect(snapshot.zone).toBe(0);
    expect(snapshot.lastRound).toBe(LastRound.None);
    expect(snapshot.hullFraction).toBe(1);
  });
});

describe('crew data and text', () => {
  it('every cabin line has a unique id and written text', () => {
    const ids = ALL_CREW_LINES.map((entry) => entry.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const entry of ALL_CREW_LINES) {
      expect(isMissing(text.crew(entry.id)), entry.id).toBe(false);
      expect(text.crew(entry.id).length, entry.id).toBeLessThanOrEqual(140);
    }
    expect(Object.keys(CREW_TEXT).length).toBe(ids.length);
  });

  it('each crew member has 15 to 20 lines and an unconditional generic line', () => {
    for (const speaker of CREW_SPEAKERS) {
      const lines = CREW_LINES[speaker];
      expect(lines.length, speaker).toBeGreaterThanOrEqual(15);
      expect(lines.length, speaker).toBeLessThanOrEqual(20);
      expect(lines.some((entry) => entry.priority === CrewPriority.Generic && entry.conditions.length === 0), speaker).toBe(true);
      expect(text.speaker(speaker), speaker).toBeTruthy();
    }
  });

  it('the cat has six lines, each with a generic fallback', () => {
    expect(CAT_LINES.length).toBe(6);
    expect(CAT_LINES.some((entry) => entry.conditions.length === 0)).toBe(true);
  });
});
