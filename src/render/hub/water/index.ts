// The water under the quay: a rippled reflection of the town that fades into the deep, with the titan, sea life, click splashes and the bottle.
import { LAMP_POSTS } from '../near/layout';
import { HubMoodId, type HubLive, type HubMood, type HubPalette } from '../types';
import { bakeTitan } from './bake';
import { drawBottle } from './bottle';
import { drawWaterEvents } from './ambient';
import type { WaterFrame } from './frame';
import { drawDeepLife } from './life';
import { scanLamps, type LampSpot } from './lamps';
import { mirrorRows, tintDepth } from './reflection';
import { bakeFlipper, drawFlipper } from './flipper';
import { paintSurface } from './surface';
import { drawTitanEye } from './titan';
import { WATER_ROWS, WATER_TOP, WATER_WIDTH } from './tuning';
import { drawSplashes } from './ripples';

/** Per-mood data built once: the titan and flipper layers and the lamp positions on the quay. */
interface WaterCache {
  readonly palette: HubPalette;
  readonly titan: HTMLCanvasElement;
  readonly flipper: HTMLCanvasElement;
  readonly lamps: readonly LampSpot[];
}

let cache: WaterCache | null = null;

/** Paints rows HUB_LINES.waterline to the bottom. `upper` is the finished picture above the waterline (same size as the hub). */
export function drawWater(ctx: CanvasRenderingContext2D, upper: HTMLCanvasElement, mood: HubMood, live: HubLive): void {
  const cached = cacheFor(mood, upper);
  const frame: WaterFrame = {
    ctx,
    palette: mood.palette,
    moodId: mood.id,
    storm: mood.id === HubMoodId.Storm,
    time: live.time,
    react: live.react,
    events: live.events,
    darkLamps: LAMP_POSTS.filter((_, i) => !live.lampLit(i)).map((spot) => spot.x),
  };
  mirrorRows(frame, upper);
  tintDepth(frame);
  paintSurface(frame, cached.lamps);
  ctx.drawImage(cached.titan, 0, WATER_TOP, WATER_WIDTH, WATER_ROWS, 0, WATER_TOP, WATER_WIDTH, WATER_ROWS);
  drawFlipper(ctx, cached.flipper, live.time);
  drawTitanEye(frame);
  drawDeepLife(frame);
  drawWaterEvents(frame, live.events);
  drawSplashes(frame, live.splashes);
  drawBottle(frame);
}

/** Rebuilds the static titan and lamp data only when the palette changes. */
function cacheFor(mood: HubMood, upper: HTMLCanvasElement): WaterCache {
  if (cache?.palette !== mood.palette) {
    cache = { palette: mood.palette, titan: bakeTitan(mood.palette), flipper: bakeFlipper(mood.palette), lamps: scanLamps(upper) };
  }
  return cache;
}
