// Portrait art table keyed by speaker id.
import { SpeakerId } from '../../../data/ids';
import { CAPTAIN, CARTOGRAPHER, FIRST_MATE, PILGRIM, WICK } from './artCrew';
import { BELL_RINGER, BONE_GATHERER, SERPENT_PRIEST, SIREN, VAULT_WARDEN, WHISPER } from './artDeep';
import type { PortraitArt } from './paint';

export const PORTRAIT_ART: Readonly<Record<string, PortraitArt>> = {
  [SpeakerId.Captain]: CAPTAIN,
  [SpeakerId.Wick]: WICK,
  [SpeakerId.BellRinger]: BELL_RINGER,
  [SpeakerId.FirstMate]: FIRST_MATE,
  [SpeakerId.Siren]: SIREN,
  [SpeakerId.VaultWarden]: VAULT_WARDEN,
  [SpeakerId.BoneGatherer]: BONE_GATHERER,
  [SpeakerId.Cartographer]: CARTOGRAPHER,
  [SpeakerId.SerpentPriest]: SERPENT_PRIEST,
  [SpeakerId.Pilgrim]: PILGRIM,
  [SpeakerId.Whisper]: WHISPER,
};
