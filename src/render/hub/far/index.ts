// Far layers of the hub: sky with moon and stars, the scalloped cloud strip, the drowned colossi and far isles.
import { CLOUD_STRIP, HUB_NATIVE, hubCanvas, type HubMood, type ReactionView } from '../types';

/** Opaque 640x360 sky: vertical gradient, stars, moon and halo. Static. */
export function paintSky(mood: HubMood): HTMLCanvasElement {
  const { canvas, ctx } = hubCanvas(HUB_NATIVE.width, HUB_NATIVE.height);
  ctx.fillStyle = mood.palette.skyMid;
  ctx.fillRect(0, 0, HUB_NATIVE.width, HUB_NATIVE.height);
  return canvas;
}

/** Transparent, horizontally tileable cloud strip (CLOUD_STRIP size). The composer scrolls it. */
export function paintClouds(mood: HubMood): HTMLCanvasElement {
  void mood;
  return hubCanvas(CLOUD_STRIP.width, CLOUD_STRIP.height).canvas;
}

/** Transparent 640x360: far isles, far sea strip down to the waterline, the two statues and the serpent coils. */
export function paintColossi(mood: HubMood): HTMLCanvasElement {
  void mood;
  return hubCanvas(HUB_NATIVE.width, HUB_NATIVE.height).canvas;
}

/** Per-frame far life: twinkling stars, beacon lights, statue eye glints, lightning or aurora. */
export function drawFarLife(ctx: CanvasRenderingContext2D, mood: HubMood, time: number, react: ReactionView): void {
  void react;
  void ctx;
  void mood;
  void time;
}
