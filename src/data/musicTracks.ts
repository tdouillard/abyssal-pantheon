// Track arrangements: the 16 procedural tracks as typed data (progressions, motifs and layers per section).
import {
  MusicInstrument,
  MusicMode,
  MusicRole,
  type MotifStep,
  type MusicLayer,
  type MusicSection,
  type MusicTrack,
  type MusicTrackId,
} from './music';

const R = MusicRole;
const I = MusicInstrument;
const L = (
  role: MusicRole,
  instrument: MusicInstrument,
  octave: number,
  gainDb: number,
  pattern?: string,
): MusicLayer =>
  pattern === undefined ? { role, instrument, octave, gainDb } : { role, instrument, octave, gainDb, pattern };
const S = (bars: number, progression: readonly number[], layers: readonly MusicLayer[]): MusicSection => ({
  bars,
  progression,
  layers,
});
const track = (id: MusicTrackId, spec: Omit<MusicTrack, 'id'>): MusicTrack => ({ id, ...spec });

const MOTIF_SHALLOWS: readonly MotifStep[] = [
  [0, 1],
  [2, 1],
  [4, 2],
  [6, 1],
  [4, 1],
  [2, 2],
];
const MOTIF_WILDS_CALM: readonly MotifStep[] = [
  [0, 1],
  [3, 1],
  [2, 1],
  [0, 1],
  [null, 1],
  [4, 1],
];
const MOTIF_WILDS_HUNT: readonly MotifStep[] = [
  [0, 1],
  [2, 1],
  [3, 1],
  [4, 1],
  [6, 1],
  [4, 1],
  [2, 1],
  [null, 1],
];
const MOTIF_RUINS: readonly MotifStep[] = [
  [4, 2],
  [3, 1],
  [2, 1],
  [0, 2],
  [1, 1],
  [0, 1],
];
const MOTIF_ABYSS: readonly MotifStep[] = [
  [0, 2],
  [1, 2],
  [null, 2],
  [4, 1],
  [3, 1],
];
const MOTIF_ELEMENTAL: readonly MotifStep[] = [
  [0, 1],
  [0, 1],
  [4, 1],
  [3, 1],
  [2, 2],
  [0, 2],
];
const MOTIF_MYTHIC: readonly MotifStep[] = [
  [0, 1],
  [2, 1],
  [4, 1],
  [5, 1],
  [4, 2],
  [2, 1],
  [0, 1],
];
const MOTIF_SHANTY: readonly MotifStep[] = [
  [0, 1],
  [2, 1],
  [4, 1],
  [2, 1],
  [0, 1],
  [null, 1],
];
const MOTIF_LANTERN: readonly MotifStep[] = [
  [4, 1],
  [2, 1],
  [3, 1],
  [2, 1],
  [0, 2],
  [1, 1],
  [2, 1],
];
const MOTIF_CAPTAIN: readonly MotifStep[] = [
  [0, 2],
  [4, 1],
  [5, 1],
  [4, 2],
  [2, 1],
  [1, 1],
];
const MOTIF_BOSS: readonly MotifStep[] = [
  [0, 1],
  [null, 1],
  [0, 1],
  [1, 1],
  [3, 1],
  [4, 1],
  [1, 2],
];

/** The 16 tracks: 2 per biome (voyage and battle), 3 hub tracks and the boss. One section per line keeps the table readable. */
// prettier-ignore
export const MUSIC_TRACKS: Readonly<Record<MusicTrackId, MusicTrack>> = {
  shallowsVoyage: track('shallowsVoyage', {
    tempo: 88, meter: '4/4', rootMidi: 52, mode: MusicMode.Lydian, seed: 1101, motif: MOTIF_SHALLOWS,
    sections: [
      S(8, [0, 1, 3, 0], [L(R.Pad, I.Strings, 0, -20), L(R.Arp, I.Pluck, 1, -24, 'x.x.x.x.'), L(R.Bass, I.Contrabass, -1, -16, 'x.......'), L(R.Melody, I.Flute, 1, -12)]),
      S(8, [3, 4, 0, 5], [L(R.Pad, I.Strings, 0, -20), L(R.Arp, I.Pluck, 1, -24, 'x.x.x.x.'), L(R.Bass, I.Contrabass, -1, -16, 'x.x.....'), L(R.Counter, I.Pluck, 1, -20)]),
      S(8, [0, 3, 1, 0], [L(R.Pad, I.Strings, 0, -20), L(R.Arp, I.Pluck, 1, -24, 'x.x.x.x.'), L(R.Bass, I.Contrabass, -1, -16, 'x.......'), L(R.Melody, I.Flute, 1, -12)]),
      S(8, [4, 3, 0, 0], [L(R.Pad, I.Strings, 0, -20), L(R.Melody, I.Flute, 1, -12), L(R.Counter, I.Pluck, 1, -20), L(R.Bass, I.Contrabass, -1, -16, 'x.......')]),
    ],
  }),
  shallowsBattle: track('shallowsBattle', {
    tempo: 112, meter: '4/4', rootMidi: 52, mode: MusicMode.Ionian, seed: 1102, motif: MOTIF_SHALLOWS,
    sections: [
      S(8, [0, 4, 5, 3], [L(R.Pad, I.Strings, 0, -22), L(R.Arp, I.Pluck, 1, -22, 'xxxxxxxx'), L(R.Bass, I.Contrabass, -1, -14, 'x.x.x.x.'), L(R.Melody, I.Brass, 1, -12), L(R.Perc, I.FrameDrum, 0, -20, 'X.x.X.x.')]),
      S(8, [5, 3, 0, 4], [L(R.Pad, I.Strings, 0, -22), L(R.Arp, I.Pluck, 1, -22, 'xxxxxxxx'), L(R.Bass, I.Contrabass, -1, -14, 'x.x.x.x.'), L(R.Counter, I.Brass, 0, -18), L(R.Perc, I.FrameDrum, 0, -20, 'X.x.X.x.')]),
      S(8, [0, 4, 5, 3], [L(R.Pad, I.Strings, 0, -22), L(R.Arp, I.Pluck, 1, -22, 'xxxxxxxx'), L(R.Bass, I.Contrabass, -1, -14, 'x.x.x.x.'), L(R.Melody, I.Brass, 1, -12), L(R.Perc, I.FrameDrum, 0, -20, 'X.x.X.x.')]),
      S(8, [0, 3, 4, 0], [L(R.Pad, I.Strings, 0, -22), L(R.Counter, I.Brass, 0, -18), L(R.Swell, I.Cymbal, 1, -28), L(R.Bass, I.Contrabass, -1, -14, 'x.x.x.x.')]),
    ],
  }),
  wildsVoyage: track('wildsVoyage', {
    tempo: 76, meter: '6/8', rootMidi: 50, mode: MusicMode.Dorian, seed: 1201, motif: MOTIF_WILDS_CALM,
    sections: [
      S(8, [0, 3, 0, 6], [L(R.Pad, I.Strings, 0, -22), L(R.Arp, I.Pluck, 1, -20, 'x.x.x.'), L(R.Bass, I.Contrabass, -1, -16, 'x..x..'), L(R.Melody, I.Flute, 1, -12)]),
      S(8, [4, 0, 3, 0], [L(R.Pad, I.Strings, 0, -22), L(R.Arp, I.Pluck, 1, -20, 'x.x.x.'), L(R.Bass, I.Contrabass, -1, -16, 'x..x..'), L(R.Counter, I.Reed, 0, -22)]),
      S(8, [0, 6, 3, 4], [L(R.Pad, I.Strings, 0, -22), L(R.Arp, I.Pluck, 1, -20, 'x.x.x.'), L(R.Bass, I.Contrabass, -1, -16, 'x..x..'), L(R.Melody, I.Flute, 1, -12)]),
      S(8, [5, 4, 3, 0], [L(R.Pad, I.Strings, 0, -22), L(R.Melody, I.Flute, 1, -12), L(R.Counter, I.Reed, 0, -22), L(R.Bass, I.Contrabass, -1, -16, 'x..x..')]),
    ],
  }),
  wildsBattle: track('wildsBattle', {
    tempo: 120, meter: '4/4', rootMidi: 50, mode: MusicMode.Dorian, seed: 1202, motif: MOTIF_WILDS_HUNT,
    sections: [
      S(8, [0, 3, 5, 4], [L(R.Pad, I.Strings, 0, -22), L(R.Arp, I.Pluck, 1, -20, 'x.x.x.x.'), L(R.Bass, I.Contrabass, -1, -14, 'x.x.x.x.'), L(R.Melody, I.Reed, 1, -12), L(R.Perc, I.FrameDrum, 0, -22, 'x.xx.x.x')]),
      S(8, [0, 6, 3, 4], [L(R.Pad, I.Strings, 0, -22), L(R.Arp, I.Pluck, 1, -20, 'x.x.x.x.'), L(R.Bass, I.Contrabass, -1, -14, 'x.x.x.x.'), L(R.Counter, I.Flute, 1, -20), L(R.Perc, I.FrameDrum, 0, -22, 'x.xx.x.x')]),
      S(8, [0, 3, 5, 4], [L(R.Pad, I.Strings, 0, -22), L(R.Arp, I.Pluck, 1, -20, 'x.x.x.x.'), L(R.Bass, I.Contrabass, -1, -14, 'x.x.x.x.'), L(R.Melody, I.Reed, 1, -12), L(R.Perc, I.FrameDrum, 0, -22, 'x.xx.x.x')]),
      S(8, [6, 3, 0, 0], [L(R.Pad, I.Strings, 0, -22), L(R.Melody, I.Reed, 1, -12), L(R.Bass, I.Contrabass, -1, -14, 'x.x.x.x.'), L(R.Swell, I.Cymbal, 1, -28)]),
    ],
  }),
  ruinsVoyage: track('ruinsVoyage', {
    tempo: 72, meter: '4/4', rootMidi: 50, mode: MusicMode.Aeolian, seed: 1301, motif: MOTIF_RUINS,
    sections: [
      S(8, [0, 5, 6, 0], [L(R.Pad, I.Choir, 0, -20), L(R.Arp, I.Celesta, 2, -24, 'x.......'), L(R.Bass, I.Contrabass, -1, -16, 'x.......'), L(R.Melody, I.Choir, 1, -14)]),
      S(8, [3, 0, 4, 0], [L(R.Pad, I.Choir, 0, -20), L(R.Pad, I.Brass, -1, -26), L(R.Arp, I.Celesta, 2, -24, 'x.....x.'), L(R.Counter, I.Brass, 0, -22)]),
      S(8, [0, 2, 5, 6], [L(R.Pad, I.Choir, 0, -20), L(R.Arp, I.Celesta, 2, -24, 'x.......'), L(R.Bass, I.Contrabass, -1, -16, 'x.......'), L(R.Melody, I.Choir, 1, -14)]),
      S(8, [4, 5, 0, 0], [L(R.Pad, I.Choir, 0, -20), L(R.Pad, I.Brass, -1, -26), L(R.Arp, I.Celesta, 2, -24, 'x.....x.'), L(R.Counter, I.Brass, 0, -22)]),
    ],
  }),
  ruinsBattle: track('ruinsBattle', {
    tempo: 118, meter: '4/4', rootMidi: 50, mode: MusicMode.HarmonicMinor, seed: 1302, motif: MOTIF_RUINS,
    sections: [
      S(8, [0, 5, 3, 4], [L(R.Pad, I.Choir, 0, -22), L(R.Bass, I.Contrabass, -1, -14, 'x...x...'), L(R.Perc, I.Timpani, 0, -16, 'X...x.x.'), L(R.Melody, I.Brass, 1, -10)]),
      S(8, [0, 6, 5, 4], [L(R.Pad, I.Choir, 0, -22), L(R.Bass, I.Contrabass, -1, -14, 'x...x...'), L(R.Perc, I.Timpani, 0, -16, 'X...x.x.'), L(R.Perc, I.FrameDrum, 0, -24, '..x...x.'), L(R.Counter, I.Brass, 0, -18)]),
      S(8, [0, 5, 3, 4], [L(R.Pad, I.Choir, 0, -22), L(R.Bass, I.Contrabass, -1, -14, 'x...x...'), L(R.Perc, I.Timpani, 0, -16, 'X...x.x.'), L(R.Melody, I.Brass, 1, -10), L(R.Perc, I.FrameDrum, 0, -24, '..x...x.')]),
      S(8, [0, 3, 5, 0], [L(R.Pad, I.Choir, 0, -22), L(R.Counter, I.Brass, 0, -18), L(R.Swell, I.Cymbal, 1, -30), L(R.Bass, I.Contrabass, -1, -14, 'x...x...')]),
    ],
  }),
  abyssVoyage: track('abyssVoyage', {
    tempo: 60, meter: '4/4', rootMidi: 46, mode: MusicMode.Phrygian, seed: 1401, motif: MOTIF_ABYSS,
    sections: [
      S(8, [0, 1, 0, 1], [L(R.Pad, I.Contrabass, -2, -16), L(R.Pad, I.Choir, 0, -24), L(R.Arp, I.Celesta, 2, -24, 'x.......'), L(R.Melody, I.Flute, 1, -18), L(R.Swell, I.Cymbal, 1, -30)]),
      S(8, [0, 4, 1, 0], [L(R.Pad, I.Contrabass, -2, -16), L(R.Pad, I.Choir, 0, -24), L(R.Arp, I.Celesta, 2, -24, 'x.......'), L(R.Melody, I.Flute, 1, -18)]),
      S(8, [0, 1, 0, 5], [L(R.Pad, I.Contrabass, -2, -16), L(R.Pad, I.Choir, 0, -24), L(R.Arp, I.Celesta, 2, -24, 'x.......'), L(R.Melody, I.Flute, 1, -18), L(R.Swell, I.Cymbal, 1, -30)]),
      S(8, [1, 0, 1, 0], [L(R.Pad, I.Contrabass, -2, -16), L(R.Pad, I.Choir, 0, -24), L(R.Arp, I.Celesta, 2, -24, 'x.......')]),
    ],
  }),
  abyssBattle: track('abyssBattle', {
    tempo: 104, meter: '4/4', rootMidi: 46, mode: MusicMode.Phrygian, seed: 1402, motif: MOTIF_ABYSS,
    sections: [
      S(8, [0, 1, 0, 1], [L(R.Pad, I.Choir, 0, -20), L(R.Bass, I.Contrabass, -1, -14, 'x.x.x.x.'), L(R.Perc, I.Timpani, 0, -14, 'X...X.x.'), L(R.Melody, I.Brass, 1, -14)]),
      S(8, [0, 4, 1, 0], [L(R.Pad, I.Choir, 0, -20), L(R.Bass, I.Contrabass, -1, -14, 'x.x.x.x.'), L(R.Perc, I.Timpani, 0, -14, 'X...X.x.'), L(R.Counter, I.Brass, 0, -20)]),
      S(8, [0, 1, 5, 1], [L(R.Pad, I.Choir, 0, -20), L(R.Bass, I.Contrabass, -1, -14, 'x.x.x.x.'), L(R.Perc, I.Timpani, 0, -14, 'X...X.x.'), L(R.Melody, I.Brass, 1, -14)]),
      S(8, [1, 0, 1, 0], [L(R.Pad, I.Choir, 0, -20), L(R.Counter, I.Brass, 0, -20), L(R.Swell, I.Cymbal, 1, -30), L(R.Bass, I.Contrabass, -1, -14, 'x.x.x.x.')]),
    ],
  }),
  elementalVoyage: track('elementalVoyage', {
    tempo: 84, meter: '4/4', rootMidi: 48, mode: MusicMode.HarmonicMinor, seed: 1501, motif: MOTIF_ELEMENTAL,
    sections: [
      S(8, [0, 4, 3, 4], [L(R.Pad, I.Strings, 0, -22), L(R.Bass, I.Contrabass, -1, -14, 'x.......'), L(R.Melody, I.Reed, 1, -14), L(R.Perc, I.Brass, 0, -20, 'x...x...')]),
      S(8, [5, 6, 0, 4], [L(R.Pad, I.Strings, 0, -22), L(R.Bass, I.Contrabass, -1, -14, 'x.......'), L(R.Perc, I.Brass, 0, -20, 'x...x...'), L(R.Perc, I.Timpani, 0, -24, 'x.......')]),
      S(8, [0, 4, 3, 4], [L(R.Pad, I.Strings, 0, -22), L(R.Bass, I.Contrabass, -1, -14, 'x.......'), L(R.Melody, I.Reed, 1, -14), L(R.Perc, I.Timpani, 0, -24, 'x.......')]),
      S(8, [5, 3, 4, 0], [L(R.Pad, I.Strings, 0, -22), L(R.Bass, I.Contrabass, -1, -14, 'x.......'), L(R.Melody, I.Reed, 1, -14), L(R.Perc, I.Brass, 0, -20, 'x...x...'), L(R.Perc, I.Timpani, 0, -24, 'x.......')]),
    ],
  }),
  elementalBattle: track('elementalBattle', {
    tempo: 128, meter: '4/4', rootMidi: 48, mode: MusicMode.HarmonicMinor, seed: 1502, motif: MOTIF_ELEMENTAL,
    sections: [
      S(8, [0, 5, 3, 4], [L(R.Pad, I.Strings, 0, -22), L(R.Bass, I.Contrabass, -1, -12, 'x.x.x.x.'), L(R.Perc, I.Timpani, 0, -12, 'X.x.x.xX'), L(R.Perc, I.Brass, 0, -14, 'x.....x.'), L(R.Melody, I.Brass, 1, -10)]),
      S(8, [0, 6, 5, 4], [L(R.Pad, I.Strings, 0, -22), L(R.Bass, I.Contrabass, -1, -12, 'x.x.x.x.'), L(R.Perc, I.Timpani, 0, -12, 'X.x.x.xX'), L(R.Perc, I.FrameDrum, 0, -20, 'x.x.x.x.'), L(R.Counter, I.Brass, 0, -16)]),
      S(8, [0, 4, 5, 0], [L(R.Pad, I.Strings, 0, -22), L(R.Bass, I.Contrabass, -1, -12, 'x.x.x.x.'), L(R.Perc, I.Timpani, 0, -12, 'X.x.x.xX'), L(R.Perc, I.Brass, 0, -14, 'x.....x.'), L(R.Melody, I.Brass, 1, -10), L(R.Perc, I.FrameDrum, 0, -20, 'x.x.x.x.')]),
      S(8, [5, 3, 4, 0], [L(R.Pad, I.Strings, 0, -22), L(R.Bass, I.Contrabass, -1, -12, 'x.x.x.x.'), L(R.Perc, I.Timpani, 0, -12, 'X.x.x.xX'), L(R.Swell, I.Cymbal, 1, -26), L(R.Counter, I.Brass, 0, -16)]),
    ],
  }),
  mythicVoyage: track('mythicVoyage', {
    tempo: 76, meter: '4/4', rootMidi: 52, mode: MusicMode.Mixolydian, seed: 1601, motif: MOTIF_MYTHIC,
    sections: [
      S(8, [0, 3, 4, 0], [L(R.Pad, I.Strings, 0, -18), L(R.Pad, I.Choir, 0, -22), L(R.Arp, I.Pluck, 1, -20, 'x.x.x.x.'), L(R.Melody, I.Flute, 1, -12), L(R.Bass, I.Contrabass, -1, -16, 'x.......')]),
      S(8, [4, 5, 3, 0], [L(R.Pad, I.Strings, 0, -18), L(R.Arp, I.Pluck, 1, -20, 'x.x.x.x.'), L(R.Counter, I.Brass, 0, -24), L(R.Perc, I.Timpani, 0, -28, 'x.......'), L(R.Bass, I.Contrabass, -1, -16, 'x.......')]),
      S(8, [0, 3, 6, 0], [L(R.Pad, I.Strings, 0, -18), L(R.Pad, I.Choir, 0, -22), L(R.Arp, I.Pluck, 1, -20, 'x.x.x.x.'), L(R.Melody, I.Flute, 1, -12), L(R.Bass, I.Contrabass, -1, -16, 'x.......')]),
      S(8, [5, 3, 4, 0], [L(R.Pad, I.Strings, 0, -18), L(R.Pad, I.Choir, 0, -22), L(R.Counter, I.Brass, 0, -24), L(R.Perc, I.Timpani, 0, -28, 'x.......'), L(R.Melody, I.Flute, 1, -12)]),
    ],
  }),
  mythicBattle: track('mythicBattle', {
    tempo: 126, meter: '4/4', rootMidi: 52, mode: MusicMode.Mixolydian, seed: 1602, motif: MOTIF_MYTHIC,
    sections: [
      S(8, [0, 3, 4, 0], [L(R.Pad, I.Strings, 0, -20), L(R.Pad, I.Choir, 0, -18), L(R.Bass, I.Contrabass, -1, -14, 'x.x.x.x.'), L(R.Perc, I.Timpani, 0, -12, 'X.x.X.x.'), L(R.Melody, I.Brass, 1, -10)]),
      S(8, [5, 3, 0, 4], [L(R.Pad, I.Strings, 0, -20), L(R.Bass, I.Contrabass, -1, -14, 'x.x.x.x.'), L(R.Perc, I.Timpani, 0, -12, 'X.x.X.x.'), L(R.Perc, I.FrameDrum, 0, -22, '..x...x.'), L(R.Counter, I.Brass, 0, -14)]),
      S(8, [0, 3, 4, 0], [L(R.Pad, I.Strings, 0, -20), L(R.Pad, I.Choir, 0, -18), L(R.Bass, I.Contrabass, -1, -14, 'x.x.x.x.'), L(R.Perc, I.Timpani, 0, -12, 'X.x.X.x.'), L(R.Melody, I.Brass, 1, -10)]),
      S(8, [0, 4, 5, 0], [L(R.Pad, I.Strings, 0, -20), L(R.Pad, I.Choir, 0, -18), L(R.Bass, I.Contrabass, -1, -14, 'x.x.x.x.'), L(R.Perc, I.Timpani, 0, -12, 'X.x.X.x.'), L(R.Counter, I.Brass, 0, -14), L(R.Swell, I.Cymbal, 1, -26)]),
    ],
  }),
  hubShanty: track('hubShanty', {
    tempo: 104, meter: '6/8', rootMidi: 50, mode: MusicMode.Mixolydian, seed: 1701, motif: MOTIF_SHANTY,
    sections: [
      S(8, [0, 3, 0, 4], [L(R.Melody, I.Reed, 1, -10), L(R.Arp, I.Pluck, 0, -18, 'x.x.x.'), L(R.Perc, I.FrameDrum, 0, -18, 'X.x.x.'), L(R.Bass, I.Contrabass, -1, -14, 'x..x..')]),
      S(8, [4, 4, 0, 0], [L(R.Melody, I.Reed, 1, -10), L(R.Counter, I.Pluck, 1, -20), L(R.Arp, I.Pluck, 0, -18, 'x.x.x.'), L(R.Perc, I.FrameDrum, 0, -18, 'X.x.x.'), L(R.Bass, I.Contrabass, -1, -14, 'x..x..')]),
      S(8, [0, 3, 4, 0], [L(R.Melody, I.Reed, 1, -10), L(R.Arp, I.Pluck, 0, -18, 'x.x.x.'), L(R.Perc, I.FrameDrum, 0, -18, 'X.x.x.'), L(R.Bass, I.Contrabass, -1, -14, 'x..x..')]),
      S(8, [3, 4, 0, 0], [L(R.Melody, I.Reed, 1, -10), L(R.Counter, I.Pluck, 1, -20), L(R.Arp, I.Pluck, 0, -18, 'x.x.x.'), L(R.Perc, I.FrameDrum, 0, -18, 'X.x.x.')]),
    ],
  }),
  hubLantern: track('hubLantern', {
    tempo: 66, meter: '4/4', rootMidi: 55, mode: MusicMode.Ionian, seed: 1702, motif: MOTIF_LANTERN,
    sections: [
      S(8, [0, 3, 4, 0], [L(R.Pad, I.Strings, 0, -24), L(R.Arp, I.Pluck, 0, -20, 'x.x.x.x.'), L(R.Melody, I.Celesta, 1, -12), L(R.Bass, I.Contrabass, -1, -24, 'x.......')]),
      S(8, [5, 3, 4, 0], [L(R.Pad, I.Strings, 0, -24), L(R.Arp, I.Pluck, 0, -20, 'x.x.x.x.'), L(R.Melody, I.Celesta, 1, -12)]),
      S(8, [0, 4, 5, 3], [L(R.Pad, I.Strings, 0, -24), L(R.Arp, I.Pluck, 0, -20, 'x.x.x.x.'), L(R.Melody, I.Celesta, 1, -12), L(R.Bass, I.Contrabass, -1, -24, 'x.......')]),
      S(8, [0, 3, 0, 4], [L(R.Pad, I.Strings, 0, -24), L(R.Arp, I.Pluck, 0, -20, 'x.x.x.x.'), L(R.Counter, I.Flute, 1, -22)]),
    ],
  }),
  hubCaptain: track('hubCaptain', {
    tempo: 80, meter: '4/4', rootMidi: 52, mode: MusicMode.Mixolydian, seed: 1703, motif: MOTIF_CAPTAIN,
    sections: [
      S(8, [0, 3, 4, 0], [L(R.Pad, I.Strings, 0, -20), L(R.Melody, I.Strings, 1, -12), L(R.Bass, I.Contrabass, -1, -16, 'x...x...')]),
      S(8, [5, 3, 4, 0], [L(R.Pad, I.Strings, 0, -20), L(R.Melody, I.Strings, 1, -12), L(R.Counter, I.Brass, 0, -16), L(R.Bass, I.Contrabass, -1, -16, 'x...x...')]),
      S(8, [0, 4, 5, 3], [L(R.Pad, I.Strings, 0, -20), L(R.Melody, I.Strings, 1, -12), L(R.Bass, I.Contrabass, -1, -16, 'x...x...')]),
      S(8, [3, 4, 0, 0], [L(R.Pad, I.Strings, 0, -20), L(R.Counter, I.Brass, 0, -16), L(R.Bass, I.Contrabass, -1, -16, 'x...x...')]),
    ],
  }),
  boss: track('boss', {
    tempo: 132, meter: '4/4', rootMidi: 45, mode: MusicMode.HarmonicMinor, seed: 1801, motif: MOTIF_BOSS,
    sections: [
      S(8, [0, 5, 3, 4], [L(R.Pad, I.Choir, 0, -16), L(R.Bass, I.Contrabass, -1, -12, 'x.x.x.x.'), L(R.Perc, I.Timpani, 0, -10, 'X.x.X.x.'), L(R.Melody, I.Brass, 1, -8), L(R.Swell, I.Cymbal, 1, -26)]),
      S(8, [0, 6, 5, 4], [L(R.Pad, I.Choir, 0, -16), L(R.Bass, I.Contrabass, -1, -12, 'x.x.x.x.'), L(R.Perc, I.Timpani, 0, -10, 'X.x.X.x.'), L(R.Counter, I.Brass, 0, -14)]),
      S(8, [0, 1, 5, 4], [L(R.Pad, I.Choir, 0, -16), L(R.Bass, I.Contrabass, -1, -12, 'x.x.x.x.'), L(R.Perc, I.Timpani, 0, -10, 'X.x.X.x.'), L(R.Melody, I.Brass, 1, -8)]),
      S(8, [0, 5, 3, 0], [L(R.Pad, I.Choir, 0, -16), L(R.Bass, I.Contrabass, -1, -12, 'x.x.x.x.'), L(R.Perc, I.Timpani, 0, -10, 'X.x.X.x.'), L(R.Counter, I.Brass, 0, -14), L(R.Swell, I.Cymbal, 1, -26)]),
    ],
  }),
};
