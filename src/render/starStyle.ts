// Looks up a unit's star presentation (sprite scale and aura) by its star level.
import { STAR_STYLE, type StarStyle } from '../config/art';

/** Presentation for a star level; unknown levels fall back to one star. */
export function starStyleOf(star: number): StarStyle {
  return STAR_STYLE[star] ?? STAR_STYLE[1] ?? { scale: 1, aura: 'none' };
}
