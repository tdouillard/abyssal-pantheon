// Who waits at the stair: the speaker of the story beat on the upcoming round, or nobody.
import { describe, expect, it } from 'vitest';
import { beatSpeaker } from '../../src/core/content/story';
import { pendingVisitor } from '../../src/core/run/visitors';
import type { StoryProgress } from '../../src/core/run/state';
import { content, planRun } from '../helpers';

function firstStory(): ReturnType<typeof content.stories.all>[number] {
  const story = content.stories.all()[0];
  if (!story) throw new Error('the content has no stories');
  return story;
}

function progressFor(storyId: string, round: number, done = false): StoryProgress {
  return { storyId, beatRounds: [round], progress: 0, picks: {}, carrierUid: null, done };
}

const UPCOMING = 2;

describe('pendingVisitor', () => {
  it('returns the speaker of the beat that lands on the upcoming round', () => {
    const run = planRun();
    run.state.roundIndex = UPCOMING;
    const story = firstStory();
    run.state.stories = [progressFor(story.id, UPCOMING)];
    const visitor = pendingVisitor(run.state, content);
    const speakerId = beatSpeaker(story, 0);
    expect(visitor?.storyId).toBe(story.id);
    expect(visitor?.speakerId).toBe(speakerId);
    expect(visitor?.accent).toBe(content.speakers.get(speakerId).accent);
  });

  it('is empty when the beat is on another round', () => {
    const run = planRun();
    run.state.roundIndex = UPCOMING;
    run.state.stories = [progressFor(firstStory().id, UPCOMING + 3)];
    expect(pendingVisitor(run.state, content)).toBeNull();
  });

  it('is empty once the story is finished', () => {
    const run = planRun();
    run.state.roundIndex = UPCOMING;
    run.state.stories = [progressFor(firstStory().id, UPCOMING, true)];
    expect(pendingVisitor(run.state, content)).toBeNull();
  });

  it('skips round 0, whose beats already played before the first cabin visit', () => {
    const run = planRun();
    run.state.roundIndex = 0;
    run.state.stories = [progressFor(firstStory().id, 0)];
    expect(pendingVisitor(run.state, content)).toBeNull();
  });

  it('is empty when no story is scheduled', () => {
    const run = planRun();
    run.state.stories = [];
    expect(pendingVisitor(run.state, content)).toBeNull();
  });
});
