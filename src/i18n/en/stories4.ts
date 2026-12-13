// English text for the boss branches (strait toll, whale-song, brine offer), merged into STORY_TEXT in stories.ts.
import { SpeakerId as Sp, StoryId as S } from '../../data/ids';
import type { StoryText } from './stories';

export const BRANCH_STORY_TEXT: Record<string, StoryText> = {
  [S.StraitOfTeeth]: {
    title: 'The Strait of Teeth',
    zone: 'Shallows',
    length: '3 rounds',
    hook: 'A ferryman rows out between two reefs of black teeth and names a toll for the passage.',
    payoff: 'Run the strait and the Kraken gives way to Scylla. Pay, sail around or sing; only the runners meet the hag.',
    beats: [
      'The ferryman raises a lantern shaped like a clam. "The strait belongs to Scylla. Pay her tithe, run her teeth, or sail the long way round."',
      'Scylla rises between the reefs with six hounds barking from her waist. The Kraken\'s shadow turns away under the keel.',
    ],
    choices: {
      toll: ['Pay the tithe', '−5 gold. Progress recorded. The tithe is sworn in the ferryman\'s book.'],
      teeth: ['Run the teeth', '−4 Hull, progress recorded. Scylla notices the boat.'],
      around: ['Sail the long way', '+4 gold. The strait is never entered and the story ends.'],
      fight: ['Fight Scylla in the strait', 'Scylla replaces the Kraken. Win: Trident Shard relic and 1 completed item. Needs running the teeth.'],
      pay: ['Pay a second tithe', '−4 gold, +3 components. Needs paying the tithe.'],
      charm: ['Sing the sirens\' verse', 'Needs 2 Siren units. Siren emblem and +6 gold. The Kraken keeps the strait.'],
      hold: ['Let her sink back', '+3 gold. The Kraken keeps the strait.'],
    },
  },
  [S.LongSong]: {
    title: 'The Long Song',
    zone: 'Hadal Trench',
    length: '3 rounds',
    hook: 'Under the trench a whale-song rises, and Corra\'s line begins to hum with it.',
    payoff: 'Follow the song and Leviathan rises in place of Jormungandr. Ring the Ys bell or sing back with two Leviathankin for other ways down.',
    beats: [
      'The song comes up through the hull like a second keel. Corra ties off her line and listens. "That is a whale, singing down the trench."',
      'The song answers from below the coils. The whale is larger than the serpent, and it has waited a long time for someone to sing back.',
    ],
    choices: {
      follow: ['Follow the line down', '+1 progress, −3 Hull. The line runs deeper.'],
      cut: ['Cut the line', '+4 gold. The song stops and the story ends.'],
      listen: ['Listen from the rail', '+2 Hull. You hear only the first verse.'],
      answer: ['Answer the song', 'Leviathan replaces Jormungandr. Win: Triton\'s Horn relic (+30 Hull). Needs following the line.'],
      ringYs: ['Ring the Ys bell', '+8 gold, +4 Hull. Needs the Ys bell to have rung.'],
      sing: ['Sing back with 2 Leviathankin', 'Leviathankin counts +1 for the run.'],
      hold: ['Let the whale pass', '+3 Hull. Jormungandr keeps the trench.'],
    },
  },
  [S.BrineMother]: {
    title: "The First Mother's Brine",
    zone: 'Mythic Realm',
    length: '3 rounds',
    hook: 'The brine turns warm and sweet, and a voice older than the sea hums from its depths.',
    payoff: 'Answer the First Mother and Tiamat rises in place of the storm guardian. Only one final-boss swap can happen per run.',
    beats: [
      'The brine round you warm and sweeten. A low voice hums through the planks: the First Mother, who was here before the sea had a name.',
      'She rises through the brine like a tide wall, and the storm above goes quiet. "Answer me, or be answered."',
    ],
    choices: {
      drink: ['Drink the brine', '−6 Hull, +1 progress. She tastes your name.'],
      pour: ['Pour a coin offering', '−4 gold, +1 progress.'],
      turn: ['Turn from the brine', '+3 gold. She lets you go.'],
      answer: ['Answer the First Mother', 'Tiamat replaces the storm guardian. Win: 1 completed item and Coral Crown relic. The Sleeper can no longer be woken. Needs progress.'],
      oath: ['Speak the strait\'s oath', '+6 Hull, +4 gold. She lets the tithe stand. Needs the tithe paid.'],
      lamp: ['Show Wick\'s lamp', '+1 progress, next 2 waves revealed. Needs Wick\'s lamp.'],
      hide: ['Hide in the shell', '+3 Hull. No fight, no swap.'],
    },
  },
};

/** Names of the story memory flags as shown in "Needs ..." lines. */
export const STORY_FLAG_NAMES: Record<string, string> = {
  songOwed: 'a debt from the sirens',
  bellRung: 'the Ys bell rung',
  tideOath: "the strait's tithe paid",
};

/** Speaker display names for the boss branches, merged into SPEAKER_NAMES. */
export const BRANCH_SPEAKER_NAMES: Record<string, string> = {
  [Sp.Ferryman]: 'The Strait Ferryman',
  [Sp.FirstMother]: 'The First Mother',
};
