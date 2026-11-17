// The three stages (depth zones) of a run: 25 rounds, world segments and per-round enemy scaling.
import { InterludeKind, type RoundDef, type StageDef } from '../core/content/wave';
import { SpecialWaveId as SW, WorldId as W } from './ids';
import { WaveId as V } from './waves';

/** Enemy HP and damage multipliers. Tuned with `npm run balance`. */
const round = (waveIds: string[], hpScale: number, damageScale: number, interlude?: InterludeKind): RoundDef => ({
  waveIds,
  hpScale,
  damageScale,
  interlude,
});

const AUG = InterludeKind.Augment;
const DRIFT = InterludeKind.Drift;

export const STAGES: readonly StageDef[] = [
  {
    id: 'shallows',
    segments: [
      { fromRound: 0, worldPool: [W.SunlitShallows] },
      { fromRound: 3, worldPool: [W.KelpMaze, W.SargassoGraveyard, W.CoralNecropolis, W.MirrorLagoon] },
      { fromRound: 7, worldPool: [W.InkSea] },
    ],
    rounds: [
      round([V.S1Pair], 0.45, 0.4),
      round([V.S1Crabs, V.S1Shoal], 0.6, 0.55),
      round([V.S1Shoal, V.S1Jellies], 0.75, 0.7),
      round([V.S1Jellies, V.S1Creepers], 0.85, 0.8, AUG),
      round([V.E1Raiders, V.E1Morays], 0.9, 0.85),
      round([V.S1Creepers, V.S1Mixed], 1, 0.9, DRIFT),
      round([V.E1Morays, V.E1Raiders], 1.05, 0.95),
      round([SW.BossKraken], 2, 1.5),
    ],
  },
  {
    id: 'deep',
    segments: [
      { fromRound: 0, worldPool: [W.SunkenRuins, W.TwilightZone, W.DrownedCity] },
      { fromRound: 3, worldPool: [W.HadalTrench] },
    ],
    rounds: [
      round([V.S2Raiders, V.S2Anglers], 1.3, 1.15),
      round([V.E2Choir, V.E2Deep], 1.3, 1.15, AUG),
      round([V.E2Cult, V.E2Choir], 1.4, 1.2),
      round([V.S2Golems, V.S2Wraiths], 1.55, 1.3),
      round([V.E2Deep, V.E2Cult], 1.6, 1.35, DRIFT),
      round([V.S2Wraiths, V.S2Golems], 1.7, 1.4),
      round([V.E2Choir, V.E2Deep, V.E2Cult], 1.75, 1.45),
      round([SW.BossJormungandr], 2.6, 1.9),
    ],
  },
  {
    id: 'mythic',
    segments: [
      { fromRound: 0, worldPool: [W.BioluminescentCaverns, W.TiamatsBrine, W.SleepersThreshold, W.FrozenAbyss, W.HydrothermalForge, W.WhalefallMeadow, W.BloodTide] },
      { fromRound: 4, worldPool: [W.StormDomain] },
    ],
    rounds: [
      round([V.S3Hawks, V.S3Jade], 1.85, 1.5),
      round([V.S3Jade, V.S3Wraiths], 1.95, 1.55, AUG),
      round([V.E3Temple, V.E3Abyss], 2.05, 1.6),
      round([V.S3Wraiths, V.S3Cult], 2.15, 1.65),
      round([V.E3Storm, V.E3Temple], 2.25, 1.7),
      round([V.S3Cult, V.S3Hawks], 2.35, 1.75),
      round([V.E3Abyss, V.E3Storm], 2.45, 1.8),
      round([V.E3Temple, V.E3Abyss, V.E3Storm], 2.55, 1.85),
      round([SW.BossQuetzalcoatl], 3.6, 2.5),
    ],
  },
];
