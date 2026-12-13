// Colour tokens of the hub's three moods: violet dusk (shallows), bioluminescent night (deep), gold-lit storm (mythic).
import { HubMoodId, type HubPalette } from './types';

const DUSK: HubPalette = {
  skyTop: '#2a2442',
  skyMid: '#5f5288',
  skyHorizon: '#b49fc6',
  stars: '#e8defa',
  moon: '#f4eefc',
  moonHalo: '#cbb9e6',
  cloud: ['#3a2f55', '#54467a', '#76669e', '#9d8cc0', '#d6c8ee'],
  colossus: ['#575074', '#776f97', '#9a91b8', '#c9bfe2'],
  colossusEye: '#9ff6e6',
  farSea: '#5a5080',
  farIsle: '#463d66',
  stone: ['#1d2124', '#30373a', '#4a5452', '#6a776c', '#8e9d88'],
  wood: ['#24160f', '#43291c', '#6a432d', '#91603c', '#b98a58'],
  roof: ['#1a272b', '#2c4143', '#43605b', '#67877a'],
  moss: ['#2b3a22', '#4a5d2d', '#71873f'],
  coral: ['#7c2f3a', '#c4574a', '#ef9070'],
  brass: ['#6b4a1f', '#b7843a', '#f0cf7a'],
  cloth: ['#5a1f2a', '#94343a', '#c9644e'],
  lamp: ['#c9612a', '#ffb347', '#fff0b8'],
  glow: ['#1d6b66', '#3fd6c0', '#bafff0'],
  water: ['#3d3763', '#1f1f3a', '#0a0c1a'],
  reflectionTint: '#2c2850',
  reflectionMix: 0.38,
  haze: '#a796c4',
};

const ABYSS: HubPalette = {
  skyTop: '#03080f',
  skyMid: '#0a2232',
  skyHorizon: '#1d5260',
  stars: '#bff7ee',
  moon: '#d8fff6',
  moonHalo: '#4fb9a8',
  cloud: ['#06131c', '#0c2330', '#163a49', '#255c69', '#5fd0c0'],
  colossus: ['#12313a', '#1d4a52', '#2d6a6c', '#5fc8b8'],
  colossusEye: '#7dffcf',
  farSea: '#0f3640',
  farIsle: '#0a2630',
  stone: ['#0b1418', '#15252a', '#22393c', '#35554f', '#527a6a'],
  wood: ['#120c0b', '#241a16', '#3a2a22', '#573f30', '#7a5a42'],
  roof: ['#0b171a', '#16292c', '#22403e', '#365f57'],
  moss: ['#10261e', '#1d4232', '#2f6b4c'],
  coral: ['#5a2147', '#a03f86', '#e67fd0'],
  brass: ['#4f3a1c', '#8f6c35', '#d8b56a'],
  cloth: ['#1b2c4a', '#2c4c78', '#4f7cb0'],
  lamp: ['#9c4f22', '#ffa346', '#ffe8b0'],
  glow: ['#0f5f55', '#2affc6', '#c8fff0'],
  water: ['#0e3a44', '#07202a', '#02070c'],
  reflectionTint: '#04222c',
  reflectionMix: 0.45,
  haze: '#1e5a62',
};

const STORM: HubPalette = {
  skyTop: '#0f0818',
  skyMid: '#311a45',
  skyHorizon: '#7d4566',
  stars: '#f6e2ff',
  moon: '#fff1c8',
  moonHalo: '#d68f6a',
  cloud: ['#1d1026', '#2f1c3d', '#4a2d5a', '#6f4a7e', '#ffcf6a'],
  colossus: ['#3a2a46', '#544063', '#735a84', '#ffcf86'],
  colossusEye: '#ffe47a',
  farSea: '#3d2446',
  farIsle: '#2a1834',
  stone: ['#18131c', '#2a222e', '#40353f', '#5c4f55', '#80716e'],
  wood: ['#1c110d', '#36221a', '#553628', '#7a5038', '#a2744f'],
  roof: ['#1a1420', '#2d2333', '#463848', '#6a5566'],
  moss: ['#25301f', '#3f4e2b', '#62723b'],
  coral: ['#6e2534', '#b4433f', '#f0835c'],
  brass: ['#6a4618', '#c48c30', '#ffd86a'],
  cloth: ['#4a1a2c', '#7e2a3a', '#c24f4a'],
  lamp: ['#c9612a', '#ffb347', '#fff0b8'],
  glow: ['#6b4f1d', '#ffc94a', '#fff6c8'],
  water: ['#3a2440', '#1c1124', '#080510'],
  reflectionTint: '#1e1028',
  reflectionMix: 0.42,
  haze: '#8a5a7c',
};

/** Palette per mood. */
export const HUB_PALETTES: Readonly<Record<HubMoodId, HubPalette>> = {
  [HubMoodId.Dusk]: DUSK,
  [HubMoodId.Abyss]: ABYSS,
  [HubMoodId.Storm]: STORM,
};

/** Mood for a run stage (0 shallows, 1 deep, 2 mythic); later stages reuse the last mood. */
export function moodForStage(stage: number): HubMoodId {
  if (stage <= 0) return HubMoodId.Dusk;
  return stage === 1 ? HubMoodId.Abyss : HubMoodId.Storm;
}
