// Paints the far colossi layer in depth order: sea strip, the three colossi cut at the horizon, then isles and beacons.
import { HUB_NATIVE, hubCanvas, type HubMood } from '../types';
import { paintKing } from './statueKing';
import { paintSiren } from './statueSiren';
import { paintSerpent } from './serpent';
import { paintBeacons, paintIsles, paintSeaStrip } from './sea';

/** Transparent 640x360 layer: sea strip, the colossi, isles and beacon towers. Static per mood. */
export function paintColossi(mood: HubMood): HTMLCanvasElement {
  const { canvas, ctx } = hubCanvas(HUB_NATIVE.width, HUB_NATIVE.height);
  const pal = mood.palette;
  paintSeaStrip(ctx, pal);
  paintKing(ctx, pal);
  paintSiren(ctx, pal);
  paintSerpent(ctx, pal);
  paintIsles(ctx, pal);
  paintBeacons(ctx, pal);
  return canvas;
}
