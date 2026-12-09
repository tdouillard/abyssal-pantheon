// Story graph gate: validator on real data, validator on broken fixtures, and an exhaustive path walk through the real runtime.
import { describe, expect, it } from 'vitest';
import { AnchorKind, OutcomeKind, RunFlag, type StoryChoice, type StoryDef } from '../../src/core/content/story';
import { StoryIssueKind, validateStory, type StoryRefs } from '../../src/core/content/storyValidate';
import { validateSpine } from '../../src/core/content/storySpineValidate';
import { applyOutcomes } from '../../src/core/run/outcomes';
import { Run } from '../../src/core/run/run';
import { PendingKind, type Pending, type RunState, type StoryProgress } from '../../src/core/run/state';
import { choiceAvailable, fireStoryTrigger, resolveStoryBeat, storyPendings } from '../../src/core/run/stories';
import { SpecialItemId, SpecialWaveId, StoryId, TraitId, UnlockId } from '../../src/data/ids';
import { text } from '../../src/i18n';
import { SPINE } from '../../src/config/balance';
import { Rng } from '../../src/utils/rng';
import { content } from '../helpers';

const refs: StoryRefs = { ...content, text: text.story };
const WALK_SEED = 11;
const RICH_GOLD = 1000;
const MAX_TRIGGER_FIRES = 3;
const BASE_ROUND = 3;
const CARRIER_UID = 1;
const MAX_PATHS = 50000;
const SCHEDULE_SEEDS = 300;

const ids = (story: StoryDef): string[] => story.beats.flatMap((beat) => beat.choices.map((choice) => choice.id));
const free = (id: string, extra: Partial<StoryChoice> = {}): StoryChoice => ({ id, outcomes: [], ...extra });
const fixture = (beats: StoryDef['beats'], extra: Partial<StoryDef> = {}): StoryDef => ({
  id: StoryId.Lamplighter,
  speaker: 'wick',
  icon: '',
  accent: '',
  gradient: ['', ''],
  anchor: { kind: AnchorKind.Run },
  beats,
  ...extra,
});
const noText: StoryRefs = { ...content };
const kinds = (story: StoryDef, ctx: StoryRefs = noText): string[] => validateStory(story, ctx).map((issue) => issue.kind);

describe('validateStory on real data', () => {
  it.each(content.stories.all().map((story) => [story.id, story] as const))('%s has no issues', (_id, story) => {
    expect(validateStory(story, refs)).toEqual([]);
  });
});

describe('validateStory on broken fixtures', () => {
  it('flags a beat nobody can pick from', () => {
    const story = fixture([{ offset: 0, choices: [free('a', { requires: { minProgress: 5 } })] }]);
    expect(kinds(story)).toContain(StoryIssueKind.DeadEnd);
  });

  it('flags a beat whose choices all cost gold', () => {
    const story = fixture([{ offset: 0, choices: [free('a', { requires: { minGold: 3 } })] }]);
    expect(kinds(story)).toContain(StoryIssueKind.DeadEnd);
  });

  it('flags a choice that needs a pick from a later beat', () => {
    const story = fixture([
      { offset: 0, choices: [free('a'), free('b', { requires: { picked: 'c' } })] },
      { offset: 1, choices: [free('c')] },
    ]);
    expect(validateStory(story, noText).find((issue) => issue.choiceId === 'b')?.kind).toBe(StoryIssueKind.UnreachableChoice);
  });

  it('flags unknown ids in outcomes, requirements and the anchor', () => {
    const outcomes = [
      { kind: OutcomeKind.Unit, unitId: 'nope', star: 1 },
      { kind: OutcomeKind.Unlock, unlockId: 'nope' },
      { kind: OutcomeKind.Fight, waveId: 'nope', win: [{ kind: OutcomeKind.Item, itemId: 'nope' }], lose: [] },
      { kind: OutcomeKind.Flag, flag: RunFlag.TraitBonus, value: 1, ref: 'nope' },
    ] as const;
    const story = fixture([{ offset: 0, choices: [free('a', { outcomes, requires: { picked: 'zzz' } })] }], { anchor: { kind: AnchorKind.World, worldIds: ['nope'] } });
    const found = validateStory(story, noText).filter((issue) => issue.kind === StoryIssueKind.UnknownRef);
    expect(found.length).toBeGreaterThanOrEqual(6);
  });

  it('flags missing text, duplicate ids and bad offsets', () => {
    const story = fixture([
      { offset: 2, choices: [free('x'), free('x')] },
      { offset: 1, choices: [] },
    ]);
    expect(kinds(story, refs)).toEqual(expect.arrayContaining([StoryIssueKind.DuplicateId, StoryIssueKind.BadOffset, StoryIssueKind.MissingText]));
  });
});

function ownedBoard(state: RunState, story: StoryDef): RunState['board'] {
  const needs = story.beats.flatMap((beat) => beat.choices.flatMap((choice) => (choice.requires?.trait ? [choice.requires.trait] : [])));
  const units = needs.flatMap((need) => content.units.all().filter((unit) => unit.traits.includes(need.traitId)).slice(0, need.count));
  return units.map((unit, index) => ({ unit: { uid: state.nextUid++, defId: unit.id, star: 1, items: [] }, col: index, row: 0 }));
}

type StoryPending = Extract<Pending, { kind: typeof PendingKind.Story }>;

interface Walk {
  finals: RunState[];
  stalls: string[];
  paths: number;
}

/** Fresh run with only this story scheduled, its beats placed on consecutive known rounds. */
function startState(story: StoryDef): RunState {
  const state = Run.create(content, WALK_SEED).state;
  const first = story.beats[0]?.offset ?? 0;
  const progress: StoryProgress = {
    storyId: story.id,
    beatRounds: story.beats.map((beat) => BASE_ROUND + beat.offset - first),
    progress: 0,
    picks: {},
    carrierUid: null,
    done: false,
  };
  state.pending = [];
  state.stories = [progress];
  state.bench[0] = { uid: CARRIER_UID, defId: content.units.all()[0]?.id ?? '', star: 1, items: [] };
  return state;
}

/** Variants of the state before a beat: poor or rich, and with 0..N trigger events fired. */
function variants(story: StoryDef, state: RunState, index: number): RunState[] {
  const needs = (story.beats[index]?.choices ?? []).map((choice) => choice.requires ?? {});
  const gated = needs.some((need) => need.minGold !== undefined || need.trait !== undefined || need.flag !== undefined || need.unlock !== undefined);
  const fires = index > 0 && story.triggers ? Array.from({ length: MAX_TRIGGER_FIRES + 1 }, (_, count) => count) : [0];
  const unlockIds = needs.flatMap((need) => (need.unlock ? [need.unlock] : []));
  // Unlock gates are walked both ways: owned at run start, and earned during the run.
  const modes = gated ? (unlockIds.length > 0 ? ['poor', 'owned', 'earned'] : ['poor', 'owned']) : ['poor'];
  return modes.flatMap((mode) =>
    fires.map((count) => {
      const copy = structuredClone(state);
      const rich = mode !== 'poor';
      copy.gold = rich ? RICH_GOLD : 0;
      copy.board = rich ? ownedBoard(copy, story) : [];
      if (rich) {
        needs.forEach((need) => need.flag && (copy.flags[need.flag] = { value: 1, untilRound: Number.MAX_SAFE_INTEGER }));
        if (mode === 'owned') copy.unlocked = unlockIds;
        else copy.earnedUnlocks = unlockIds;
      }
      for (let fired = 0; fired < count; fired++) story.triggers?.forEach((entry) => fireStoryTrigger(copy, content, entry.on));
      return copy;
    }),
  );
}

/** Plays out every queued fight override as both a win and a loss. */
function settleFights(state: RunState, from: number, rng: Rng): RunState[] {
  const override = state.overrides[from];
  if (!override) return [state];
  const branches = override.win.length === 0 && override.lose.length === 0 ? [override.win] : [override.win, override.lose];
  return branches.flatMap((outcomes) => {
    const copy = structuredClone(state);
    applyOutcomes(copy, content, outcomes, rng);
    return settleFights(copy, from + 1, rng);
  });
}

function walkBeat(story: StoryDef, start: RunState, index: number, rng: Rng, walk: Walk): void {
  for (const state of variants(story, start, index)) {
    const progress = state.stories[0];
    const round = progress?.beatRounds[index];
    if (!progress || round === undefined) continue;
    state.roundIndex = round;
    const pendings = storyPendings(state, content).filter((pending) => pending.kind !== PendingKind.Augment && pending.kind !== PendingKind.Drift && pending.storyId === story.id);
    const pending = pendings.find((entry) => entry.kind === PendingKind.Story);
    if (pending?.kind !== PendingKind.Story) {
      walk.stalls.push(`beat ${index}: no story pending (done=${progress.done})`);
      continue;
    }
    if (pendings.some((entry) => entry.kind === PendingKind.Carrier)) progress.carrierUid = CARRIER_UID;
    const def = story.beats[index];
    const options = pending.choiceIds.length === 0 ? [null] : pending.choiceIds;
    const usable = options.filter((id) => id === null || choiceAvailable(state, content, progress, def?.choices.find((c) => c.id === id) ?? free(id)));
    if (usable.length === 0) walk.stalls.push(`beat ${index}: shown ${options.join(',')} but none affordable`);
    for (const id of usable) takeChoice(story, state, pending, id, index, rng, walk);
  }
}

function takeChoice(story: StoryDef, state: RunState, pending: StoryPending, id: string | null, index: number, rng: Rng, walk: Walk): void {
  const copy = structuredClone(state);
  if (!resolveStoryBeat(copy, content, pending, id, rng)) {
    walk.stalls.push(`beat ${index}: choice ${id} refused`);
    return;
  }
  for (const settled of settleFights(copy, 0, rng)) {
    const finished = settled.stories[0]?.done || index === story.beats.length - 1;
    if (finished) {
      walk.finals.push(settled);
      walk.paths++;
    } else walkBeat(story, settled, index + 1, rng, walk);
  }
}

function walkStory(story: StoryDef): Walk {
  const walk: Walk = { finals: [], stalls: [], paths: 0 };
  walkBeat(story, startState(story), 0, new Rng(WALK_SEED), walk);
  return walk;
}

type Payoff = readonly [label: string, test: (state: RunState) => boolean];

const hasFlag = (state: RunState, flag: RunFlag, ref?: string): boolean => Boolean(state.flags[flag]) && (ref === undefined || state.flags[flag]?.ref === ref);
const hasOverride = (state: RunState, waveId: string): boolean => state.overrides.some((entry) => entry.waveId === waveId);
const picked = (state: RunState, id: string): boolean => Boolean(state.stories[0]?.picks[id]);

/** What each story's `payoff` text promises, as checks on the final run state. */
const PAYOFFS: Record<string, readonly Payoff[]> = {
  [StoryId.BellOfYs]: [['unlocks the Ys realm', (s) => s.earnedUnlocks.includes(UnlockId.RealmYs)]],
  [StoryId.Lamplighter]: [['unlocks the Lamplighter', (s) => s.earnedUnlocks.includes(UnlockId.Lamplighter)]],
  [StoryId.Mutiny]: [
    ['trait bonus', (s) => hasFlag(s, RunFlag.TraitBonus, TraitId.MechDiver)],
    ['trait grudge', (s) => hasFlag(s, RunFlag.TraitCostPenalty, TraitId.MechDiver)],
  ],
  [StoryId.SirensBargain]: [
    ['echo of giving', (s) => picked(s, 'echoGive')],
    ['echo of refusing', (s) => picked(s, 'echoRefuse')],
  ],
  [StoryId.PoseidonsVault]: [['opens the vault realm', (s) => hasOverride(s, SpecialWaveId.RealmVault)]],
  [StoryId.Whalefall]: [
    ['economy: interest cap grows', (s) => s.interestCapBonus > 0],
    ['tempo: Bone Eater fight', (s) => hasOverride(s, SpecialWaveId.BoneEater)],
  ],
  [StoryId.Cartographer]: [['unlocks Atlantis', (s) => s.earnedUnlocks.includes(UnlockId.Atlantis)]],
  [StoryId.ShedSkin]: [
    ['craft: serpent scale', (s) => s.inventory.includes(SpecialItemId.WorldSerpentScale)],
    ['burn: boss haste', (s) => hasFlag(s, RunFlag.BossHaste)],
    ['cult: missing part', (s) => hasFlag(s, RunFlag.BossMissingPart)],
  ],
  [StoryId.StormFeather]: [
    ['intact carrier', (s) => s.inventory.includes(SpecialItemId.StormEmblem)],
    ['broken carrier', (s) => hasFlag(s, RunFlag.StormCurse)],
  ],
  [StoryId.SleepersDream]: [
    ['secret boss replaces the boss', (s) => hasOverride(s, SpecialWaveId.BossSleeper)],
    ['secret ending unlocked', (s) => s.earnedUnlocks.includes(UnlockId.SleeperEnding)],
    ['hidden ending is chapter 4', (s) => s.chapter === SPINE.hiddenChapter],
  ],
  [StoryId.WickShallows]: [
    ['lamp lent', (s) => hasFlag(s, RunFlag.WickLamp) && s.earnedUnlocks.includes(UnlockId.Lamplighter)],
    ['chapter 1 without the lamp', (s) => s.chapter === 1 && !hasFlag(s, RunFlag.WickLamp)],
    ['brushed off: no chapter', (s) => s.chapter === 0 && hasFlag(s, RunFlag.ExtraElite)],
  ],
  [StoryId.WickDeep]: [
    ['lamp reveals waves', (s) => s.chapter === 2 && hasFlag(s, RunFlag.RevealNextWave)],
    ['no lamp: chapter 2', (s) => s.chapter === 2 && !hasFlag(s, RunFlag.RevealNextWave)],
    ['sailed on: no chapter', (s) => s.chapter === 0],
  ],
  [StoryId.WickMythic]: [
    ['chapter 3 reached', (s) => s.chapter === 3],
    ['left dark: no chapter', (s) => s.chapter === 0 && hasFlag(s, RunFlag.ExtraElite)],
  ],
};

describe('story path walk', () => {
  it('has a payoff table for every story', () => {
    expect(Object.keys(PAYOFFS).sort()).toEqual(content.stories.all().map((story) => story.id).sort());
  });

  it.each(content.stories.all().map((story) => [story.id, story] as const))('%s: no stall, payoffs reachable', (id, story) => {
    const walk = walkStory(story);
    expect(walk.stalls, `${id} stalls`).toEqual([]);
    expect(walk.paths, `${id} path count`).toBeGreaterThan(0);
    expect(walk.paths, `${id} path explosion`).toBeLessThan(MAX_PATHS);
    for (const [label, test] of PAYOFFS[id] ?? []) {
      expect(walk.finals.some(test), `${id}: payoff "${label}" never occurs`).toBe(true);
    }
  });

  it('every choice id is picked on some path', () => {
    for (const story of content.stories.all()) {
      const walk = walkStory(story);
      const seen = new Set(walk.finals.flatMap((state) => Object.keys(state.stories[0]?.picks ?? {})));
      expect(ids(story).filter((id) => !seen.has(id)), story.id).toEqual([]);
    }
  });

  it('every story can be scheduled on some seed', () => {
    const scheduled = new Set<string>();
    for (let seed = 1; seed <= SCHEDULE_SEEDS; seed++) {
      const state = Run.create(content, seed).state;
      state.stories.forEach((progress) => scheduled.add(progress.storyId));
    }
    expect([...scheduled].sort()).toEqual(content.stories.all().map((story) => story.id).sort());
  });
});

describe('story spine', () => {
  const spine = content.stories.all().filter((story) => story.spine);

  it('passes the spine validator on real data', () => {
    expect(validateSpine(content.stories.all(), content.stages)).toEqual([]);
  });

  it('flags a spine with a missing chapter or a wrong zone', () => {
    const [first, second] = spine;
    const moved = { ...second, anchor: { kind: AnchorKind.StageRound, stage: 0, round: 1 } } as StoryDef;
    const found = validateSpine(first ? [first, moved] : [], content.stages);
    expect(found.map((issue) => issue.kind)).toContain(StoryIssueKind.SpineLayout);
    expect(found.length).toBeGreaterThanOrEqual(2);
  });

  it('flags a chapter outcome that is out of range or not the story chapter', () => {
    const wrong = fixture([{ offset: 0, choices: [free('a', { outcomes: [{ kind: OutcomeKind.Chapter, amount: 2 }] })] }], { spine: { chapter: 1 } });
    expect(kinds(wrong)).toContain(StoryIssueKind.BadChapter);
  });

  it('schedules every spine beat on every seed, on the fixed rounds', () => {
    for (let seed = 1; seed <= SCHEDULE_SEEDS; seed++) {
      const ids = Run.create(content, seed).state.stories.map((progress) => progress.storyId);
      expect(ids, `seed ${seed}`).toEqual(expect.arrayContaining(spine.map((story) => story.id)));
    }
    const rounds = Run.create(content, 1).state.stories.filter((progress) => spine.some((story) => story.id === progress.storyId)).map((progress) => progress.beatRounds[0]);
    expect(rounds).toEqual([4, 10, 23]);
  });

  it('does not count spine stories against the random story limit', () => {
    const state = Run.create(content, 3).state;
    const random = state.stories.filter((progress) => !spine.some((story) => story.id === progress.storyId));
    expect(random.length).toBeLessThanOrEqual(2);
  });

  it('opens the wake choice with the lamp from an earlier run or earned this run, not otherwise', () => {
    const story = content.stories.get(StoryId.SleepersDream);
    const wake = story.beats[3]?.choices.find((choice) => choice.id === 'wake');
    const progress = { ...startState(story).stories[0], progress: 3 } as StoryProgress;
    const owned = startState(story);
    owned.unlocked = [UnlockId.Lamplighter];
    const earned = startState(story);
    earned.earnedUnlocks = [UnlockId.Lamplighter];
    expect(wake && choiceAvailable(startState(story), content, progress, wake)).toBe(false);
    expect(wake && choiceAvailable(owned, content, progress, wake)).toBe(true);
    expect(wake && choiceAvailable(earned, content, progress, wake)).toBe(true);
  });

  it('keeps the later Wick beats when the first beat was waved off', () => {
    const state = startState(content.stories.get(StoryId.WickDeep));
    state.roundIndex = state.stories[0]?.beatRounds[0] ?? 0;
    const pending = storyPendings(state, content).find((entry) => entry.kind === PendingKind.Story);
    expect(pending?.kind === PendingKind.Story && pending.choiceIds).toEqual(['raise', 'shutter', 'sail']);
  });
});
