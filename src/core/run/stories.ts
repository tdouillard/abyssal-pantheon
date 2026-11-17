// Story engine: schedules stories on the route, queues their beats and resolves choices.
import { STORY } from '../../config/balance';
import type { Rng } from '../../utils/rng';
import type { Content } from '../content';
import { AnchorKind, type StoryChoice, type StoryDef, type StoryTrigger } from '../content/story';
import { traitStatuses } from '../traits';
import { applyOutcomes } from './outcomes';
import { totalRounds } from './route';
import { PendingKind, type Pending, type RunState, type StoryProgress } from './state';

function anchorRound(story: StoryDef, route: readonly string[], waves: readonly string[]): number {
  const anchor = story.anchor;
  if (anchor.kind === AnchorKind.Run) return 0;
  if (anchor.kind === AnchorKind.Boss) return waves.indexOf(anchor.bossWaveId);
  return route.findIndex((worldId) => anchor.worldIds.includes(worldId));
}

/** Picks up to the per-run limit of stories whose beats fit the route without sharing a round. */
export function scheduleStories(content: Content, route: readonly string[], waves: readonly string[], rng: Rng): StoryProgress[] {
  const total = totalRounds(content);
  const usedRounds = new Set<number>();
  const scheduled: StoryProgress[] = [];
  for (const story of rng.shuffle(content.stories.all())) {
    if (scheduled.length >= STORY.maxPerRun) break;
    const anchor = anchorRound(story, route, waves);
    const beatRounds = story.beats.map((beat) => anchor + beat.offset);
    const fits = anchor >= 0 && beatRounds.every((round) => round >= 0 && round < total && !usedRounds.has(round));
    if (!fits) continue;
    beatRounds.forEach((round) => usedRounds.add(round));
    scheduled.push({ storyId: story.id, beatRounds, progress: 0, picks: {}, carrierUid: null, done: false });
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
    const costOnly: StoryChoice = { ...choice, requires: { ...choice.requires, minGold: undefined, trait: undefined } };
    return choiceAvailable(state, content, progress, costOnly);
  });
}

/** Pending decisions for the story beats that land on the current round. */
export function storyPendings(state: RunState, content: Content): Pending[] {
  const pendings: Pending[] = [];
  for (const progress of state.stories) {
    const beat = progress.beatRounds.indexOf(state.roundIndex);
    const def = content.stories.get(progress.storyId).beats[beat];
    if (progress.done || !def) continue;
    if (!state.stats.storiesSeen.includes(progress.storyId)) state.stats.storiesSeen.push(progress.storyId);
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
    return true;
  }
  const choice = beat.choices.find((entry) => entry.id === choiceId && pending.choiceIds.includes(entry.id));
  if (!choice || !choiceAvailable(state, content, progress, choice)) return false;
  progress.picks[choice.id] = (progress.picks[choice.id] ?? 0) + 1;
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
