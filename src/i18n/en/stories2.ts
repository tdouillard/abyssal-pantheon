// English text for the voyage side stories (merchant, ghost, witch, smugglers, choir, clockwork), merged into STORY_TEXT in stories.ts.
import { SpeakerId as Sp, StoryId as S } from '../../data/ids';
import type { StoryText } from './stories';

export const VOYAGE_STORY_TEXT: Record<string, StoryText> = {
  [S.PearlMerchant]: {
    title: "Madame Nacre's Pearls",
    zone: 'Shallows',
    length: '2 visits, 3 rounds apart',
    hook: 'A pearl merchant rows out of the kelp with a tray of milky globes and a price already written on her palm.',
    payoff: 'Trade fairly and she comes back with a better deal. Haggle or sell, and the deal stays one-off.',
    beats: [
      'Madame Nacre opens her tray. "Each pearl holds a tide of song. Pay fairly, or sell me something you no longer need."',
      'She returns on the next tide with her ledger open. Her smile depends on how your last deal went.',
    ],
    choices: {
      fairPrice: ['Pay her price', '−6 gold, +2 components. Progress: she remembers you were fair.'],
      sellItem: ['Sell your best item', 'Lose your best completed item, +12 gold.'],
      relic: ['Take a pearl relic', 'Pick 1 of 3 silver relics. −3 Hull from the pearl’s cold.'],
      walk: ['Let her drift away', 'Nothing gained, nothing lost. The story ends.'],
      bargain: ['Take her fair deal', '+3 components, the reward for a fair trade.'],
      pressure: ['Pay her more', '−4 gold for a choice of 1 of 3 gold relics.'],
      shrug: ['Shrug and take her coins', '+3 gold. She keeps the good pearls.'],
    },
  },
  [S.HollowWager]: {
    title: "Captain Hollow's Wager",
    zone: 'Shallows',
    length: '3 rounds',
    hook: 'A ship with no lights drifts through the wrecks, and its captain offers to bet his cursed hoard on a duel.',
    payoff: 'Stake gold for a duel with the ghost crew. Win for a completed item and gold, lose and pay in Hull.',
    beats: [
      'Captain Hollow speaks thin as sea-fog. "Five gold on my wager, and the hoard is yours if you beat my boarders."',
      'His crew climbs out of the weed, grinning wet. "The duel is joined. Ships do not run from ghosts."',
    ],
    choices: {
      wager: ['Stake 5 gold', '−5 gold. You accept the wager. Progress recorded.'],
      takeTreasure: ['Take the hoard unduelled', '+2 components, −4 Hull from the curse.'],
      sail: ['Sail past', 'No wager. The story ends.'],
      duel: ['Fight the ghost crew', 'Boarding fight. Win: 1 completed item, +10 gold. Lose: −8 Hull. Needs the wager.'],
      forfeit: ['Forfeit the duel', '+2 gold. The ghost laughs and lets you go.'],
      breakOff: ['Break off the duel', '+1 component, −2 Hull. The ghost crew sinks back.'],
    },
  },
  [S.CoralWitch]: {
    title: 'The Coral Witch',
    zone: 'Shallows',
    length: '3 rounds',
    hook: 'A pale woman in a crown of living coral offers a blessing with a price stamped into it.',
    payoff: 'Blessings cost Hull now. The curse comes later and can be lifted for gold or endured for speed.',
    beats: [
      'The Coral Witch rises from the bleached reef. "I can make your Coral Guard stand like the reef itself. Stone must be paid for."',
      'The witch returns with a drift of bone-white cuttings. "The reef remembers your blessing. It has also begun to remember your debts."',
    ],
    choices: {
      bless: ['Accept the blessing', '−6 Hull. Coral Guard counts +1 for the run.'],
      bargain: ['Pay her to skip the blessing', '−3 gold, progress recorded. No blessing, no curse.'],
      refuse: ['Refuse', '+4 gold. She sells you nothing.'],
      lift: ['Lift the curse', '−8 gold, +6 Hull. Needs the blessing.'],
      endure: ['Endure the curse', 'Enemies attack 10% faster for 2 rounds. Needs the blessing.'],
      spared: ['She keeps her word', '+4 Hull for the bargain.'],
      pass: ['Let her go', '+2 gold. Nothing else follows.'],
    },
  },
  [S.SmugglersFog]: {
    title: "Smugglers' Fog",
    zone: 'Shallows',
    length: '3 rounds',
    hook: 'Fog rolls over the lagoon, and a smuggler whispers through it: "Crates. Cheap. Nobody saw them leave."',
    payoff: 'Buy contraband now and the patrol arrives two rounds later. Fight it, pay it off, or throw the cargo overboard.',
    beats: [
      'Rook lifts a tarp on a raft stacked with sealed crates. "Parts, not questions. Name your price."',
      'A patrol lantern cuts through the fog. "Hand over the cargo, or the boat goes down with you in it."',
    ],
    choices: {
      partsCrate: ['Buy the parts crate', '−4 gold, +2 components.'],
      itemCrate: ['Buy the sealed crate', '−10 gold, +1 completed item.'],
      decline: ['Decline with a shrug', '+2 gold. Rook pockets your silence. The patrol never comes.'],
      fightPatrol: ['Fight the patrol', 'Boarding fight. Win: +8 gold. Lose: −6 Hull.'],
      pay: ['Pay off the patrol', '−5 gold. Needs the parts crate.'],
      dump: ['Throw the cargo overboard', '−2 Hull. The patrol loses interest.'],
    },
  },
  [S.ChoirBelow]: {
    title: 'The Choir Below',
    zone: 'Deep',
    length: '3 rounds',
    hook: 'Under the twilight a choir sings in a key that makes sailors hum in their sleep, and its mother asks for a courier.',
    payoff: 'Carry the song for a reward, refuse it for a fight, or sing back with two Sirens for a permanent Siren bonus.',
    beats: [
      'The Choir Mother rises beside the hull, a cloak of kelp over her ribs. "We have a song that must reach the surface. Carry it, or we sing it at you."',
      'The song returns, slower this time. "Keep the verse, and the tide keeps you."',
    ],
    choices: {
      sing: ['Sing with your Sirens', 'Needs 2 Siren units. Siren counts +1 for the run.'],
      carry: ['Carry the song', '+3 gold, progress recorded.'],
      refuse: ['Refuse the song', 'Choir fight. Win: +6 gold. Lose: −4 Hull.'],
      hymn: ['Learn the second verse', '+2 components. Needs the song.'],
      hush: ['Let the choir fall silent', '+3 Hull. Needs the refusal.'],
      answerDebt: ['Collect the sirens\' debt', '+5 Hull, +3 gold. The choir waives its fee. Needs a debt from the sirens.'],
      mute: ['Stay quiet', '+2 gold.'],
    },
  },
  [S.ClockworkHeart]: {
    title: 'The Clockwork Heart',
    zone: 'Sunken Ruins',
    length: '3 rounds',
    hook: 'A brass heart ticks in a crate on the ruin steps, and its maker needs parts the sea has not yet given back.',
    payoff: 'Pay for parts to earn a Mechanical Diver with a trait bonus, or trade your best item for one now.',
    beats: [
      'Brassy Ottoline wipes soot from her goggles. "It is a heart. It is mine, and it stopped in the middle of a sentence. I need parts."',
      'The heart ticks, then clacks. "Give me a moment and a diver, and she will walk the trench for us."',
    ],
    choices: {
      buyParts: ['Buy the parts', '−6 gold, progress recorded.'],
      trade: ['Trade your best item', 'Lose your best completed item for a 1-star Brass Diver now.'],
      pass: ['Take the scrap', '+2 gold. The heart stays broken.'],
      wind: ['Wind the heart', 'Needs the parts. A 1-star Brass Diver joins and Mechanical Divers count +1 for the run.'],
      cheer: ['Cheer her on', '+4 gold.'],
      strip: ['Strip the heart for parts', '+2 components. The heart stops for good.'],
    },
  },
};

/** Speaker names for the voyage side stories, merged into SPEAKER_NAMES. */
export const VOYAGE_SPEAKER_NAMES: Record<string, string> = {
  [Sp.Cook]: 'Pell, the Cook',
  [Sp.Diver]: 'Corra, the Diver',
  [Sp.Navigator]: 'Isk, the Navigator',
  [Sp.PearlMerchant]: 'Madame Nacre',
  [Sp.GhostCaptain]: 'Captain Hollow',
  [Sp.CoralWitch]: 'The Coral Witch',
  [Sp.Smuggler]: 'Rook the Smuggler',
  [Sp.ChoirMother]: 'The Choir Mother',
  [Sp.Tinkerer]: 'Brassy Ottoline',
  [Sp.Hermit]: 'The Ice Hermit',
};
