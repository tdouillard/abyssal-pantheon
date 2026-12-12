// Public entry of the cabin renderer: a 640x360 canvas with the arched window transparent so the deck shows through.
import { buildWindowHoles } from './cabinLayout';
import { CabinScene } from './cabinScene';
import { Pixels } from './pixels';
import { buildStaticLayer } from './staticBuild';
import { CABIN_NATIVE, type CabinArtApi, type CabinHotspot, type HotspotRect } from './types';

const CABIN_SEED = 1711;

/**
 * Creates the pixel-art cabin. `update(dt)` takes seconds since the last call. Hover, react and alert
 * changes repaint at once, so the UI does not wait for the next update.
 */
export function createCabinArt(): CabinArtApi {
  const canvas = document.createElement('canvas');
  canvas.width = CABIN_NATIVE.width;
  canvas.height = CABIN_NATIVE.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas context is unavailable for the cabin');
  const holes = buildWindowHoles();
  const staticLayer = buildStaticLayer(holes);
  const image = ctx.createImageData(CABIN_NATIVE.width, CABIN_NATIVE.height);
  const frame = new Pixels(CABIN_NATIVE.width, CABIN_NATIVE.height, image.data, holes);
  const scene = new CabinScene(CABIN_SEED);
  const hotspots: HotspotRect[] = [];

  const redraw = (): void => {
    const spots = scene.hotspots();
    hotspots.splice(0, hotspots.length, ...spots);
    scene.paint(frame, staticLayer, spots);
    ctx.putImageData(image, 0, 0);
  };
  redraw();

  return {
    canvas,
    hotspots,
    update(dt: number): void {
      scene.advance(dt);
      redraw();
    },
    setHover(id: CabinHotspot | null): void {
      scene.setHover(id);
      redraw();
    },
    react(id: CabinHotspot): void {
      scene.react(id);
      redraw();
    },
    setAlert(id: CabinHotspot, on: boolean): void {
      scene.setAlert(id, on);
      redraw();
    },
  };
}
