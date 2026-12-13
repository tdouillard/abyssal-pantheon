// Orders the deep life under the water: plankton, jellyfish, the anglerfish, the fish school and bubbles.
import type { WaterFrame } from './frame';
import { drawAnglerfish, drawJellies } from './creatures';
import { drawBubbles, drawPlankton, drawSchool } from './schools';

/** Draws the living layer over the titan. */
export function drawDeepLife(frame: WaterFrame): void {
  drawPlankton(frame);
  drawJellies(frame);
  drawAnglerfish(frame);
  drawSchool(frame);
  drawBubbles(frame);
}
