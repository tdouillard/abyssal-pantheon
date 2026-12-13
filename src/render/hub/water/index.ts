// The water under the quay: a rippled reflection of the town that fades into the deep, with the titan, sea life and bottle.
import { HubMoodId, type HubMood, type HubPalette, type ReactionView } from '../types';
import { bakeTitan } from './bake';
import { drawBottle } from './bottle';
import type { WaterFrame } from './frame';
import { drawDeepLife } from './life';
import { scanLamps, type LampSpot } from './lamps';
import { mirrorRows, tintDepth } from './reflection';
import { bakeFlipper, drawFlipper } from './flipper';
import { paintSurface } from './surface';
import { drawTitanEye } from './titan';
import { WATER_ROWS, WATER_TOP, WATER_WIDTH } from './tuning';

/** Per-mood data built once: the titan and flipper layers and the lamp positions on the quay. */
interface WaterCache {
  readonly palette: HubPalette;
  readonly titan: HTMLCanvasElement;
  readonly flipper: HTMLCanvasElement;
  readonly lamps: readonly LampSpot[];
}

let cache: WaterCache | null = null;

/** Paints rows HUB_LINES.waterline to the bottom. `upper` is the finished picture above the waterline (same size as the hub). */
export function drawWater(ctx: CanvasRenderingContext2D, upper: HTMLCanvasElement, mood: HubMood, time: number, react: ReactionView): void {
  const cached = cacheFor(mood, upper);
  const frame: WaterFrame = { ctx, palette: mood.palette, moodId: mood.id, storm: mood.id === HubMoodId.Storm, time, react };
  mirrorRows(frame, upper);
  tintDepth(frame);
  paintSurface(frame, cached.lamps);
  ctx.drawImage(cached.titan, 0, WATER_TOP, WATER_WIDTH, WATER_ROWS, 0, WATER_TOP, WATER_WIDTH, WATER_ROWS);
  drawFlipper(ctx, cached.flipper, time);
  drawTitanEye(frame);
  drawDeepLife(frame);
  drawBottle(frame);
}

/** Rebuilds the static titan and lamp data only when the palette changes. */
function cacheFor(mood: HubMood, upper: HTMLCanvasElement): WaterCache {
  if (cache?.palette !== mood.palette) {
    cache = { palette: mood.palette, titan: bakeTitan(mood.palette), flipper: bakeFlipper(mood.palette), lamps: scanLamps(upper) };
  }
  return cache;
}
