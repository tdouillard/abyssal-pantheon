// English story text, copied from the stories mockup and split per beat and per choice.
import { SpeakerId as Sp, StoryId as S } from '../../data/ids';
import { VOYAGE_SPEAKER_NAMES, VOYAGE_STORY_TEXT } from './stories2';
import { VOYAGE2_STORY_TEXT } from './stories3';
import { BRANCH_SPEAKER_NAMES, BRANCH_STORY_TEXT } from './stories4';

export interface StoryText {
  title: string;
  zone: string;
  length: string;
  hook: string;
  payoff: string;
  beats: readonly string[];
  /** choice id -> [label, outcome summary] */
  choices: Record<string, readonly [string, string]>;
}

const BASE_STORY_TEXT: Record<string, StoryText> = {
  [S.WickShallows]: {
    title: 'Wick and the First Beacon',
    zone: 'Shallows',
    length: '1 round',
    hook: 'A lantern-keeper drifts alongside, asking where the light went.',
    payoff: 'Chapter 1 of the Wick spine. Lending your gold can unlock the Lamplighter unit.',
    beats: ['Wick rows up from the reef with a dead lamp. The reef beacons are lit, but the first beacon, the great one at the Shallows\' edge, went out last night. The Kraken has been circling its rock. The dark is rising, not sinking.'],
    choices: {
      lend: ['Lend your gold', '−4 gold. Wick lights the beacon and gives you their lamp. Unlocks the Lamplighter for later runs. Chapter 1 recorded.'],
      listen: ['Just listen', 'Wick tells the whole story. Chapter 1 recorded. No cost.'],
      wave: ['Wave them off', 'Wick rows away. +1 elite next round.'],
    },
  },
  [S.WickDeep]: {
    title: 'Wick at the Trench Edge',
    zone: 'Deep',
    length: '1 round',
    hook: "Wick's beacon gutters at the lip of the Trench. Sleeping things answer light.",
    payoff: 'Chapter 2 of the Wick spine. The lamp from the Shallows pays off here.',
    beats: ['Wick is back, shielding a guttering flame. "Down there, light is an invitation," they whisper. "Something under the Trench dreams in the dark you keep."'],
    choices: {
      raise: ["Raise Wick's lamp", 'Needs the lamp. The next 2 waves are revealed, but enemies attack 10% faster next round. Chapter 2 recorded.'],
      shutter: ['Shutter your lanterns', '+3 Hull from a quiet rest in the dark. Chapter 2 recorded.'],
      sail: ['Sail on', "+4 gold. Wick's warning goes unheard: no chapter progress."],
    },
  },
  [S.WickMythic]: {
    title: 'Wick on the Storm Peak',
    zone: 'Mythic sky',
    length: '1 round',
    hook: 'The last beacon is lit on the storm peak, and the lamp shows what the Sleeper is.',
    payoff: 'Chapter 3 of the Wick spine, just before the storm guardian.',
    beats: ['Wick fights the wind to light the last beacon. In its glare the sea shows its shape: a closed eye as wide as the abyss. "It is not dark that rises," they say. "It is a dream, and the storm is the hand holding the lid."'],
    choices: {
      hold: ["Hold up Wick's lamp", 'Needs the lamp. The beam shows cracks in the dream: +1 completed item. Chapter 3 recorded.'],
      oil: ['Buy oil for the beacon', '−8 gold, +2 components. Chapter 3 recorded.'],
      hear: ['Hear Wick out', '+4 gold. Chapter 3 recorded.'],
      dark: ['Leave the beacon dark', '+1 elite next round. No chapter progress.'],
    },
  },
  [S.BellOfYs]: {
    title: 'The Bell of Ys',
    zone: 'Sunken Ruins',
    length: '3 rounds',
    hook: 'A bell tolls under the silt, once per round, and each toll is closer.',
    payoff: 'Unlocks the Mythic Realm Ys and its codex chapter.',
    beats: ['The first toll rolls through the hull. Your crew falls silent.', 'A drowned bell-ringer offers to lead you to the cathedral.', 'You reach the bell itself.'],
    choices: {
      ring: ['Ring it', 'Elite fight "The Choir". Win: relic Ys Bell (stun all enemies 1.5 s at combat start). The bell stays rung for later echoes.'],
      silence: ['Silence it', '+12 gold, the story ends quietly.'],
      dive: ['Dive into the cathedral', 'Opens the hidden realm Ys. −6 Hull from the pressure. The bell stays rung for later echoes.'],
    },
  },
  [S.Lamplighter]: {
    title: "Wick's Reef Errand",
    zone: 'Shallows',
    length: '3 rounds',
    hook: 'Three small reef beacons sit dark in the kelp, and Wick needs them lit before the great beacon can be reached.',
    payoff: 'Wick\'s first errand, before the great beacon. Lighting all three joins the Lamplighter unit and unlocks it for later runs.',
    beats: [
      'Wick\'s lantern bobs beside the nearest reef beacon, the first of three. "Small lights first. The great one comes later."',
      'Lighting a reef beacon costs gold but reveals the next wave in full.',
      'With the last reef beacon lit, Wick can carry the lamp on to the great beacon. The Lamplighter signs on as crew.',
    ],
    choices: {
      light: ['Light a reef beacon', '−4 gold. Next wave composition revealed.'],
      wait: ['Sail on', 'Nothing happens. Wick keeps waiting by the beacon.'],
      rest: ['Rest the crew by the reef', '+3 Hull. Wick waits on the reef a little longer.'],
      guide: ['Let Wick guide you home', '+3 gold. No beacon is lit this time.'],
      lightAll: ['Light the last beacon', '−4 gold. Unit "Lamplighter" joins at 2★ and unlocks for later runs.'],
      ignore: ['Leave Wick to it', 'Nothing lost. The last reef wave arrives unannounced, +1 elite.'],
    },
  },
  [S.Mutiny]: {
    title: 'Mutiny on the Brass Nautilus',
    zone: 'Twilight Zone',
    length: '2 rounds',
    hook: 'A diving ship drifts with its crew split in two, and both sides hail you.',
    payoff: 'Sets a run flag: Mechanical Diver trait gets a bonus or a grudge.',
    beats: ['Captain and mutineers each send an offer.', 'You board with the side you chose and fight the other.'],
    choices: {
      captain: ['Side with the captain', 'Brass Diver 2★ joins. Boarding the mutineers next round: they attack 20% faster.'],
      mutineers: ['Side with the mutineers', '2 item components, −5 Hull now.'],
      rob: ['Rob both and leave', '+15 gold. Mechanical Diver units cost +1 for 3 rounds.'],
      boardCaptain: ['Board with the captain', 'Fight the mutineers. Win: Mechanical Diver counts +1 for the run.'],
      boardMutineers: ['Board with the mutineers', 'Fight the officers. Win: +6 gold.'],
    },
  },
  [S.SirensBargain]: {
    title: "The Siren's Bargain",
    zone: 'Kelp Maze',
    length: '1 round + echo',
    hook: "She sings your best fighter's name and offers a trade you will regret either way.",
    payoff: 'Echo round: whatever you gave or kept is doubled or cursed.',
    beats: ['She names the unit holding your strongest item. You answer once. There is no haggling.', 'Three rounds later the song comes back as an echo.'],
    choices: {
      give: ['Give the item', 'Lose your best completed item. Siren Queen joins. The sirens owe you a debt.'],
      refuse: ['Refuse', 'Elite fight against her choir. Win: 1 completed item.'],
      singBack: ['Sing back (needs 2 Sirens)', 'Free: Siren emblem, counts as +1 Siren. The sirens owe you a debt.'],
      echoGive: ['The echo curses', 'The song tears at the hull: −8 Hull.'],
      echoRefuse: ['The echo doubles', 'Her choir leaves another gift: 1 completed item.'],
      echoSing: ['The echo answers', 'The song returns as coins on the deck: +8 gold.'],
    },
  },
  [S.PoseidonsVault]: {
    title: "Poseidon's Vault",
    zone: 'Sunken Ruins → Mythic',
    length: 'Whole stage',
    hook: 'Three locks, three keys, each held by an elite that would rather you did not.',
    payoff: 'A skill-gated jackpot that rewards flawless elite fights.',
    beats: ['Each elite wave in the stage carries one key if you win without losing a unit.', 'The vault door appears beside the boss route.'],
    choices: {
      threeKeys: ['Open with 3 keys', 'Pick 1 of 3 prismatic relics and enter the vault.'],
      twoKeys: ['Open with 2 keys', 'Pick 1 of 3 gold relics.'],
      force: ['Force the door', 'Pick a relic. Boss gains +15% HP.'],
      leave: ['Leave it sealed', '+5 gold from the antechamber.'],
    },
  },
  [S.Whalefall]: {
    title: 'Whalefall',
    zone: 'Hadal Trench',
    length: '4 rounds',
    hook: 'A dead leviathan lies on the trench floor and the whole dark is gathering to feed.',
    payoff: 'Teaches economy versus tempo in one readable choice.',
    beats: ['The carcass settles. It will stay for four rounds.', 'Every round you choose again; the offers grow as it rots.', 'The bloom spreads across the trench floor.', 'Something large arrives for its share.'],
    choices: {
      scavenge: ['Scavenge now', '+6 gold.'],
      bloom: ['Let it bloom', 'Interest cap +1 until the stage ends, stacking.'],
      leave: ['Leave the carcass alone', '+2 Hull. The dark keeps its feast for now.'],
      feeder: ['Wait for the feeder', 'Mini-boss "Bone Eater". Win: 2 completed items. Lose: −14 Hull.'],
    },
  },
  [S.Cartographer]: {
    title: "The Cartographer's Last Chart",
    zone: 'Any zone',
    length: 'Whole run',
    hook: 'Four torn chart pieces, each sold, stolen or found, point somewhere no map admits.',
    payoff: 'Unlocks the Atlantis realm for later runs.',
    beats: ['A first torn piece floats up on the sonar.', 'A second piece, sold by a drowned trader.', 'A third piece, stolen from a wreck.', 'The last piece, found in a cult shrine.', 'The pieces fit together.'],
    choices: {
      safe: ['Safe passage', '+10 Hull and skip this wave.'],
      deep: ['Deep passage', 'Extra elite in this wave, then an augment offer.'],
      sell0: ['Sell the chart', '+8 gold, the story ends.'],
      sell1: ['Sell the chart', '+8 gold, the story ends.'],
      sell2: ['Sell the chart', '+16 gold, the story ends.'],
      sell3: ['Sell the chart', '+24 gold, the story ends.'],
      atlantis: ['Follow the chart', 'Atlantis rises: a realm fight, and Atlantis unlocked for future runs.'],
      lost: ['The chart is incomplete', 'You sell the scraps: +8 gold.'],
    },
  },
  [S.ShedSkin]: {
    title: 'The Shed Skin',
    zone: 'Hadal Trench',
    length: 'Before the boss',
    hook: 'A scale the size of a sail drifts past. Jormungandr has grown again.',
    payoff: 'Lets the player tune the boss fight instead of just meeting it.',
    beats: ['A serpent cult appears and bids for the skin. Your choice changes the boss arena.'],
    choices: {
      craft: ['Craft it', 'Item: World-Serpent Scale (+60 armor, +30 resist).'],
      burn: ['Burn it', 'Boss enrages 20% faster. Boss drops +1 completed item.'],
      cult: ['Give it to the cult', 'Boss starts without its left coil. −10 gold tribute.'],
    },
  },
  [S.StormFeather]: {
    title: 'The Storm-Feather Pilgrim',
    zone: 'Mythic Realm (sky)',
    length: '3 rounds',
    hook: 'A soaked pilgrim hands you one jade feather. "Carry it up. Do not let it fall."',
    payoff: 'A protect-the-carrier goal that changes positioning for three rounds.',
    beats: ['Choose which unit carries the feather.', 'If the carrier dies in a round, the feather cracks.', "You reach the pilgrim's shrine."],
    choices: {
      intact: ['Arrive intact', 'Storm emblem and carrier gains +20% attack speed for the run.'],
      cracked: ['Arrive cracked', '+10 gold as thanks.'],
      broken: ['Feather broken twice', 'Needs two cracks. Storm curse: lightning hits your formation for 3 rounds.'],
    },
  },
  [S.SleepersDream]: {
    title: "The Sleeper's Dream",
    zone: 'Hadal Trench → Mythic',
    length: 'Trench to the storm',
    hook: 'Something under the trench is dreaming of you, and its offers are very generous.',
    payoff: "A greed test with a secret final boss for players who push it and carry Wick's lamp. The storm guardian is the lid it replaces.",
    beats: ['A whisper offers power for a piece of the ship.', 'The whisper returns. The madness meter fills with every gift.', 'The dream grows louder.', 'The storm above is the lid. At full madness, you can wake what sleeps beneath it.'],
    choices: {
      accept: ['Accept a gift', 'Upgrade one augment by a tier. Max Hull −10.'],
      refuse: ['Refuse', '+1 Hull.'],
      bury: ['Bury the whisper', '+4 gold. The dream does not grow.'],
      sing: ['Sing the sirens\' debt', '+6 Hull. Needs a debt from the sirens. The debt quiets the dream.'],
      wake: ['Wake it (full madness)', "Needs Wick's lamp, unlocked earlier or lent this run. Secret boss replaces the final boss and closes the First Mother's answer. Win: prismatic relic + codex ending + Chapter 4."],
    },
  },
};

/** Speaker display names by SpeakerId. */
const BASE_SPEAKER_NAMES: Record<string, string> = {
  [Sp.Captain]: 'Tide Captain',
  [Sp.Wick]: 'Wick, the Lamplighter',
  [Sp.BellRinger]: 'The Bell-ringer',
  [Sp.FirstMate]: 'The First Mate',
  [Sp.Siren]: 'The Siren',
  [Sp.VaultWarden]: 'The Vault Warden',
  [Sp.BoneGatherer]: 'The Bone-gatherer',
  [Sp.Cartographer]: 'The Cartographer',
  [Sp.SerpentPriest]: 'The Serpent Priest',
  [Sp.Pilgrim]: 'The Storm Pilgrim',
  [Sp.Whisper]: 'The Whisper',
};

/** Every story's text: the spine and original side stories here, the voyage sets in stories2 and stories3. */
export const STORY_TEXT: Record<string, StoryText> = { ...BASE_STORY_TEXT, ...VOYAGE_STORY_TEXT, ...VOYAGE2_STORY_TEXT, ...BRANCH_STORY_TEXT };

/** Every speaker's display name. */
export const SPEAKER_NAMES: Record<string, string> = { ...BASE_SPEAKER_NAMES, ...VOYAGE_SPEAKER_NAMES, ...BRANCH_SPEAKER_NAMES };
