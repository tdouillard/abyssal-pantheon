// Browser side of the deck export: paints the static deck, animation frames and a composite, and prints PNG data URLs as JSON.
import { computeLayout } from '../../src/render/layout';
import { deckScene } from '../../src/render/pixel/deckAnchors';
import { PixelBuffer } from '../../src/render/pixel/deckBuffer';
import { paintLife } from '../../src/render/pixel/deckLife';
import { paintDeck } from '../../src/render/pixel/deckTiles';

const WIDTH = 640;
const HEIGHT = 360;
const ZOOM = 2;
const FRAMES = [0, 4];
const out: Record<string, string> = {};

const layout = computeLayout(WIDTH, HEIGHT);
const base = paintDeck(layout, WIDTH, HEIGHT);
out['deck'] = base.toDataURL('image/png');
out['deck-boss'] = paintDeck(computeLayout(WIDTH, HEIGHT, true), WIDTH, HEIGHT).toDataURL('image/png');

const scene = deckScene(layout, WIDTH, HEIGHT);
for (const frame of FRAMES) {
  const overlay = new PixelBuffer(WIDTH, HEIGHT);
  paintLife(overlay, scene, frame);
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH * ZOOM;
  canvas.height = HEIGHT * ZOOM;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(base, 0, 0, WIDTH * ZOOM, HEIGHT * ZOOM);
    ctx.drawImage(overlay.toCanvas(), 0, 0, WIDTH * ZOOM, HEIGHT * ZOOM);
  }
  out[`composite-${frame}`] = canvas.toDataURL('image/png');
}

const target = document.getElementById('result');
if (target) target.textContent = JSON.stringify(out);
