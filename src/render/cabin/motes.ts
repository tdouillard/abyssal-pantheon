// Dust motes drifting through the lantern light: short two-pixel glints that wander slowly and fade in and out.
import type { Rgb } from '../../utils/color';
import type { Rng } from '../../utils/rng';
import { LANTERN_PIVOT } from './cabinLayout';
import type { Pixels } from './pixels';

const MOTE_COUNT = 14;
const MOTE_GLOW_BRIGHT: Rgb = [90, 60, 20];
const MOTE_GLOW_DIM: Rgb = [40, 26, 8];
const SPAN_X = 84;
const SPAN_Y = 70;
const TOP_Y = 26;
const SINK_SPEED = 1.6;
const DRIFT_SPEED = 3;
const FLICKER_RATE = 2.2;

interface Mote {
  x: number;
  y: number;
  phase: number;
}

/** Fixed set of motes that live inside the lantern's light, sinking and drifting. */
export class DustMotes {
  private readonly motes: Mote[] = [];

  constructor(rng: Rng) {
    for (let i = 0; i < MOTE_COUNT; i++) {
      this.motes.push({
        x: LANTERN_PIVOT.x - SPAN_X / 2 + rng.next() * SPAN_X,
        y: TOP_Y + rng.next() * SPAN_Y,
        phase: rng.next() * Math.PI * 2,
      });
    }
  }

  /** Moves every mote: a slow sideways sway and a gentle sink, wrapping back to the top. */
  advance(dt: number, t: number): void {
    for (const mote of this.motes) {
      mote.x += Math.sin(t * 0.7 + mote.phase) * DRIFT_SPEED * dt;
      mote.y += SINK_SPEED * dt;
      if (mote.y > TOP_Y + SPAN_Y) mote.y = TOP_Y;
    }
  }

  /** Draws each mote as a two-pixel glint, brighter when its phase peaks. */
  draw(px: Pixels, t: number): void {
    for (const mote of this.motes) {
      const lit = Math.sin(t * FLICKER_RATE + mote.phase) > 0;
      const x = Math.round(mote.x);
      const y = Math.round(mote.y);
      const glow: Rgb = lit ? MOTE_GLOW_BRIGHT : MOTE_GLOW_DIM;
      px.addLight(x, y, glow, 1);
      px.addLight(x + 1, y, glow, 1);
    }
  }
}
