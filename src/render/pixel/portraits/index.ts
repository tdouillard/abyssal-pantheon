// Portrait art table keyed by speaker id.
import { SpeakerId } from '../../../data/ids';
import { CAPTAIN, CARTOGRAPHER, FIRST_MATE, PILGRIM, WICK } from './artCrew';
import { BELL_RINGER, BONE_GATHERER, SERPENT_PRIEST, SIREN, VAULT_WARDEN, WHISPER } from './artDeep';
import { CHOIR_MOTHER, CORAL_WITCH, HERMIT, SMUGGLER, TINKERER } from './artVoyage2';
import { FERRYMAN, FIRST_MOTHER } from './artBranch';
import { COOK, DIVER, GHOST_CAPTAIN, NAVIGATOR, PEARL_MERCHANT } from './artVoyage';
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
  [SpeakerId.Cook]: COOK,
  [SpeakerId.Diver]: DIVER,
  [SpeakerId.Navigator]: NAVIGATOR,
  [SpeakerId.PearlMerchant]: PEARL_MERCHANT,
  [SpeakerId.GhostCaptain]: GHOST_CAPTAIN,
  [SpeakerId.CoralWitch]: CORAL_WITCH,
  [SpeakerId.Smuggler]: SMUGGLER,
  [SpeakerId.ChoirMother]: CHOIR_MOTHER,
  [SpeakerId.Tinkerer]: TINKERER,
  [SpeakerId.Hermit]: HERMIT,
  [SpeakerId.Ferryman]: FERRYMAN,
  [SpeakerId.FirstMother]: FIRST_MOTHER,
};
