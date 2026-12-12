// Installs the generated pixel art as CSS custom properties and keeps --px at the window's whole-number scale.
import { makeCanvas } from '../render/color';
import { FRAME_SLICE, uiImages, type PixelImage, type UiImageId } from '../render/pixel/uiFrames';

/** Native render size of the game world; UI frames scale by whole multiples of this grid. */
const NATIVE_WIDTH = 640;
const NATIVE_HEIGHT = 360;
const MIN_SCALE = 1;
const PX_VAR = '--px';
const SLICE_VAR = '--frame-slice';
const IMAGE_VAR_PREFIX = '--img-';
const PNG_MIME = 'image/png';

/** Whole-number scale of the 640x360 grid that fits the window, never below one. */
export function pixelScale(width: number, height: number): number {
  return Math.max(MIN_SCALE, Math.floor(Math.min(width / NATIVE_WIDTH, height / NATIVE_HEIGHT)));
}

/** PNG data URL of a generated image, at its native size. */
export function imageDataUrl(image: PixelImage): string {
  const { canvas, ctx } = makeCanvas(image.width, image.height);
  const pixels = ctx.createImageData(image.width, image.height);
  pixels.data.set(image.data);
  ctx.putImageData(pixels, 0, 0);
  return canvas.toDataURL(PNG_MIME);
}

/** Writes every UI image as --img-<id> and tracks the window's pixel scale. */
export function installFrames(root: HTMLElement = document.documentElement): void {
  const images = uiImages();
  for (const id of Object.keys(images) as UiImageId[]) {
    root.style.setProperty(`${IMAGE_VAR_PREFIX}${id}`, `url("${imageDataUrl(images[id])}")`);
  }
  root.style.setProperty(SLICE_VAR, String(FRAME_SLICE));
  const fit = (): void => root.style.setProperty(PX_VAR, String(pixelScale(window.innerWidth, window.innerHeight)));
  fit();
  window.addEventListener('resize', fit);
}
