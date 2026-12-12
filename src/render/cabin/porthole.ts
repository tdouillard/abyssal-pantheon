// The porthole on the left wall: sea-green glass with a glare, rising bubbles and a fish that swims across every few seconds.
import type { Rgb } from '../../utils/color';
import type { Rng } from '../../utils/rng';
import { tone } from './cabinPalette';
import { PORTHOLE } from './cabinLayout';
import { ditherAt, type Pixels } from './pixels';

const FISH_SPEED = 16;
const FISH_MIN_GAP = 3;
const FISH_GAP_SPAN = 3;
const BUBBLE_GAP = 1.4;
const BUBBLE_RISE = 7;
const DEPTH_TOP = 0.4;
const DEPTH_MID = 0.75;
const GLARE_INNER = 2;
const GLARE_OUTER = 3;
const FISH_OUTSET = 4;

interface Fish {
  x: number;
  y: number;
  dir: 1 | -1;
}

interface Bubble {
  x: number;
  y: number;
}

/** Porthole animation state: at most one fish swims at a time, bubbles rise from the bottom. */
export interface PortholeState {
  fish: Fish | null;
  fishTimer: number;
  bubbles: Bubble[];
  bubbleTimer: number;
}

/** A porthole with the first fish due soon. */
export function createPorthole(): PortholeState {
  return { fish: null, fishTimer: 1, bubbles: [], bubbleTimer: BUBBLE_GAP };
}

/** Advances the fish and the bubbles. */
export function stepPorthole(state: PortholeState, dt: number, rng: Rng): void {
  stepFish(state, dt, rng);
  state.bubbleTimer -= dt;
  if (state.bubbleTimer <= 0) {
    state.bubbleTimer = BUBBLE_GAP + rng.next() * BUBBLE_GAP;
    state.bubbles.push({ x: PORTHOLE.x - 4 + Math.round(rng.next() * 8), y: PORTHOLE.y + PORTHOLE.glassR - 1 });
  }
  for (const bubble of state.bubbles) bubble.y -= BUBBLE_RISE * dt;
  state.bubbles = state.bubbles.filter((b) => b.y > PORTHOLE.y - PORTHOLE.glassR);
}

function stepFish(state: PortholeState, dt: number, rng: Rng): void {
  if (state.fish) {
    state.fish.x += state.fish.dir * FISH_SPEED * dt;
    const outside = Math.abs(state.fish.x - PORTHOLE.x) > PORTHOLE.glassR + FISH_OUTSET;
    if (outside) state.fish = null;
    return;
  }
  state.fishTimer -= dt;
  if (state.fishTimer > 0) return;
  state.fishTimer = FISH_MIN_GAP + rng.next() * FISH_GAP_SPAN;
  const dir: 1 | -1 = rng.next() < 0.5 ? 1 : -1;
  const startX = PORTHOLE.x - dir * (PORTHOLE.glassR + FISH_OUTSET);
  state.fish = { x: startX, y: PORTHOLE.y - 3 + Math.round(rng.next() * 6), dir };
}

function inGlass(x: number, y: number): boolean {
  return (x - PORTHOLE.x) ** 2 + (y - PORTHOLE.y) ** 2 <= (PORTHOLE.glassR - 1) ** 2;
}

/** Paints the glass (sea bands with dithered edges), the glare, bubbles and the fish. */
export function drawPorthole(px: Pixels, state: PortholeState): void {
  const { x, y, glassR } = PORTHOLE;
  px.disc(x, y, glassR, (sx, sy) => seaTone(sx, sy));
  px.paint(x - glassR, y - glassR, x + glassR, y + glassR, (sx, sy) => {
    const d = Math.hypot(sx - x, sy - y);
    const glare = d >= glassR - GLARE_OUTER && d < glassR - GLARE_INNER && sx < x && sy < y;
    return glare && inGlass(sx, sy) ? tone('glass', 5) : null;
  });
  for (const bubble of state.bubbles) {
    if (inGlass(Math.round(bubble.x), Math.round(bubble.y))) px.set(Math.round(bubble.x), Math.round(bubble.y), tone('glass', 5));
  }
  if (state.fish) drawFish(px, state.fish);
}

function seaTone(x: number, y: number): Rgb {
  const depth = (y - PORTHOLE.y + PORTHOLE.glassR) / (2 * PORTHOLE.glassR);
  let step = 1;
  if (depth < DEPTH_TOP) step = 3;
  else if (depth < DEPTH_MID) step = 2;
  const edge = Math.abs(depth - DEPTH_TOP) < 0.06 || Math.abs(depth - DEPTH_MID) < 0.06;
  if (edge && ditherAt(x, y) < 0.5) step = Math.max(1, step - 1);
  return tone('sea', step);
}

function drawFish(px: Pixels, fish: Fish): void {
  const body = tone('gold', 3);
  const shade = tone('gold', 1);
  const fx = Math.round(fish.x);
  const fy = Math.round(fish.y);
  for (let dx = -2; dx <= 2; dx++) {
    for (let dy = -1; dy <= 1; dy++) {
      if (inGlass(fx + dx, fy + dy)) px.set(fx + dx, fy + dy, dy > 0 ? shade : body);
    }
  }
  const tailX = fx - 3 * fish.dir;
  if (inGlass(tailX, fy)) px.set(tailX, fy, shade);
  if (inGlass(fx + fish.dir, fy - 1)) px.set(fx + fish.dir, fy - 1, tone('ink', 0));
}
