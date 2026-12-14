// Story engine: schedules stories on the route, queues their beats and resolves choices.
import { STORY } from '../../config/balance';
import type { Rng } from '../../utils/rng';
import type { Content } from '../content';
import { AnchorKind, chapterKey, type StoryChoice, type StoryDef, type StoryTrigger } from '../content/story';
import { traitStatuses } from '../traits';
import { noteStory } from './journal';
import { applyOutcomes } from './outcomes';
import { roundInfo, totalRounds } from './route';
import { PendingKind, type Pending, type RunState, type StoryProgress } from './state';

function anchorRound(content: Content, story: StoryDef, route: readonly string[], waves: readonly string[]): number {
  const anchor = story.anchor;
  if (anchor.kind === AnchorKind.Run) return 0;
  if (anchor.kind === AnchorKind.StageRound) return stageRoundIndex(content, anchor.stage, anchor.round);
  if (anchor.kind === AnchorKind.Boss) return waves.indexOf(anchor.bossWaveId);
  return route.findIndex((worldId) => anchor.worldIds.includes(worldId));
}

/** Global index of a stage's round, or -1 when the stage or round does not exist. */
function stageRoundIndex(content: Content, stage: number, round: number): number {
  const target = content.stages[stage];
  if (!target || round < 0 || round >= target.rounds.length) return -1;
  return content.stages.slice(0, stage).reduce((sum, entry) => sum + entry.rounds.length, 0) + round;
}

/**
 * Spine stories always run on their fixed rounds (sharing a round with a side story is fine). Then random side stories
 * fill up to the per-run limit: first at most a fair share per stage, then whatever still fits.
 */
export function scheduleStories(content: Content, route: readonly string[], waves: readonly string[], rng: Rng): StoryProgress[] {
  const total = totalRounds(content);
  const usedRounds = new Set<number>();
  const scheduled: StoryProgress[] = [];
  const all = content.stories.all();
  const place = (story: StoryDef): boolean => {
    const anchor = anchorRound(content, story, route, waves);
    const beatRounds = story.beats.map((beat) => anchor + beat.offset);
    const fits = anchor >= 0 && beatRounds.every((round) => round >= 0 && round < total && (story.spine || !usedRounds.has(round)));
    if (!fits) return false;
    if (!story.spine) beatRounds.forEach((round) => usedRounds.add(round));
    scheduled.push({ storyId: story.id, beatRounds, progress: 0, picks: {}, carrierUid: null, done: false });
    return true;
  };
  all.filter((story) => story.spine).forEach(place);
  const stageOf = (story: StoryDef): number => roundInfo(content, anchorRound(content, story, route, waves))?.stageIndex ?? 0;
  const fairShare = Math.ceil(STORY.maxPerRun / Math.max(1, content.stages.length));
  const stageCounts = new Map<number, number>();
  let random = 0;
  const candidates = rng.shuffle(all.filter((entry) => !entry.spine));
  for (const capped of [true, false]) {
    for (const story of candidates) {
      const stage = stageOf(story);
      const count = stageCounts.get(stage) ?? 0;
      const taken = scheduled.some((entry) => entry.storyId === story.id);
      if (random >= STORY.maxPerRun || taken || (capped && count >= fairShare)) continue;
      if (!place(story)) continue;
      random += 1;
      stageCounts.set(stage, count + 1);
    }
  }
  return scheduled;
}

export function choiceAvailable(state: RunState, content: Content, progress: StoryProgress, choice: StoryChoice): boolean {
  const need = choice.requires;
  if (!need) return true;
  if (need.minProgress !== undefined && progress.progress < need.minProgress) return false;
  if (need.maxProgress !== undefined && progress.progress > need.maxProgress) return false;
  if (need.minGold !== undefined && state.gold < need.minGold) return false;
  if (need.picked !== undefined && !progress.picks[need.picked]) return false;
  if (need.unlock !== undefined && !state.unlocked.includes(need.unlock) && !state.earnedUnlocks.includes(need.unlock)) return false;
  if (need.flag !== undefined && !state.flags[need.flag]) return false;
  if (need.notFlag !== undefined && state.flags[need.notFlag]) return false;
  if (need.trait) {
    const required = need.trait;
    const status = traitStatuses(state, content).find((entry) => entry.trait.id === required.traitId);
    if ((status?.count ?? 0) < required.count) return false;
  }
  return true;
}

/** Choices shown on a beat. Ones gated on progress or earlier picks are hidden; costs stay visible. */
function visibleChoices(state: RunState, content: Content, progress: StoryProgress, choices: readonly StoryChoice[]): StoryChoice[] {
  return choices.filter((choice) => {
    const costOnly: StoryChoice = { ...choice, requires: { ...choice.requires, minGold: undefined, trait: undefined, flag: undefined } };
    return choiceAvailable(state, content, progress, costOnly);
  });
}

function markChapterSeen(state: RunState, story: StoryDef): void {
  const key = story.spine ? chapterKey(story.spine.chapter) : null;
  if (key && !state.stats.chaptersSeen.includes(key)) state.stats.chaptersSeen.push(key);
}

/** Pending decisions for the story beats that land on the current round. */
export function storyPendings(state: RunState, content: Content): Pending[] {
  const pendings: Pending[] = [];
  for (const progress of state.stories) {
    const beat = progress.beatRounds.indexOf(state.roundIndex);
    const def = content.stories.get(progress.storyId).beats[beat];
    if (progress.done || !def) continue;
    if (!state.stats.storiesSeen.includes(progress.storyId)) state.stats.storiesSeen.push(progress.storyId);
    markChapterSeen(state, content.stories.get(progress.storyId));
    const visible = visibleChoices(state, content, progress, def.choices);
    const choiceIds = (def.auto ? visible.slice(0, 1) : visible).map((choice) => choice.id);
    pendings.push({ kind: PendingKind.Story, storyId: progress.storyId, beat, choiceIds, auto: Boolean(def.auto) });
    if (def.needsCarrier) pendings.push({ kind: PendingKind.Carrier, storyId: progress.storyId });
  }
  return pendings;
}

/** Resolves a story beat. `choiceId` is null for beats that only tell the story. */
export function resolveStoryBeat(
  state: RunState,
  content: Content,
  pending: Extract<Pending, { kind: typeof PendingKind.Story }>,
  choiceId: string | null,
  rng: Rng,
): boolean {
  const story = content.stories.get(pending.storyId);
  const progress = state.stories.find((entry) => entry.storyId === pending.storyId);
  const beat = story.beats[pending.beat];
  if (!progress || !beat) return false;
  const isLast = pending.beat === story.beats.length - 1;
  if (pending.choiceIds.length === 0) {
    progress.done = isLast;
    noteStory(state, pending.storyId, pending.beat, null);
    return true;
  }
  const choice = beat.choices.find((entry) => entry.id === choiceId && pending.choiceIds.includes(entry.id));
  if (!choice || !choiceAvailable(state, content, progress, choice)) return false;
  progress.picks[choice.id] = (progress.picks[choice.id] ?? 0) + 1;
  noteStory(state, pending.storyId, pending.beat, choice.id);
  applyOutcomes(state, content, choice.outcomes, rng, progress);
  progress.done = isLast || Boolean(choice.ends);
  return true;
}

/** Moves the progress counter of every running story that listens to a trigger. */
export function fireStoryTrigger(state: RunState, content: Content, trigger: StoryTrigger): void {
  for (const progress of state.stories) {
    const started = (progress.beatRounds[0] ?? Infinity) <= state.roundIndex;
    if (progress.done || !started) continue;
    for (const entry of content.stories.get(progress.storyId).triggers ?? []) {
      if (entry.on === trigger) progress.progress += entry.add;
    }
  }
}
