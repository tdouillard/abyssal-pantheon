import { describe, expect, it } from 'vitest';
import { RunFlag } from '../../src/core/content/story';
import { WaveKind } from '../../src/core/content/wave';
import { beginRound } from '../../src/core/run/rounds';
import { waveFor } from '../../src/core/run/route';
import { PendingKind, Phase, type StoryProgress } from '../../src/core/run/state';
import { SpecialWaveId, StoryId, UnitId, UnlockId } from '../../src/data/ids';
import { benchUnit, content, planRun } from '../helpers';
import type { Run } from '../../src/core/run/run';

/** Forces a story to start on the current round. */
function startStory(run: Run, storyId: string): StoryProgress {
  const def = content.stories.get(storyId);
  const progress: StoryProgress = {
    storyId,
    beatRounds: def.beats.map((beat) => run.state.roundIndex + beat.offset - (def.beats[0]?.offset ?? 0)),
    progress: 0,
    picks: {},
    carrierUid: null,
    done: false,
  };
  run.state.stories = [progress];
  beginRound(run.state, content);
  run.state.pending = run.state.pending.filter((pending) => pending.kind === PendingKind.Story || pending.kind === PendingKind.Carrier);
  run.state.phase = run.state.pending.length > 0 ? Phase.Choice : Phase.Plan;
  return progress;
}

describe('stories', () => {
  it('every non-auto beat with choices offers at least one free choice', () => {
    for (const story of content.stories.all()) {
      story.beats.forEach((beat, index) => {
        if (beat.auto || beat.choices.length === 0) return;
        const free = beat.choices.some((choice) => !choice.requires);
        expect(free, `${story.id} beat ${index}`).toBe(true);
      });
    }
  });

  it('Bell of Ys: silencing the bell pays gold and ends the story', () => {
    const run = planRun(3, 0);
    const progress = startStory(run, StoryId.BellOfYs);
    run.choose(null);
    for (let beat = 1; beat < 3; beat++) {
      run.state.roundIndex += 1;
      beginRound(run.state, content);
      const pending = run.state.pending.find((entry) => entry.kind === PendingKind.Story);
      expect(pending).toBeDefined();
      run.state.pending = pending ? [pending] : [];
      run.state.phase = Phase.Choice;
      const gold = run.state.gold;
      run.choose(beat === 2 ? 'silence' : null);
      if (beat === 2) expect(run.state.gold).toBe(gold + 12);
    }
    expect(progress.done).toBe(true);
  });

  it('Bell of Ys: ringing turns the round into the Choir fight', () => {
    const run = planRun();
    startStory(run, StoryId.BellOfYs);
    run.state.pending = [{ kind: PendingKind.Story, storyId: StoryId.BellOfYs, beat: 2, choiceIds: ['ring', 'silence', 'dive'], auto: false }];
    run.choose('ring');
    expect(waveFor(run.state, content).id).toBe(SpecialWaveId.Choir);
  });

  it('hides choices gated on progress and refuses unaffordable ones', () => {
    const run = planRun(3, 0);
    startStory(run, StoryId.Lamplighter);
    run.state.pending = [];
    run.state.roundIndex += 1;
    beginRound(run.state, content);
    const pending = run.state.pending.find((entry) => entry.kind === PendingKind.Story);
    expect(pending?.kind === PendingKind.Story && pending.choiceIds).toEqual(['light', 'wait', 'rest']);
    run.state.pending = pending ? [pending] : [];
    expect(run.choose('light').ok).toBe(false);
    expect(run.choose('wait').ok).toBe(true);
  });

  it('Shed Skin: the cult removes a boss coil', () => {
    const run = planRun();
    startStory(run, StoryId.ShedSkin);
    run.choose('cult');
    expect(run.state.flags[RunFlag.BossMissingPart]?.ref).toBe('leftCoil');
  });

  it("Sleeper's Dream: full madness replaces the final boss", () => {
    const run = planRun();
    run.state.roundIndex = 20;
    run.state.unlocked = [UnlockId.Lamplighter];
    const progress = startStory(run, StoryId.SleepersDream);
    progress.progress = 3;
    run.state.pending = [{ kind: PendingKind.Story, storyId: StoryId.SleepersDream, beat: 3, choiceIds: ['wake', 'accept', 'refuse'], auto: false }];
    run.state.phase = Phase.Choice;
    expect(run.choose('wake').ok).toBe(true);
    const boss = waveFor(run.state, content, 24);
    expect(boss.kind).toBe(WaveKind.Boss);
    expect(boss.id).toBe(SpecialWaveId.BossSleeper);
  });

  it('Storm-Feather: the carrier is chosen and blessed when the feather arrives intact', () => {
    const run = planRun();
    const unit = benchUnit(run, UnitId.ReefWarden);
    const progress = startStory(run, StoryId.StormFeather);
    expect(run.state.pending.map((entry) => entry.kind)).toEqual([PendingKind.Story, PendingKind.Carrier]);
    run.choose(null);
    run.choose(unit.uid);
    expect(progress.carrierUid).toBe(unit.uid);
    run.state.pending = [{ kind: PendingKind.Story, storyId: StoryId.StormFeather, beat: 2, choiceIds: ['intact'], auto: true }];
    run.state.phase = Phase.Choice;
    run.choose('intact');
    expect(run.state.flags[RunFlag.CarrierHaste]?.ref).toBe(String(unit.uid));
  });
});
