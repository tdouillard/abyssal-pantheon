// Biomes group the twenty worlds by mood; music and life-sound recipes are authored per biome, not per world.
import { WorldId as W } from './ids';

export const BiomeId = {
  /** Sunlit, warm, open water near the surface. */
  Shallows: 'shallows',
  /** Kelp forests, wrecks and murky green or ink water. */
  Wilds: 'wilds',
  /** Drowned cities, temples and brass machines. */
  Ruins: 'ruins',
  /** Near-black depths with bioluminescence and dread. */
  Abyss: 'abyss',
  /** Fire, ice and blood: the elemental extremes. */
  Elemental: 'elemental',
  /** Storm sky and primordial gods. */
  Mythic: 'mythic',
} as const;
export type BiomeId = (typeof BiomeId)[keyof typeof BiomeId];

export const BIOME_OF_WORLD: Readonly<Record<string, BiomeId>> = {
  [W.SunlitShallows]: BiomeId.Shallows,
  [W.MirrorLagoon]: BiomeId.Shallows,
  [W.CoralNecropolis]: BiomeId.Shallows,
  [W.KelpMaze]: BiomeId.Wilds,
  [W.SargassoGraveyard]: BiomeId.Wilds,
  [W.InkSea]: BiomeId.Wilds,
  [W.SunkenRuins]: BiomeId.Ruins,
  [W.DrownedCity]: BiomeId.Ruins,
  [W.ClockworkAtlantis]: BiomeId.Ruins,
  [W.PoseidonsVault]: BiomeId.Ruins,
  [W.TwilightZone]: BiomeId.Abyss,
  [W.HadalTrench]: BiomeId.Abyss,
  [W.BioluminescentCaverns]: BiomeId.Abyss,
  [W.SleepersThreshold]: BiomeId.Abyss,
  [W.HydrothermalForge]: BiomeId.Elemental,
  [W.FrozenAbyss]: BiomeId.Elemental,
  [W.BloodTide]: BiomeId.Elemental,
  [W.WhalefallMeadow]: BiomeId.Elemental,
  [W.StormDomain]: BiomeId.Mythic,
  [W.TiamatsBrine]: BiomeId.Mythic,
};

/** A world's biome; unknown worlds fall back to the Shallows. */
export const biomeOf = (worldId: string): BiomeId => BIOME_OF_WORLD[worldId] ?? BiomeId.Shallows;
