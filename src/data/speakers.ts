// Everyone who speaks in a story. Names live in i18n (`speaker.<id>`); portraits are generated in src/render/pixel/portraits/.
import { AccentToken, type SpeakerDef } from '../core/content/story';
import { AssetFolder, assetKey } from '../assets/manifest';
import { SpeakerId } from './ids';

/** Manifest key of a speaker's portrait: ui/portrait-<id>. */
export const portraitKeyOf = (id: string): string => assetKey(AssetFolder.Ui, `portrait-${id}`);

const speaker = (id: string, accent: AccentToken): SpeakerDef => ({ id, portraitKey: portraitKeyOf(id), accent });

export const SPEAKERS: readonly SpeakerDef[] = [
  speaker(SpeakerId.Captain, AccentToken.Brass),
  speaker(SpeakerId.Wick, AccentToken.Brass),
  speaker(SpeakerId.BellRinger, AccentToken.Rune),
  speaker(SpeakerId.FirstMate, AccentToken.Brass),
  speaker(SpeakerId.Siren, AccentToken.ZoneB),
  speaker(SpeakerId.VaultWarden, AccentToken.Brass),
  speaker(SpeakerId.BoneGatherer, AccentToken.Rune),
  speaker(SpeakerId.Cartographer, AccentToken.Brass),
  speaker(SpeakerId.SerpentPriest, AccentToken.ZoneA),
  speaker(SpeakerId.Pilgrim, AccentToken.ZoneA),
  speaker(SpeakerId.Whisper, AccentToken.ZoneB),
  speaker(SpeakerId.Cook, AccentToken.Brass),
  speaker(SpeakerId.Diver, AccentToken.ZoneA),
  speaker(SpeakerId.Navigator, AccentToken.Brass),
  speaker(SpeakerId.PearlMerchant, AccentToken.ZoneA),
  speaker(SpeakerId.GhostCaptain, AccentToken.Rune),
  speaker(SpeakerId.CoralWitch, AccentToken.ZoneB),
  speaker(SpeakerId.Smuggler, AccentToken.Brass),
  speaker(SpeakerId.ChoirMother, AccentToken.Rune),
  speaker(SpeakerId.Tinkerer, AccentToken.Brass),
  speaker(SpeakerId.Hermit, AccentToken.ZoneA),
  speaker(SpeakerId.Ferryman, AccentToken.Brass),
  speaker(SpeakerId.FirstMother, AccentToken.Rune),
];
