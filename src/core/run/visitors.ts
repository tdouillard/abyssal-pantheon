// Who waits at the hub's stair: the speaker of the story beat that lands on the upcoming round. Pure; the cabin draws it.
import type { Content } from '../content';
import { beatSpeaker, type AccentToken } from '../content/story';
import type { RunState } from './state';

const FIRST_ROUND = 0;

/** A story speaker waiting for the captain before the next fight. */
export interface StoryVisitor {
  readonly storyId: string;
  readonly speakerId: string;
  readonly accent: AccentToken;
}

/**
 * The first unfinished story beat on the upcoming round and its speaker, or null when no story is waiting.
 * Round 0 is skipped: its beats play before the first cabin visit, so the cabin would repeat a beat already told.
 */
export function pendingVisitor(state: RunState, content: Content): StoryVisitor | null {
  if (state.roundIndex === FIRST_ROUND) return null;
  for (const progress of state.stories) {
    if (progress.done) continue;
    const beat = progress.beatRounds.indexOf(state.roundIndex);
    if (beat < 0) continue;
    const story = content.stories.get(progress.storyId);
    const speakerId = beatSpeaker(story, beat);
    if (!content.speakers.has(speakerId)) continue;
    return { storyId: story.id, speakerId, accent: content.speakers.get(speakerId).accent };
  }
  return null;
}
