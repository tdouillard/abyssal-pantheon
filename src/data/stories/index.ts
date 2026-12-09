// All stories: the Wick spine first, then the ten side stories.
import type { StoryDef } from '../../core/content/story';
import { SIDE_STORIES } from './side';
import { SPINE_STORIES } from './spine';

export const STORIES: readonly StoryDef[] = [...SPINE_STORIES, ...SIDE_STORIES];
