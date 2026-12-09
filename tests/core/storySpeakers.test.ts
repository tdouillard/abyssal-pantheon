// Story speakers: every story and beat resolves to a named speaker, and the validator flags broken references.
import { describe, expect, it } from 'vitest';
import { AnchorKind, beatSpeaker, type StoryChoice, type StoryDef } from '../../src/core/content/story';
import { StoryIssueKind, validateStory, type StoryRefs } from '../../src/core/content/storyValidate';
import { SpeakerId, StoryId } from '../../src/data/ids';
import { text } from '../../src/i18n';
import { content } from '../helpers';

const free = (id: string): StoryChoice => ({ id, outcomes: [] });
const fixture = (beats: StoryDef['beats'], extra: Partial<StoryDef> = {}): StoryDef => ({
  id: StoryId.Lamplighter,
  speaker: SpeakerId.Wick,
  icon: '',
  accent: '',
  gradient: ['', ''],
  anchor: { kind: AnchorKind.Run },
  beats,
  ...extra,
});

describe('story speakers', () => {
  const named: StoryRefs = { ...content, speakerName: text.speaker };

  it('every story and beat override resolves to a speaker with a name', () => {
    for (const story of content.stories.all()) {
      const used = [story.speaker, ...story.beats.map((_, index) => beatSpeaker(story, index))];
      used.forEach((id) => {
        expect(content.speakers.has(id), `${story.id} speaker ${id}`).toBe(true);
        expect(text.speaker(id), `name of ${id}`).toBeTruthy();
      });
    }
  });

  it('a beat override wins over the story speaker', () => {
    const story = fixture([{ offset: 0, choices: [free('a')] }, { offset: 1, speaker: SpeakerId.Cartographer, choices: [free('b')] }]);
    expect([beatSpeaker(story, 0), beatSpeaker(story, 1)]).toEqual([SpeakerId.Wick, SpeakerId.Cartographer]);
  });

  it('flags a story speaker that does not exist', () => {
    const story = fixture([{ offset: 0, choices: [free('a')] }], { speaker: 'nobody' });
    expect(validateStory(story, named).map((issue) => issue.kind)).toContain(StoryIssueKind.UnknownRef);
  });

  it('flags a beat override that does not exist', () => {
    const story = fixture([{ offset: 0, speaker: 'nobody', choices: [free('a')] }]);
    const issue = validateStory(story, named).find((entry) => entry.kind === StoryIssueKind.UnknownRef);
    expect(issue?.beat).toBe(0);
  });

  it('flags a speaker without a name key', () => {
    const story = fixture([{ offset: 0, choices: [free('a')] }]);
    const unnamed: StoryRefs = { ...content, speakerName: () => undefined };
    expect(validateStory(story, unnamed).map((issue) => issue.kind)).toContain(StoryIssueKind.MissingText);
  });
});
