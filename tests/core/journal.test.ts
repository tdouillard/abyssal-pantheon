import { describe, expect, it } from 'vitest';
import { JOURNAL } from '../../src/config/balance';
import { botPlayRun } from '../../src/core/bot';
import { WaveKind } from '../../src/core/content/wave';
import { appendJournal, Discovery, entriesOn, JournalKind, roundEntries, type JournalEntry } from '../../src/core/run/journal';
import { beginRound } from '../../src/core/run/rounds';
import { roundInfo } from '../../src/core/run/route';
import { Run } from '../../src/core/run/run';
import { Phase } from '../../src/core/run/state';
import { Team } from '../../src/core/combat/types';
import { runSchema } from '../../src/platform/schemas';
import { content, planRun } from '../helpers';

const SEED = 7;

function playedRun(): Run {
  return botPlayRun(Run.create(content, SEED));
}

function bossRoundIndex(run: Run): number {
  return run.state.waves.findIndex((id) => content.waves.get(id).kind === WaveKind.Boss);
}

describe('voyage journal', () => {
  it('writes one round entry per fought round, matching the stats', () => {
    const run = playedRun();
    const rounds = roundEntries(run.state.journal);
    expect(rounds.length).toBe(run.state.stats.roundsWon + run.state.stats.roundsLost);
    expect(rounds.filter((entry) => entry.won).length).toBe(run.state.stats.roundsWon);
    rounds.forEach((entry, index) => expect(entry.roundIndex).toBe(rounds[index]?.roundIndex ?? -1));
  });

  it('records the world, wave kind and label of each round', () => {
    const run = playedRun();
    const first = roundEntries(run.state.journal)[0];
    expect(first?.label).toBe(roundInfo(content, 0)?.label);
    expect(first?.worldId).toBe(run.state.route[0]);
    expect(first?.waveKind).toBe(content.waves.get(run.state.waves[0] ?? '').kind);
  });

  it('only records story choices that exist on their story', () => {
    const run = playedRun();
    for (const entry of run.state.journal) {
      if (entry.kind !== JournalKind.Story || entry.choiceId === null) continue;
      const beat = content.stories.get(entry.storyId).beats[entry.beat];
      expect(beat?.choices.some((choice) => choice.id === entry.choiceId)).toBe(true);
    }
  });

  it('records the boss defeat and the boss round when a boss is beaten', () => {
    const run = planRun();
    const index = bossRoundIndex(run);
    expect(index).toBeGreaterThanOrEqual(0);
    run.state.roundIndex = index;
    beginRound(run.state, content);
    run.state.phase = Phase.Plan;
    const bossId = content.waves.get(run.state.waves[index] ?? '').bossId ?? '';
    run.finishCombat({
      winner: Team.Player,
      ticks: 0,
      survivors: { [Team.Player]: 1, [Team.Enemy]: 0 },
      deadPlayerUids: [],
      bonusGold: 0,
      damageByUid: {},
    });
    const round = roundEntries(run.state.journal).at(-1);
    expect(round).toMatchObject({ roundIndex: index, waveKind: WaveKind.Boss, bossId, won: true });
    expect(run.state.journal).toContainEqual(expect.objectContaining({ kind: JournalKind.Discovery, discovery: Discovery.BossDefeated, id: bossId }));
  });

  it('keeps the last report on the state so a reload can date the log', () => {
    const run = playedRun();
    expect(run.state.lastReport).not.toBeNull();
    const parsed = runSchema.parse(JSON.parse(JSON.stringify(run.state)));
    expect(parsed.lastReport).toEqual(JSON.parse(JSON.stringify(run.state.lastReport)));
    expect(parsed.journal).toEqual(JSON.parse(JSON.stringify(run.state.journal)));
  });

  it('loads an old save without a journal or last report', () => {
    const raw = JSON.parse(JSON.stringify(planRun().state)) as Record<string, unknown>;
    delete raw.journal;
    delete raw.lastReport;
    const parsed = runSchema.parse(raw);
    expect(parsed.journal).toEqual([]);
    expect(parsed.lastReport).toBeNull();
  });

  it('drops the oldest entries past the cap', () => {
    const journal: JournalEntry[] = [];
    const total = JOURNAL.maxEntries + 3;
    for (let index = 0; index < total; index++) appendJournal(journal, { kind: JournalKind.Chapter, roundIndex: index, chapter: 1 });
    expect(journal.length).toBe(JOURNAL.maxEntries);
    expect(journal[0]?.roundIndex).toBe(3);
  });

  it('groups entries by the round they happened on', () => {
    const run = playedRun();
    const round = roundEntries(run.state.journal)[0]?.roundIndex ?? -1;
    expect(entriesOn(run.state.journal, round).every((entry) => entry.roundIndex === round)).toBe(true);
    expect(entriesOn(run.state.journal, round).some((entry) => entry.kind === JournalKind.Round)).toBe(true);
  });
});
