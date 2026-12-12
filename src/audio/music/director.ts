// Maps game cues to music tracks; the hub rotates through its three tracks each time it is re-entered.
import { biomeOf } from '../../data/biomes';
import {
  BIOME_TRACKS,
  BOSS_TRACK_ID,
  HUB_TRACK_IDS,
  MusicCueKind,
  type HubTrackId,
  type MusicCue,
  type MusicTrackId,
} from '../../data/music';

const HUB_NOT_YET_PLAYED = -1;

/** Hub track at a rotation index; out-of-range indices fall back to the first hub track. */
export function hubTrack(index: number): HubTrackId {
  return HUB_TRACK_IDS[index] ?? HUB_TRACK_IDS[0];
}

/** The next hub rotation index: the first entry starts at the first track. */
export function nextHubIndex(index: number): number {
  return index < 0 ? 0 : (index + 1) % HUB_TRACK_IDS.length;
}

/** Track for a cue, or null for silence. `hubIndex` picks the hub track for hub cues. */
export function trackForCue(cue: MusicCue, hubIndex: number): MusicTrackId | null {
  switch (cue.kind) {
    case MusicCueKind.Hub:
      return hubTrack(hubIndex);
    case MusicCueKind.Voyage:
      return BIOME_TRACKS[biomeOf(cue.worldId)].voyage;
    case MusicCueKind.Battle:
      return BIOME_TRACKS[biomeOf(cue.worldId)].battle;
    case MusicCueKind.Boss:
      return BOSS_TRACK_ID;
    case MusicCueKind.Silence:
      return null;
  }
}

/** Remembers the current cue and hub rotation so cue changes resolve to the right track. */
export class MusicDirector {
  private cue: MusicCue = { kind: MusicCueKind.Silence };
  private hubIndex = HUB_NOT_YET_PLAYED;

  /** Resolves a cue to its track. Entering the hub from any other cue advances the hub rotation. */
  resolve(cue: MusicCue): MusicTrackId | null {
    if (cue.kind === MusicCueKind.Hub && this.cue.kind !== MusicCueKind.Hub) {
      this.hubIndex = nextHubIndex(this.hubIndex);
    }
    this.cue = cue;
    return trackForCue(cue, this.hubIndex);
  }

  /** Moves the hub rotation on and returns the new hub track. */
  nextHub(): HubTrackId {
    this.hubIndex = nextHubIndex(this.hubIndex);
    return hubTrack(this.hubIndex);
  }
}
