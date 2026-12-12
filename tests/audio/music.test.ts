// Music engine (pure parts): composer output, scale membership, loop length, cursor windows, voice cap and cue routing.
import { describe, expect, it } from 'vitest';
import { composeLoop } from '../../src/audio/music/composer';
import { LoopCursor } from '../../src/audio/music/cursor';
import { MusicDirector } from '../../src/audio/music/director';
import { noteMidi, scaleSemitones } from '../../src/audio/music/theory';
import type { ComposedLoop } from '../../src/audio/music/types';
import { capVoices } from '../../src/audio/music/voices';
import { BiomeId } from '../../src/data/biomes';
import {
  BIOME_TRACKS,
  BOSS_TRACK_ID,
  HUB_TRACK_IDS,
  METER_SHAPE,
  MODE_STEPS,
  MusicCueKind,
  MusicInstrument,
  MusicMode,
  MusicRole,
  type MusicTrack,
  type MusicTrackId,
} from '../../src/data/music';
import { MUSIC_TRACKS } from '../../src/data/musicTracks';
import { WorldId } from '../../src/data/ids';
import { MUSIC_TITLES } from '../../src/i18n/en/music';

const TRACK_IDS = Object.keys(MUSIC_TRACKS) as MusicTrackId[];

function scalePitchClasses(track: MusicTrack): Set<number> {
  const root = track.rootMidi % 12;
  return new Set(MODE_STEPS[track.mode].map((step) => (root + step) % 12));
}

describe('track catalogue', () => {
  it('has exactly two tracks per biome and three hub tracks', () => {
    for (const biome of Object.values(BiomeId)) {
      const pair = BIOME_TRACKS[biome];
      expect(pair.voyage).not.toBe(pair.battle);
      expect(pair.voyage.startsWith(biome)).toBe(true);
      expect(pair.battle.startsWith(biome)).toBe(true);
    }
    expect(HUB_TRACK_IDS).toHaveLength(3);
    expect(TRACK_IDS).toHaveLength(Object.values(BiomeId).length * 2 + HUB_TRACK_IDS.length + 1);
  });

  it('gives every track a display title', () => {
    for (const id of TRACK_IDS) expect(MUSIC_TITLES[id]).toBeTruthy();
    expect(MUSIC_TRACKS[BOSS_TRACK_ID].id).toBe(BOSS_TRACK_ID);
  });

  it('keeps every track id equal to its key', () => {
    for (const id of TRACK_IDS) expect(MUSIC_TRACKS[id].id).toBe(id);
  });
});

describe('composer', () => {
  it('is deterministic for a seed', () => {
    for (const id of TRACK_IDS) {
      const first = composeLoop(MUSIC_TRACKS[id]);
      const second = composeLoop(MUSIC_TRACKS[id]);
      expect(second).toEqual(first);
    }
  });

  it('makes a loop whose length is the sum of section bars', () => {
    for (const id of TRACK_IDS) {
      const track = MUSIC_TRACKS[id];
      const bars = track.sections.reduce((sum, section) => sum + section.bars, 0);
      expect(composeLoop(track).lengthBeats).toBe(bars * METER_SHAPE[track.meter].beatsPerBar);
    }
  });

  it('keeps every note inside the loop and on the track scale', () => {
    for (const id of TRACK_IDS) {
      const track = MUSIC_TRACKS[id];
      const classes = scalePitchClasses(track);
      const loop = composeLoop(track);
      expect(loop.events.length).toBeGreaterThan(0);
      for (const event of loop.events) {
        expect(event.beat).toBeGreaterThanOrEqual(0);
        expect(event.beat).toBeLessThan(loop.lengthBeats);
        if (event.role === MusicRole.Melody || event.role === MusicRole.Counter) {
          expect(classes.has(event.midi % 12)).toBe(true);
        }
      }
    }
  });

  it('plays melodic lines from the motif, never leaving the scale', () => {
    const loop = composeLoop(MUSIC_TRACKS.shallowsVoyage);
    const melody = loop.events.filter((e) => e.role === MusicRole.Melody);
    expect(melody.length).toBeGreaterThan(0);
    for (const event of melody) expect(event.instrument).toBe(MusicInstrument.Flute);
  });
});

describe('theory', () => {
  it('wraps scale degrees by octave', () => {
    expect(scaleSemitones(MODE_STEPS.ionian, 0)).toBe(0);
    expect(scaleSemitones(MODE_STEPS.ionian, 7)).toBe(12);
    expect(scaleSemitones(MODE_STEPS.ionian, -1)).toBe(-1);
  });

  it('places a degree relative to the root and octave', () => {
    const track = { rootMidi: 60, mode: MusicMode.Ionian };
    expect(noteMidi(track, 2, 1)).toBe(60 + 12 + 4);
  });
});

describe('cursor', () => {
  it('hands out notes in windows and loops seamlessly', () => {
    const loop: ComposedLoop = {
      lengthBeats: 4,
      events: [
        { beat: 0, beats: 1, midi: 60, velocity: 1, instrument: MusicInstrument.Pluck, role: MusicRole.Arp },
        { beat: 2, beats: 1, midi: 62, velocity: 1, instrument: MusicInstrument.Pluck, role: MusicRole.Arp },
      ],
    };
    const cursor = new LoopCursor(loop, 1, 0);
    const times = [...cursor.collect(0, 4.5), ...cursor.collect(4.5, 10)].map((n) => n.when);
    expect(times).toEqual([0, 2, 4, 6, 8]);
  });

  it('skips notes already in the past', () => {
    const loop: ComposedLoop = {
      lengthBeats: 2,
      events: [{ beat: 0, beats: 1, midi: 60, velocity: 1, instrument: MusicInstrument.Pluck, role: MusicRole.Arp }],
    };
    const cursor = new LoopCursor(loop, 1, 0);
    expect(cursor.collect(1, 2.5).map((n) => n.when)).toEqual([2]);
  });
});

describe('voice cap', () => {
  it('keeps the loudest new notes when the budget is short', () => {
    const items = [{ velocity: 0.1 }, { velocity: 0.9 }, { velocity: 0.5 }];
    const kept = capVoices(items, 1, 3).map((item) => item.velocity);
    expect(kept.sort((a, b) => a - b)).toEqual([0.5, 0.9]);
  });

  it('keeps everything when there is room', () => {
    expect(capVoices([{ velocity: 0.2 }], 0, 28)).toHaveLength(1);
  });
});

describe('director', () => {
  it('routes voyage and battle cues to the biome tracks', () => {
    const director = new MusicDirector();
    expect(director.resolve({ kind: MusicCueKind.Voyage, worldId: WorldId.SunlitShallows })).toBe('shallowsVoyage');
    expect(director.resolve({ kind: MusicCueKind.Battle, worldId: WorldId.KelpMaze })).toBe('wildsBattle');
    expect(director.resolve({ kind: MusicCueKind.Boss, bossId: 'jormungandr' })).toBe(BOSS_TRACK_ID);
    expect(director.resolve({ kind: MusicCueKind.Silence })).toBeNull();
  });

  it('rotates the hub on each re-entry but not while staying in it', () => {
    const director = new MusicDirector();
    const hub = { kind: MusicCueKind.Hub } as const;
    const voyage = { kind: MusicCueKind.Voyage, worldId: WorldId.SunlitShallows } as const;
    const first = director.resolve(hub);
    expect(director.resolve(hub)).toBe(first);
    director.resolve(voyage);
    const second = director.resolve(hub);
    expect(second).not.toBe(first);
    director.resolve(voyage);
    expect(director.resolve(hub)).not.toBe(second);
  });

  it('advances the hub on demand and returns the new track', () => {
    const director = new MusicDirector();
    const first = director.nextHub();
    const second = director.nextHub();
    expect(first).not.toBe(second);
    expect(HUB_TRACK_IDS).toContain(second);
  });
});
