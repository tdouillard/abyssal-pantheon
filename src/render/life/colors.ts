// Life colours derived from a world's palette, so every creature and particle matches its zone.
import type { WorldDef } from '../../core/content/world';
import { mixHex } from '../../utils/color';

const WHITE = '#ffffff';
const BLACK = '#000000';

export interface LifeColors {
  readonly light: string;
  readonly mid: string;
  readonly deep: string;
  readonly warm: string;
  readonly accent: string;
  readonly fishBody: string;
  readonly fishBelly: string;
  readonly kelp: string;
  readonly kelpShade: string;
  readonly silhouette: string;
}

/** The life palette for a world: light, body and accent tones from its five palette tokens. */
export function lifeColors(world: WorldDef): LifeColors {
  const { top, mid, base, accentA, accentB } = world.palette;
  return {
    light: mixHex(top, WHITE, 0.4),
    mid,
    deep: mixHex(base, BLACK, 0.35),
    warm: accentA,
    accent: accentB,
    fishBody: mixHex(top, mid, 0.3),
    fishBelly: mixHex(top, WHITE, 0.55),
    kelp: mixHex(accentB, mid, 0.5),
    kelpShade: mixHex(mid, base, 0.4),
    silhouette: mixHex(base, world.grade.fog, 0.4),
  };
}
