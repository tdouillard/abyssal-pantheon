// Codex text for the Wick spine chapters, keyed by chapterKey(n): [title, entry]. Chapter 4 is the hidden ending.
import { chapterKey } from '../../core/content/story';

export const CHAPTERS_LABEL = 'Chapters';

export const CHAPTER_TEXT: Record<string, readonly [string, string]> = {
  [chapterKey(1)]: [
    'Chapter 1: The First Beacon',
    'Wick, a lantern-keeper, is relighting the beacon chain from the surface down. The first one went out in the Shallows: the dark is rising, not sinking. The Kraken ate the light.',
  ],
  [chapterKey(2)]: [
    'Chapter 2: The Gutter at the Trench',
    "Wick's flame gutters at the Trench edge. Sleeping things answer light, and Jormungandr's cult feeds the coils that keep something older asleep beneath it.",
  ],
  [chapterKey(3)]: [
    'Chapter 3: The Last Beacon',
    'On the storm peak the last beacon shows the Sleeper: a closed eye as wide as the abyss. Quetzalcoatl is the hand that holds the lid. Beat the storm and the sky opens.',
  ],
  [chapterKey(4)]: [
    'Chapter 4: The Sea Is Woken',
    "Wick's lamp goes out and relights from inside. The Sleeper is not defeated but woken, and the sea is never saved. Seen only by captains who had Wick's lamp, lent or remembered, when the dream was ripe.",
  ],
};
