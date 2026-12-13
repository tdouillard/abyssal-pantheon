// Boss branches: each swap lands on its boss, Tiamat and the Sleeper exclude each other, and echoes need their memory flag.
import { describe, expect, it } from 'vitest';
import { RunFlag, type StoryChoice } from '../../src/core/content/story';
import { WaveKind } from '../../src/core/content/wave';
import { applyOutcomes } from '../../src/core/run/outcomes';
import { waveFor } from '../../src/core/run/route';
import type { RunState, StoryProgress } from '../../src/core/run/state';
import { choiceAvailable } from '../../src/core/run/stories';
import { SpecialWaveId, StoryId, UnlockId } from '../../src/data/ids';
import { Rng } from '../../src/utils/rng';
import { content, planRun } from '../helpers';

const FOREVER = Number.MAX_SAFE_INTEGER;
const MIN_CHOICES = 3;
const SCYLLA_ROUND = 7;
const LEVIATHAN_ROUND = 15;
const TIAMAT_ROUND = 24;

function choiceOf(storyId: string, beat: number, choiceId: string): StoryChoice {
  const choice = content.stories.get(storyId).beats[beat]?.choices.find((entry) => entry.id === choiceId);
  if (!choice) throw new Error(`no choice ${choiceId} in ${storyId} beat ${beat}`);
  return choice;
}

function progressFor(storyId: string, picks: Record<string, number> = {}, progress = 0): StoryProgress {
  return { storyId, beatRounds: [], progress, picks, carrierUid: null, done: false };
}

/** Plays a choice's outcomes on a fresh run standing on `round`, then returns the state. */
function resolve(storyId: string, beat: number, choiceId: string, round: number): RunState {
  const state = planRun().state;
  state.roundIndex = round;
  applyOutcomes(state, content, choiceOf(storyId, beat, choiceId).outcomes, new Rng(3));
  return state;
}

describe('decision beats', () => {
  it('every player decision offers at least three choices', () => {
    const thin = content.stories.all().flatMap((story) =>
      story.beats.flatMap((beat, index) => (!beat.auto && beat.choices.length > 0 && beat.choices.length < MIN_CHOICES ? [`${story.id} beat ${index}`] : [])),
    );
    expect(thin).toEqual([]);
  });
});

describe('boss branches', () => {
  it('Strait of Teeth: only running the teeth offers the fight with Scylla', () => {
    const state = planRun().state;
    const fight = choiceOf(StoryId.StraitOfTeeth, 1, 'fight');
    expect(choiceAvailable(state, content, progressFor(StoryId.StraitOfTeeth, { toll: 1 }), fight)).toBe(false);
    expect(choiceAvailable(state, content, progressFor(StoryId.StraitOfTeeth, { teeth: 1 }), fight)).toBe(true);
  });

  it.each([
    ['Scylla replaces the Kraken', StoryId.StraitOfTeeth, 1, 'fight', SCYLLA_ROUND - 2, SCYLLA_ROUND, SpecialWaveId.BossScylla],
    ['Leviathan replaces Jormungandr', StoryId.LongSong, 1, 'answer', LEVIATHAN_ROUND - 1, LEVIATHAN_ROUND, SpecialWaveId.BossLeviathan],
    ['Tiamat replaces Quetzalcoatl', StoryId.BrineMother, 1, 'answer', TIAMAT_ROUND - 5, TIAMAT_ROUND, SpecialWaveId.BossTiamat],
    ['the Sleeper replaces Quetzalcoatl', StoryId.SleepersDream, 3, 'wake', TIAMAT_ROUND - 4, TIAMAT_ROUND, SpecialWaveId.BossSleeper],
  ])('%s', (_label, storyId, beat, choiceId, fromRound, bossRound, waveId) => {
    const state = resolve(storyId, beat, choiceId, fromRound);
    expect(waveFor(state, content, bossRound).kind).toBe(WaveKind.Boss);
    expect(waveFor(state, content, bossRound).id).toBe(waveId);
  });

  it('Tiamat and the Sleeper cannot both replace the final boss (Tiamat first)', () => {
    const state = planRun().state;
    state.unlocked = [UnlockId.Lamplighter];
    const brine = progressFor(StoryId.BrineMother, { drink: 1 }, 1);
    const dream = progressFor(StoryId.SleepersDream, {}, 3);
    const answer = choiceOf(StoryId.BrineMother, 1, 'answer');
    const wake = choiceOf(StoryId.SleepersDream, 3, 'wake');
    expect(choiceAvailable(state, content, brine, answer) && choiceAvailable(state, content, dream, wake)).toBe(true);
    applyOutcomes(state, content, answer.outcomes, new Rng(3));
    expect(choiceAvailable(state, content, dream, wake)).toBe(false);
    expect(choiceAvailable(state, content, brine, answer)).toBe(false);
  });

  it('Tiamat and the Sleeper cannot both replace the final boss (the Sleeper first)', () => {
    const state = planRun().state;
    state.unlocked = [UnlockId.Lamplighter];
    const brine = progressFor(StoryId.BrineMother, { drink: 1 }, 1);
    const dream = progressFor(StoryId.SleepersDream, {}, 3);
    applyOutcomes(state, content, choiceOf(StoryId.SleepersDream, 3, 'wake').outcomes, new Rng(3));
    expect(choiceAvailable(state, content, brine, choiceOf(StoryId.BrineMother, 1, 'answer'))).toBe(false);
    expect(choiceAvailable(state, content, dream, choiceOf(StoryId.SleepersDream, 3, 'wake'))).toBe(false);
  });

  it.each([
    ['the choir owes a debt', StoryId.ChoirBelow, 1, 'answerDebt', RunFlag.SongOwed],
    ['the Long Song hears the Ys bell', StoryId.LongSong, 1, 'ringYs', RunFlag.BellRung],
    ['the brine accepts the tithe', StoryId.BrineMother, 1, 'oath', RunFlag.TideOath],
    ['the brine sees Wick\'s lamp', StoryId.BrineMother, 1, 'lamp', RunFlag.WickLamp],
    ['the dream hears the sirens', StoryId.SleepersDream, 3, 'sing', RunFlag.SongOwed],
  ])('echo: %s', (_label, storyId, beat, choiceId, flag) => {
    const state = planRun().state;
    const progress = progressFor(storyId);
    const choice = choiceOf(storyId, beat, choiceId);
    expect(choiceAvailable(state, content, progress, choice)).toBe(false);
    state.flags[flag] = { value: 1, untilRound: FOREVER };
    expect(choiceAvailable(state, content, progress, choice)).toBe(true);
  });
});
