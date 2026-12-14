import { describe, expect, it } from 'vitest';
import { STORY } from '../../src/config/balance';
import { botPlayRun } from '../../src/core/bot';
import { roundInfo, totalRounds } from '../../src/core/run/route';
import { Run } from '../../src/core/run/run';
import { PendingKind, Phase, RunOutcome, type RunState } from '../../src/core/run/state';
import { content, planRun } from '../helpers';

/** Bot runs take about 1.5 s each, so a 5 s default timeout flakes under parallel load. */
const BOT_RUN_TIMEOUT_MS = 30_000;

describe('run loop', () => {
  it('has 25 rounds over 3 stages, ending on boss rounds', () => {
    expect(totalRounds(content)).toBe(25);
    expect(roundInfo(content, 0)?.label).toBe('1-1');
    expect(roundInfo(content, 24)?.label).toBe('3-9');
  });

  it(
    'plays complete runs to victory or defeat',
    () => {
      for (const seed of [1, 2, 3]) {
        const run = botPlayRun(Run.create(content, seed));
        expect(run.state.phase).toBe(Phase.Ended);
        expect([RunOutcome.Victory, RunOutcome.Defeat]).toContain(run.state.outcome);
      }
    },
    BOT_RUN_TIMEOUT_MS,
  );

  it(
    'is fully deterministic for a seed',
    () => {
      const a = botPlayRun(Run.create(content, 21)).state;
      const b = botPlayRun(Run.create(content, 21)).state;
      expect(a).toEqual(b);
    },
    BOT_RUN_TIMEOUT_MS,
  );

  it(
    'resumes identically from a JSON save',
    () => {
      const run = Run.create(content, 33);
      const saved = JSON.parse(JSON.stringify(run.state)) as RunState;
      const resumed = new Run(content, saved);
      expect(botPlayRun(resumed).state).toEqual(botPlayRun(run).state);
    },
    BOT_RUN_TIMEOUT_MS,
  );

  it('loses Hull on a defeat and ends the run at 0', () => {
    const run = planRun();
    run.state.hull = 1;
    const sim = run.startCombat();
    expect(sim).not.toBeNull();
    const report = run.finishCombat(sim!.run());
    expect(report.won).toBe(false);
    run.next();
    expect(run.state.outcome).toBe(RunOutcome.Defeat);
  });

  it(
    'offers augments and Treasure Drift on their rounds',
    () => {
      const run = planRun();
      const kinds = new Set<string>();
      while (run.state.roundIndex < 6 && run.state.phase !== Phase.Ended) {
        run.state.pending.forEach((pending) => kinds.add(pending.kind));
        while (run.state.pending.length > 0) {
          const pending = run.state.pending[0];
          run.choose(pending?.kind === PendingKind.Story ? (pending.choiceIds[0] ?? null) : 0);
        }
        run.state.hull = 100;
        const sim = run.startCombat();
        if (sim) run.finishCombat(sim.run());
        run.next();
      }
      expect(kinds.has(PendingKind.Augment)).toBe(true);
      expect(kinds.has(PendingKind.Drift)).toBe(true);
    },
    BOT_RUN_TIMEOUT_MS,
  );

  it('schedules at most the per-run side story limit without shared rounds (spine stories are exempt)', () => {
    for (let seed = 1; seed < 40; seed++) {
      const stories = Run.create(content, seed).state.stories.filter((story) => !content.stories.get(story.storyId).spine);
      expect(stories.length).toBeLessThanOrEqual(STORY.maxPerRun);
      const rounds = stories.flatMap((story) => story.beatRounds);
      expect(new Set(rounds).size).toBe(rounds.length);
    }
  });
});
