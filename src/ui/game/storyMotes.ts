// Marine snow over the story plate: two layers of pixel motes on a canvas. The loop stops when the scene leaves the page; reduced motion draws one still frame.
import { STORY_MOTES, STORY_PLATE } from '../../config/storyVignette';

const TAU = Math.PI * 2;
const MS_PER_S = 1000;
const ORIGIN = 0;
const WRAP_TOP = -1;

interface Mote {
  x: number;
  y: number;
  phase: number;
}

interface Layer {
  readonly speed: number;
  readonly size: number;
  readonly alpha: number;
  readonly motes: Mote[];
}

function spawn(count: number): Mote[] {
  return Array.from({ length: count }, () => ({ x: Math.random() * STORY_PLATE.width, y: Math.random() * STORY_PLATE.height, phase: Math.random() * TAU }));
}

function drawLayers(ctx: CanvasRenderingContext2D, layers: readonly Layer[], colour: string, time: number): void {
  const { width, height } = STORY_PLATE;
  ctx.clearRect(ORIGIN, ORIGIN, width, height);
  ctx.fillStyle = colour;
  for (const layer of layers) {
    ctx.globalAlpha = layer.alpha;
    for (const mote of layer.motes) {
      const sway = Math.sin(mote.phase + time * STORY_MOTES.swayHz * TAU) * STORY_MOTES.sway;
      ctx.fillRect(Math.round(mote.x + sway), Math.round(mote.y), layer.size, layer.size);
    }
  }
  ctx.globalAlpha = 1;
}

function advance(layers: readonly Layer[], dt: number): void {
  const { width, height } = STORY_PLATE;
  for (const layer of layers) {
    for (const mote of layer.motes) {
      mote.y += layer.speed * dt;
      mote.x += layer.speed * STORY_MOTES.drift * dt;
      if (mote.y > height) mote.y = WRAP_TOP;
      if (mote.x > width) mote.x -= width;
    }
  }
}

/** Starts the snow on a plate-sized canvas. `animate` false draws one still frame instead. */
export function startMotes(canvas: HTMLCanvasElement, colour: string, animate: boolean): void {
  canvas.width = STORY_PLATE.width;
  canvas.height = STORY_PLATE.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const layers: Layer[] = STORY_MOTES.layers.map((layer) => ({ ...layer, motes: spawn(layer.count) }));
  if (!animate) return drawLayers(ctx, layers, colour, ORIGIN);
  let last: number | null = null;
  const frame = (now: number): void => {
    if (!canvas.isConnected) return;
    const dt = last === null ? ORIGIN : (now - last) / MS_PER_S;
    last = now;
    advance(layers, dt);
    drawLayers(ctx, layers, colour, now / MS_PER_S);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
