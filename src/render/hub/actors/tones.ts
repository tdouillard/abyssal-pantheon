// Local colour ramps for the hub's crew (skin, cloth, iron, fur), dark to light, and the mood cast that keeps them in the scene's light.
import { mixHex } from '../../../utils/color';
import type { HubMood } from '../types';

/** How far a crew colour leans toward the mood's haze: cools the abyss, unifies the storm. */
const MOOD_CAST = 0.12;

export const SKIN_FAIR: readonly string[] = ['#6a4236', '#9c6b52', '#c99775', '#f0c4a0'];
export const SKIN_TAN: readonly string[] = ['#5a3626', '#86593f', '#b8875e', '#dfae85'];
export const NAVY: readonly string[] = ['#0b1226', '#16244a', '#24396e', '#3a5a94'];
export const OILSKIN: readonly string[] = ['#0b2626', '#154646', '#246a62', '#3f9686'];
export const IRON: readonly string[] = ['#070a0e', '#1a1f28', '#2f3744', '#4d5868'];
export const FUR: readonly string[] = ['#030406', '#0a0d13', '#161b26', '#262e3f'];
export const LEATHER: readonly string[] = ['#0a0706', '#1d1511', '#3a2a20', '#56402f'];
export const TROUSER: readonly string[] = ['#080b12', '#141a28', '#222b3f', '#334058'];
export const FELT: readonly string[] = ['#20160d', '#4a3420', '#78543a', '#a57c52'];
export const LINEN: readonly string[] = ['#6c717d', '#9aa1ad', '#c9cfd8', '#f0f3f7'];
export const GREY: readonly string[] = ['#33383f', '#5f6670', '#97a0ab', '#d2d9e1'];
export const HAT: readonly string[] = ['#07090f', '#161b2a', '#2a3145', '#3c4560'];
export const RED_HAIR: readonly string[] = ['#2a120b', '#5a2a18', '#8a4a2a', '#b46d3e'];
export const BELLOWS: readonly string[] = ['#24160d', '#4a2f1d', '#7a5030', '#a87a4a'];

/** Eyes, mouths and other dark pixel details. */
export const EYE = '#1a120e';
/** Outline for cool-lit figures: a dark blue-black, never pure black. */
export const OUTLINE_COOL = '#060812';
/** Outline for warm figures (cook, first mate): a dark plum. */
export const OUTLINE_WARM = '#1c0d10';

/** A ramp tinted toward the mood's haze so crew sit in the same light as the scene. */
export function moodRamp(ramp: readonly string[], mood: HubMood): readonly string[] {
  return ramp.map((c) => mixHex(c, mood.palette.haze, MOOD_CAST));
}
