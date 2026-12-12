// Soft dithered light: additive warm pools cast by the lantern and candle onto the opaque walls, desk and crew.
import type { Rgb } from '../../utils/color';
import type { Pixels } from './pixels';

export const LAMP_LIGHT: Rgb = [40, 26, 8];
export const CANDLE_LIGHT: Rgb = [46, 28, 6];

/** Adds a light pool of the given radius; `strength` is the lit share of pixels at the centre (0..1). */
export function lightPool(px: Pixels, cx: number, cy: number, radius: number, strength: number, rgb: Rgb): void {
  for (let y = Math.floor(cy - radius); y <= Math.ceil(cy + radius); y++) {
    for (let x = Math.floor(cx - radius); x <= Math.ceil(cx + radius); x++) {
      const d = Math.hypot(x - cx, y - cy) / radius;
      if (d >= 1) continue;
      const falloff = (1 - d) * (1 - d);
      px.addLight(x, y, rgb, strength * falloff);
    }
  }
}
