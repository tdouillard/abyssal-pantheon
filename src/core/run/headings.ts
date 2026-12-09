// Route choice at each leg start: the ship picks one rumoured course for the next two rounds.
import { HEADING } from '../../config/balance';
import type { Rng } from '../../utils/rng';
import type { Content } from '../content';
import { AnchorKind, type StoryDef } from '../content/story';
import { isBossRound, overrideFor, roundInfo, segmentIndex, type RoundInfo } from './route';
import type { HeadingOffer, HeadingOption, RunState } from './state';

/** A candidate course before its story hooks are attached. */
interface Draft {
  worldId: string;
  waveIds: string[];
}

/** Rounds of the leg starting at `start`: same stage and segment, stopping before a boss or an override. */
function legRoundsFor(state: RunState, content: Content, start: RoundInfo): number[] {
  const stage = content.stages[start.stageIndex];
  if (!stage) return [];
  const segment = segmentIndex(stage, start.roundInStage);
  const rounds: number[] = [];
  for (let step = 0; step < HEADING.legRounds; step++) {
    const index = start.index + step;
    const info = roundInfo(content, index);
    if (!info || info.stageIndex !== start.stageIndex || segmentIndex(stage, info.roundInStage) !== segment) break;
    if (isBossRound(state, content, index) || overrideFor(state, index)) break;
    rounds.push(index);
  }
  return rounds;
}

function waveChoices(content: Content, round: number): readonly string[] {
  return roundInfo(content, round)?.def.waveIds ?? [];
}

function sameDraft(a: Draft, b: Draft): boolean {
  return a.worldId === b.worldId && a.waveIds.length === b.waveIds.length && a.waveIds.every((id, i) => id === b.waveIds[i]);
}

/** The planned course first, then other worlds of the pool (or new wave picks when the pool has one world). */
function draftCourses(content: Content, legRounds: readonly number[], pool: readonly string[], planned: Draft, rng: Rng): Draft[] {
  const others = rng.shuffle(pool.filter((worldId) => worldId !== planned.worldId));
  const drafts: Draft[] = [planned];
  for (let attempt = 0; attempt < HEADING.attempts && drafts.length < HEADING.maxOptions; attempt++) {
    const worldId = others[attempt % Math.max(others.length, 1)] ?? planned.worldId;
    const draft: Draft = { worldId, waveIds: legRounds.map((round) => rng.pick(waveChoices(content, round))) };
    if (!drafts.some((entry) => sameDraft(entry, draft))) drafts.push(draft);
  }
  return drafts;
}

/** Index of the one uncharted option (never the planned course), or -1 when every option is charted. */
function unchartedIndex(count: number, rng: Rng): number {
  if (!rng.chance(HEADING.unchartedChance) || count < 2) return -1;
  return 1 + rng.int(count - 1);
}

function anchoredTo(story: StoryDef, worldId: string): boolean {
  return story.anchor.kind === AnchorKind.World && story.anchor.worldIds.includes(worldId);
}

/** Stories whose next beat falls in the leg. The planned course takes any anchor; others need a matching world anchor. */
function storyIdsFor(state: RunState, content: Content, legRounds: readonly number[], worldId: string, planned: boolean): string[] {
  return state.stories
    .filter((progress) => {
      const next = progress.beatRounds.find((round) => round > state.roundIndex);
      if (progress.done || next === undefined || !legRounds.includes(next)) return false;
      return planned || anchoredTo(content.stories.get(progress.storyId), worldId);
    })
    .map((progress) => progress.storyId);
}

/** Opens a route choice when the current round starts a leg, or returns null when there is nothing to choose. */
export function offerHeading(state: RunState, content: Content, rng: Rng): HeadingOffer | null {
  const info = roundInfo(content, state.roundIndex);
  if (!info || info.roundInStage % HEADING.legRounds !== 0) return null;
  const stage = content.stages[info.stageIndex];
  const legRounds = legRoundsFor(state, content, info);
  if (!stage || legRounds.length === 0) return null;
  const pool = stage.segments[segmentIndex(stage, info.roundInStage)]?.worldPool ?? [];
  const planned: Draft = { worldId: state.route[info.index] ?? '', waveIds: legRounds.map((round) => state.waves[round] ?? '') };
  const drafts = draftCourses(content, legRounds, pool, planned, rng);
  if (drafts.length < 2) return null;
  const uncharted = unchartedIndex(drafts.length, rng);
  const options = drafts.map(
    (draft, index): HeadingOption => ({
      worldId: draft.worldId,
      waveIds: draft.waveIds,
      storyIds: storyIdsFor(state, content, legRounds, draft.worldId, index === 0),
      uncharted: index === uncharted,
    }),
  );
  return { legRounds, options };
}

/** Stories that the chosen world steers away from: unstarted, first beat in the leg, anchored elsewhere. */
function steerStories(state: RunState, content: Content, offer: HeadingOffer, worldId: string): void {
  for (const progress of state.stories) {
    const first = progress.beatRounds[0];
    if (progress.done || progress.progress !== 0 || first === undefined) continue;
    if (first <= state.roundIndex || !offer.legRounds.includes(first)) continue;
    const story = content.stories.get(progress.storyId);
    if (story.anchor.kind === AnchorKind.World && !anchoredTo(story, worldId)) progress.done = true;
  }
}

/** Sails the ship on the chosen heading: rewrites route and waves for the leg's rounds only. */
export function chooseHeading(state: RunState, content: Content, index: number): boolean {
  const offer = state.heading;
  const option = offer?.options[index];
  if (!offer || !option) return false;
  offer.legRounds.forEach((round, k) => {
    state.route[round] = option.worldId;
    const wave = option.waveIds[k];
    if (wave !== undefined) state.waves[round] = wave;
  });
  steerStories(state, content, offer, option.worldId);
  state.heading = null;
  return true;
}
