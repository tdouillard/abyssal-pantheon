// English boss entrance cards: the short display name, the epithet under it, and one whisper line per boss.
import { BossId as B } from '../../data/ids';

export interface BossIntroText {
  readonly name: string;
  readonly title: string;
  readonly whisper: string;
}

export const BOSS_INTRO_TEXT: Record<string, BossIntroText> = {
  [B.Kraken]: { name: 'The Kraken', title: 'the Ink-Veiled Terror', whisper: 'Something in the black water has been counting your ships.' },
  [B.Jormungandr]: { name: 'Jormungandr', title: 'the World-Serpent', whisper: 'Its coils are wrapped around the world, and they are beginning to tighten.' },
  [B.Quetzalcoatl]: { name: 'Quetzalcoatl', title: 'the Feathered Storm', whisper: 'Feathers of lightning fall through the clouds and never reach the sea.' },
  [B.Sleeper]: { name: 'The Sleeper', title: 'the Thing Beneath the Dream', whisper: 'It has been dreaming of your ship for a very long time, and the dream is waking.' },
  [B.Scylla]: { name: 'Scylla', title: 'the Strait-Hag', whisper: 'Six eel-hounds bark from the sea below her hips, and they are hungry.' },
  [B.Leviathan]: { name: 'Leviathan', title: 'the Abyssal Whale-Dragon', whisper: 'Its song runs so deep that the drowned hear their own names in it.' },
  [B.Tiamat]: { name: 'Tiamat', title: 'Mother of the Primordial Brine', whisper: 'Salt and sweet water beat in one heart, and every wave is one of her children.' },
};
