// The water under the quay: a rippled reflection of the town that fades into the deep, with the titan and sea life below.
import { HUB_LINES, HUB_NATIVE, type HubMood, type ReactionView } from '../types';

/** Paints rows HUB_LINES.waterline to the bottom. `upper` is the finished picture above the waterline (same size as the hub). */
export function drawWater(ctx: CanvasRenderingContext2D, upper: HTMLCanvasElement, mood: HubMood, time: number, react: ReactionView): void {
  void upper;
  void time;
  void react;
  ctx.fillStyle = mood.palette.water[1];
  ctx.fillRect(0, HUB_LINES.waterline, HUB_NATIVE.width, HUB_NATIVE.height - HUB_LINES.waterline);
}
