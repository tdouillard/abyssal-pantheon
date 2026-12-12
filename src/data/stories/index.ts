// All stories: the Wick spine first, then the side stories (the original ten and the voyage sets).
import type { StoryDef } from '../../core/content/story';
import { SIDE_STORIES } from './side';
import { SPINE_STORIES } from './spine';
import { VOYAGE_STORIES } from './voyage';
import { VOYAGE2_STORIES } from './voyage2';

export const STORIES: readonly StoryDef[] = [...SPINE_STORIES, ...SIDE_STORIES, ...VOYAGE_STORIES, ...VOYAGE2_STORIES];
