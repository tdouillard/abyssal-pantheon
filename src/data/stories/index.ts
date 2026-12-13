// All stories: the Wick spine first, then the side stories (the original ten, the voyage sets and the boss branches).
import type { StoryDef } from '../../core/content/story';
import { BRANCH_STORIES } from './branches';
import { SIDE_STORIES } from './side';
import { SPINE_STORIES } from './spine';
import { VOYAGE_STORIES } from './voyage';
import { VOYAGE2_STORIES } from './voyage2';

export const STORIES: readonly StoryDef[] = [...SPINE_STORIES, ...SIDE_STORIES, ...VOYAGE_STORIES, ...VOYAGE2_STORIES, ...BRANCH_STORIES];
