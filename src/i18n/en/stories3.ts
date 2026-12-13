// English text for the deep and sky voyage side stories (letters, feast, descent, star chart), merged into STORY_TEXT in stories.ts.
import { StoryId as S } from '../../data/ids';
import type { StoryText } from './stories';

export const VOYAGE2_STORY_TEXT: Record<string, StoryText> = {
  [S.LettersInIce]: {
    title: 'Letters in the Ice',
    zone: 'Mythic Realm',
    length: '5 rounds',
    hook: 'A hermit on a floe sends letters down the ice to someone lost in the frozen abyss.',
    payoff: 'Gold now, or lore for later runs: the Ironclad unlock. Answering the last letter shows the next waves.',
    beats: [
      'A sealed letter drifts out of the ice, addressed to a name the hermit has crossed out three times. "Read it, or the ice will keep it."',
      'The hermit’s second letter is shorter. "She still answers the bell. I am not sure it is her."',
      'The last letter is only a map of the ice road, with one word underlined: "Come."',
    ],
    choices: {
      read: ['Read the first letter', '+1 progress. The hermit writes of a sister lost in the ice.'],
      stamp: ['Pay the courier', '−3 gold, +1 progress. The reply goes down the ice.'],
      burn: ['Burn the letter unread', '+2 gold. The story ends.'],
      sellLetters: ['Sell the letters to a collector', '+10 gold.'],
      lore: ['Keep the lore', 'Unlocks the Ironclad for future runs. Needs a letter read or sent.'],
      keep: ['Keep them warm', '+4 Hull.'],
      answer: ['Answer the last letter', 'Reveals the next 2 waves. +4 gold. Needs a letter read or sent.'],
      forget: ['Let the ice keep it', '+2 Hull.'],
      sail: ['Sail the ice road', '+1 progress, −3 Hull. The road is cold and short.'],
    },
  },
  [S.CooksFeast]: {
    title: "The Cook's Feast",
    zone: 'Any zone',
    length: '3 rounds, across the run',
    hook: 'Pell the cook has a stewpot the size of a lifeboat and one rule: every crew member brings something.',
    payoff: 'Bring ingredients across the stages for a feast that heals Hull and grows the interest cap. Come empty-handed and you eat stew.',
    beats: [
      'Pell scrubs the stewpot and sets it on the rail. "Every crew member brings one thing to the feast. You first, Captain."',
      'Corra surfaces with a basket of sea-sweet crab. "Pell, you have a stove and I have an ocean. Cook, then."',
      'The pot boils over in the lantern light. "Eat before the storm eats us. Hot food, every bowl."',
    ],
    choices: {
      hunt: ['Hunt crab for the pot', '+1 progress (an ingredient). −2 Hull from the cuts.'],
      buyGreens: ['Buy greens in the shallows', '−4 gold, +1 progress (an ingredient).'],
      skip: ['Bring nothing', '+2 gold. Pell hands you a stale biscuit instead.'],
      cook: ['Cook with the crab', '+6 Hull, +1 progress for the feast. Needs an ingredient.'],
      hungry: ['Eat the crab cold', '+3 gold for the scraps you sell.'],
      feast: ['Hold the great feast', '+12 Hull and interest cap +1. Needs two ingredients.'],
      light: ['A light supper', '+5 Hull. Needs one ingredient.'],
      dine: ['Dine and tip Pell', '+5 gold.'],
      smoke: ['Smoke the crab for the road', '+1 component for the trip.'],
    },
  },
  [S.CorrasDescent]: {
    title: "Corra's Descent",
    zone: 'Hadal Trench',
    length: '3 rounds',
    hook: 'Corra the diver wants to go down for her brother’s helmet, and the trench keeps what it takes.',
    payoff: 'Dive with her to search the wreck, or stay up and call her back. The search is risky and pays items.',
    beats: [
      'Corra checks her air gauge for the third time. "My brother’s helmet is in the wreck of the Sable Gull. I need to go alone, or with a crew who can count air."',
      'Corra’s line goes slack, then taut. Something answers from the wreck, and the rope starts to hum.',
    ],
    choices: {
      dive: ['Dive with her', '−5 Hull, progress for the wreck.'],
      fund: ['Fund her air tanks', '−6 gold, progress for the wreck.'],
      stay: ['Stay on deck', '+4 gold.'],
      search: ['Search the depths', 'Elite fight in the wreck. Win: 1 completed item, +4 gold. Lose: −10 Hull.'],
      wreck: ['Haul the wreck', '+2 components. Needs a dive or a funded descent.'],
      recall: ['Call her back', '+2 Hull. The helmet stays down there.'],
    },
  },
  [S.IskStarChart]: {
    title: "Isk's Star Chart",
    zone: 'Mythic sky',
    length: '4 rounds',
    hook: 'The navigator wants to plot the sky road to the storm peak by starlight, and needs clear nights to do it.',
    payoff: 'Chart the sky before the storm to reveal the next waves. Pay for tables, take the steep road for an augment, or the low road for gold.',
    beats: [
      'Isk lays a chart of drowned stars across the mess table. "The sky road to the storm peak is written here, if we read it before the cloud closes."',
      'The First Mate taps the map where the road forks. "Two roads. One is steep, one is safe. The navigator says the steep road has the better view."',
      'Isk stands at the rail as the storm’s eye turns. "Every wave the storm sends, I will have already seen. Chart it, and it cannot ambush us."',
    ],
    choices: {
      survey: ['Chart the sky road', 'Next 2 waves revealed. +1 progress.'],
      tables: ['Buy the tide tables', '−4 gold, +1 progress.'],
      sleep: ['Let the navigator sleep', '+4 Hull.'],
      skyRoad: ['Take the steep road', 'A fresh augment offer. Needs progress.'],
      lowRoad: ['Take the low road', '+5 gold.'],
      midRoad: ['Take the middle road', '+2 gold, +2 Hull.'],
      eye: ["Chart the storm's eye", '+2 components. Needs the sky road chart.'],
      ride: ['Ride out the storm', '+4 gold.'],
      sketch: ['Sketch the storm\'s shape', '+1 progress. Isk draws what the sky will do.'],
    },
  },
};
