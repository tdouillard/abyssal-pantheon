// Music engine types: voice inputs, composed note events and notes placed on the audio clock.
import type { MusicInstrument, MusicRole } from '../../data/music';

/** Where a voice plays: its output node, plus the shared noise buffer for breath and percussion. */
export interface VoiceTarget {
  readonly ctx: AudioContext;
  readonly out: AudioNode;
  readonly noise: AudioBuffer;
}

/** One note as a voice sees it: absolute start time, length in seconds, frequency and linear velocity. */
export interface VoiceNote {
  readonly when: number;
  readonly seconds: number;
  readonly freq: number;
  readonly velocity: number;
}

/** Plays one note and returns the audio time at which its nodes have fully released. */
export type VoiceFn = (target: VoiceTarget, note: VoiceNote) => number;

/** A note in loop time (quarter-note beats), produced by the pure composer. */
export interface NoteEvent {
  readonly beat: number;
  readonly beats: number;
  readonly midi: number;
  readonly velocity: number;
  readonly instrument: MusicInstrument;
  readonly role: MusicRole;
}

/** One full pass of a track. Playback loops it seamlessly. */
export interface ComposedLoop {
  readonly lengthBeats: number;
  readonly events: readonly NoteEvent[];
}

/** A note placed on the audio clock, ready to become a voice. */
export interface ScheduledNote {
  readonly when: number;
  readonly seconds: number;
  readonly midi: number;
  readonly velocity: number;
  readonly instrument: MusicInstrument;
}
