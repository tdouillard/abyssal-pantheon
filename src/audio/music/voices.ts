// Instrument registry and voice budget: when the mix is full, the quietest new notes are the ones dropped.
import { MusicInstrument } from '../../data/music';
import { playCymbal, playFrameDrum, playTimpani } from './percussion';
import {
  playBrass,
  playCelesta,
  playChoir,
  playContrabass,
  playFlute,
  playPluck,
  playReed,
  playStrings,
} from './tonal';
import type { VoiceFn } from './types';

export const VOICES: Readonly<Record<MusicInstrument, VoiceFn>> = {
  [MusicInstrument.Strings]: playStrings,
  [MusicInstrument.Pluck]: playPluck,
  [MusicInstrument.Brass]: playBrass,
  [MusicInstrument.Flute]: playFlute,
  [MusicInstrument.Choir]: playChoir,
  [MusicInstrument.Celesta]: playCelesta,
  [MusicInstrument.Contrabass]: playContrabass,
  [MusicInstrument.Reed]: playReed,
  [MusicInstrument.Timpani]: playTimpani,
  [MusicInstrument.FrameDrum]: playFrameDrum,
  [MusicInstrument.Cymbal]: playCymbal,
};

/** Keeps as many of the new notes as the free voices allow, loudest first. */
export function capVoices<T extends { readonly velocity: number }>(
  items: readonly T[],
  busy: number,
  cap: number,
): T[] {
  const room = Math.max(0, cap - busy);
  if (items.length <= room) return [...items];
  return [...items].sort((a, b) => b.velocity - a.velocity).slice(0, room);
}
