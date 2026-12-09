// Spine validator: one story per zone chapter, anchored on a fixed non-boss round of the right stage.
import { SPINE } from '../../config/balance';
import { AnchorKind, type StoryDef } from './story';
import { StoryIssueKind, type StoryIssue } from './storyValidate';
import type { StageDef } from './wave';

/** Checks the spine stories as a set. `stages` is the content's stage list. */
export function validateSpine(stories: readonly StoryDef[], stages: readonly StageDef[]): readonly StoryIssue[] {
  const issues: StoryIssue[] = [];
  const flag = (storyId: string, detail: string): number => issues.push({ storyId, kind: StoryIssueKind.SpineLayout, detail });
  const spine = stories.filter((story) => story.spine);
  for (let chapter = 1; chapter <= SPINE.zoneChapters; chapter++) {
    const found = spine.filter((story) => story.spine?.chapter === chapter);
    if (found.length !== 1) flag('spine', `chapter ${chapter} has ${found.length} stories`);
  }
  for (const story of spine) {
    const chapter = story.spine?.chapter ?? 0;
    const anchor = story.anchor;
    if (anchor.kind !== AnchorKind.StageRound) {
      flag(story.id, 'spine story must use a StageRound anchor');
      continue;
    }
    const stage = stages[anchor.stage];
    if (anchor.stage !== chapter - 1) flag(story.id, `chapter ${chapter} anchored in stage ${anchor.stage + 1}`);
    if (!stage) continue;
    const last = story.beats[story.beats.length - 1]?.offset ?? 0;
    const first = story.beats[0]?.offset ?? 0;
    if (anchor.round + first < 0 || anchor.round + last >= stage.rounds.length - 1) flag(story.id, 'beats must stay inside the stage and before its boss round');
  }
  return issues;
}
