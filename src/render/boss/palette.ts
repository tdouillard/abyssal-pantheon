// Derives a boss's tones from its colours: six hide tones mixed toward near-black and toward the accent, plus emissive and fog ramps.
import type { BossDef } from '../../core/content/wave';
import { mixHex } from '../../utils/color';
import type { BossPalette } from './types';

const DEEP = '#020309';
const HIGHLIGHT = '#ffffff';
/** Shadows shift toward cool indigo and highlights toward warm cream, so ramps are hue-shifted rather than greyed. */
const COOL_SHADOW = '#0c0a26';
const WARM_LIGHT = '#ffe2b8';
const HALO_EDGE = 0.7;
const HALO_MID = 0.35;
const HOT_LIFT = 0.6;
const RIM_LIFT = 0.3;

/** Six shading tones for one material: near-black shadow, the base colour, then a lift toward the accent. */
export function rampOf(base: string, accent: string): readonly string[] {
  return [
    mixHex(base, COOL_SHADOW, 0.85),
    mixHex(base, COOL_SHADOW, 0.6),
    mixHex(base, COOL_SHADOW, 0.3),
    base,
    mixHex(mixHex(base, accent, 0.45), WARM_LIGHT, 0.15),
    mixHex(accent, WARM_LIGHT, 0.45),
  ];
}

/** The palette every boss painter shares, built from the boss's colour and accent. */
export function bossPalette(boss: BossDef): BossPalette {
  const { color, accent } = boss;
  const body = rampOf(color, accent);
  return {
    body,
    rim: mixHex(accent, HIGHLIGHT, RIM_LIFT),
    outline: body[0] ?? DEEP,
    glow: [mixHex(accent, DEEP, HALO_EDGE), accent, mixHex(accent, HIGHLIGHT, HOT_LIFT)],
    halo: [mixHex(accent, DEEP, HALO_EDGE), mixHex(accent, DEEP, HALO_MID), accent],
    lair: [mixHex(color, DEEP, 0.7), mixHex(color, DEEP, 0.85), DEEP],
    haze: mixHex(accent, DEEP, 0.7),
  };
}
