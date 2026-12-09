# T7 GATE: audio buses, zone ambience, boss swell (proposal only, no code changed)

## 1. Bus layout

Today `audio.ts` has `master` (compressor) with `sfxBus` and `ambientBus` (low-pass) under it. `musicVolume` drives the ambient bus. There is no music or ui bus and no ducking.

```
sources -> sfx ---------------------\
        -> ui ----------------------+-> master -> compressor -> destination
        -> ambience -> lowpass(depth) -> duck(ambience) ->/
        -> music -> duck(music) -------------------------/
```

| Bus | Default (dB) | Notes |
| --- | --- | --- |
| master | -3 | The compressor stays on it as the limiter. Peak target is -1 dBFS. |
| music | -14 | Generated drones and swells. There is no tune yet, so this bus mostly carries boss and story stingers. |
| ambience | -18 | Pad, rumble and whales. Passes through the depth low-pass. |
| sfx | -8 | Combat. Hit, crit and cast keep their per-sound gap limits. |
| ui | -10 | Click, buy, sell, reroll, error, level-up, story chime. |

- **Sliders:** four sliders (master, music, sfx, plus ambience and ui under "Effects") store 0..1, which is the existing `Settings` shape. The audio layer maps `db = 20*log10(v*v)`, with `v == 0` meaning mute. The value added on top of the default is `0 dB` at `v == 1`. No save migration is needed.
- **Ducking:** two `GainNode`s, `musicDuck` and `ambienceDuck`, sit before master and are tweened with `setTargetAtTime`. Duck depth is -9 dB for story text and -6 dB for a boss swell. Attack is 0.15 s and release is 0.8 s.
- **Depth:** the low-pass stays on the ambience bus. Cutoff runs 900 Hz to 260 Hz, as today. A zone's `depth` (0..1) already comes from `WorldDef`.

## 2. Data entry shape (new `src/data/audio.ts`, ids in `src/data/ids.ts`)

```ts
// Typed audio content: per-zone ambient layers and per-boss swells. All values are synth recipes, no files.
import { Voice } from '../audio/sounds';

export interface AmbientLayer {
  readonly voice: Voice;            // oscillator type, or Noise for water beds
  readonly hz: readonly number[];   // chord or drone pitches; one oscillator per entry
  readonly gainDb: number;          // level inside the ambience bus
  readonly cutoffHz?: number;       // per-layer low-pass, applied before the depth low-pass
  readonly lfoHz?: number;          // slow breathing of the gain
}

export interface ZoneAmbience {
  readonly worldId: string;
  readonly layers: readonly AmbientLayer[];
  readonly whale: { readonly everySeconds: number; readonly hz: number } | null;
  readonly crossfadeSeconds: number;
}

export interface SwellStep {
  readonly voice: Voice; readonly fromHz: number; readonly toHz: number;
  readonly seconds: number; readonly gainDb: number; readonly cutoffHz: number; readonly delay?: number;
}

export interface BossAudio {
  readonly bossId: string;
  readonly entrance: readonly SwellStep[];
  readonly phase: readonly SwellStep[];                // played on each phase change
  readonly duck: { readonly musicDb: number; readonly ambienceDb: number; readonly holdSeconds: number };
}
```

One entry for each:

```ts
export const ZONE_AMBIENCE: ZoneAmbience = {
  worldId: WorldId.HadalTrench,
  crossfadeSeconds: 4,
  whale: { everySeconds: 14, hz: 150 },
  layers: [
    { voice: Voice.Sine, hz: [41.2, 61.7, 82.4], gainDb: -30, lfoHz: 0.04 },   // low pad
    { voice: Voice.Noise, hz: [], gainDb: -26, cutoffHz: 180 },                  // pressure rumble
  ],
};

export const BOSS_AUDIO: BossAudio = {
  bossId: BossId.Jormungandr,
  entrance: [
    { voice: Voice.Triangle, fromHz: 41, toHz: 55, seconds: 3, gainDb: -14, cutoffHz: 400 },
    { voice: Voice.Noise, fromHz: 300, toHz: 90, seconds: 3, gainDb: -22, cutoffHz: 500, delay: 0.4 },
  ],
  phase: [{ voice: Voice.Sine, fromHz: 55, toHz: 110, seconds: 1.4, gainDb: -16, cutoffHz: 800 }],
  duck: { musicDb: -6, ambienceDb: -6, holdSeconds: 2.5 },
};
```

Usage in `AudioManager`:

```ts
audio.setZone(world.id, world.depth);        // crossfades ambience layers
audio.bossEntrance(BossId.Jormungandr);      // swell + duck
audio.bossPhase(BossId.Jormungandr);         // phase swell
audio.duckForStory(true);                    // story overlay open; false on close
```

## 3. Fit with `src/audio`

- `sounds.ts` keeps `SOUND_BANK`, `Layer`, `Voice` and `AMBIENT` (global tuning). `Layer` and `SwellStep` are the same shape (gain in dB instead of linear), so a small `swellToLayers()` converts and `playLayer` is reused.
- `audio.ts` is already 212 lines. Add `src/audio/buses.ts` (bus graph, dB mapping, duck helpers) and `src/audio/ambience.ts` (zone layers and crossfade). `AudioManager` then delegates to them.
- Existing hooks to replace: `gameScreen.ts:113` `setDepth` becomes `setZone`. `gameScreen.ts:145` `Sfx.BossSwell` becomes `bossEntrance`. Boss phase events already play `Sfx.Phase`, which becomes `bossPhase`. The story overlay open and close calls `duckForStory`. `Sfx.BossSwell` and `Sfx.Phase` stay as the fallback for bosses with no `BOSS_AUDIO` entry.
- dB constants go in `src/config/audio.ts`. Ids come from `data/ids.ts`. Nothing in `core` changes.

## Open questions

1. Is a separate "ambience" slider wanted, or do music and ambience share the existing `musicVolume` slider? (Recommendation: share, to avoid a settings change.)
2. Should the UI sound stay unduckable (recommended) and always sit above the duck?
3. Should I add any real looping music, or keep generated drones only for now? (Recommendation: drones only.)
