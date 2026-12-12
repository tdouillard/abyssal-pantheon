// Side-story scheduling over many seeds: the per-run cap, no shared rounds, and a spread across the stages.
import { describe, expect, it } from 'vitest';
import { STORY } from '../../src/config/balance';
import { roundInfo } from '../../src/core/run/route';
import { Run } from '../../src/core/run/run';
import { content } from '../helpers';

const SEEDS = 300;
const MIN_AVERAGE_SIDE = 4;
const MIN_STAGE_COVERAGE = 0.75;

const spineIds = new Set(content.stories.all().filter((story) => story.spine).map((story) => story.id));

function sideStories(seed: number) {
  return Run.create(content, seed).state.stories.filter((progress) => !spineIds.has(progress.storyId));
}

describe('side story scheduling', () => {
  it('never schedules more side stories than the per-run limit', () => {
    for (let seed = 1; seed <= SEEDS; seed++) {
      expect(sideStories(seed).length, `seed ${seed}`).toBeLessThanOrEqual(STORY.maxPerRun);
    }
  });

  it('gives a run enough side stories for 30 to 60 minutes of play on average', () => {
    let total = 0;
    for (let seed = 1; seed <= SEEDS; seed++) total += sideStories(seed).length;
    expect(total / SEEDS).toBeGreaterThanOrEqual(MIN_AVERAGE_SIDE);
  });

  it('never puts two side stories on the same round', () => {
    for (let seed = 1; seed <= SEEDS; seed++) {
      const rounds = sideStories(seed).flatMap((progress) => progress.beatRounds);
      expect(new Set(rounds).size, `seed ${seed}`).toBe(rounds.length);
    }
  });

  it('spreads side stories over the stages, so most runs visit all three', () => {
    let covered = 0;
    for (let seed = 1; seed <= SEEDS; seed++) {
      const stages = new Set(sideStories(seed).map((progress) => roundInfo(content, progress.beatRounds[0] ?? 0)?.stageIndex));
      if (stages.size === content.stages.length) covered += 1;
    }
    expect(covered / SEEDS).toBeGreaterThanOrEqual(MIN_STAGE_COVERAGE);
  });
});
