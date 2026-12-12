// Pure pitch helpers: scale degrees to MIDI notes, chord stacks, and MIDI to frequency and amplitude.
import { MUSIC } from '../../config/music';
import { MODE_STEPS, type MusicTrack } from '../../data/music';

/** Semitone offset of a scale degree; degrees past the scale wrap into higher octaves. */
export function scaleSemitones(steps: readonly number[], degree: number): number {
  const size = steps.length;
  const wraps = Math.floor(degree / size);
  const index = degree - wraps * size;
  return (steps[index] ?? 0) + wraps * MUSIC.semitonesPerOctave;
}

/** MIDI note for a scale degree (0 is the tonic) shifted by whole octaves. */
export function noteMidi(track: Pick<MusicTrack, 'rootMidi' | 'mode'>, degree: number, octave: number): number {
  return track.rootMidi + octave * MUSIC.semitonesPerOctave + scaleSemitones(MODE_STEPS[track.mode], degree);
}

/** The scale degrees of a triad built on `degree` (every other scale step). */
export function chordDegrees(degree: number): readonly [number, number, number] {
  return [degree, degree + 2, degree + 4];
}

/** Equal-temperament frequency of a MIDI note, referenced to A4. */
export function midiToHz(midi: number): number {
  return MUSIC.a4Hz * 2 ** ((midi - MUSIC.a4Midi) / MUSIC.semitonesPerOctave);
}

/** Linear amplitude of a level in dB. */
export function dbToAmplitude(db: number): number {
  return 10 ** (db / MUSIC.dbPerAmpDecade);
}
