// Near layers of the hub: the harbour town on the quay, the captain's hall, the shrine, the crane and the moored ship.
import { HUB_NATIVE, hubCanvas, type HubMood, type ReactionView } from '../types';

/** Transparent 640x360: every building, the quay with its stone face down to the waterline, props and the ship. Static. */
export function paintHarbour(mood: HubMood): HTMLCanvasElement {
  void mood;
  return hubCanvas(HUB_NATIVE.width, HUB_NATIVE.height).canvas;
}

/** Per-frame harbour life: window flicker, chimney smoke, banners, campfire, ship lanterns, shrine relic glow, weathervane. */
export function drawHarbourLife(ctx: CanvasRenderingContext2D, mood: HubMood, time: number, react: ReactionView): void {
  void ctx;
  void mood;
  void time;
  void react;
}
