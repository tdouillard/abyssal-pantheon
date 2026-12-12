// Checks the generated UI art: every image has the right byte size, frames are hollow and gems are round.
import { describe, expect, it } from 'vitest';
import { FRAME_SIZE, uiImages, type PixelImage, type UiImageId } from '../../src/render/pixel/uiFrames';

const ALPHA = 3;
const CHANNELS = 4;

function alphaAt(image: PixelImage, x: number, y: number): number {
  return image.data[(y * image.width + x) * CHANNELS + ALPHA] ?? 0;
}

function pixelAt(image: PixelImage, x: number, y: number): number[] {
  const i = (y * image.width + x) * CHANNELS;
  return [0, 1, 2, 3].map((c) => image.data[i + c] ?? 0);
}

const images = uiImages();
const ids = Object.keys(images) as UiImageId[];

describe('uiImages', () => {
  it('builds every image with matching pixel data', () => {
    for (const id of ids) {
      const image = images[id];
      expect(image.data.length).toBe(image.width * image.height * CHANNELS);
    }
  });

  it('is deterministic across calls', () => {
    const again = uiImages();
    for (const id of ids) expect(Array.from(again[id].data)).toEqual(Array.from(images[id].data));
  });

  it('keeps every frame hollow with an opaque outline', () => {
    const frames: UiImageId[] = ['frame-brass', 'frame-brass-hot', 'frame-brass-press', 'frame-teal', 'frame-coral', 'frame-plate', 'frame-socket'];
    const mid = FRAME_SIZE / 2;
    for (const id of frames) {
      const image = images[id];
      expect(image.width).toBe(FRAME_SIZE);
      expect(alphaAt(image, mid, mid)).toBe(0);
      expect(alphaAt(image, 0, mid)).toBeGreaterThan(0);
    }
  });

  it('puts a shine rivet in the brass corners but not in the sockets', () => {
    const brass = images['frame-brass'];
    const socket = images['frame-socket'];
    expect(pixelAt(brass, 1, 1)).not.toEqual(pixelAt(brass, 0, 0));
    expect(pixelAt(socket, 1, 1)).not.toEqual(pixelAt(brass, 1, 1));
  });

  it('draws cost gems round, with a transparent corner and a distinct colour per tier', () => {
    const gem = images['gem-1'];
    expect(alphaAt(gem, 0, 0)).toBe(0);
    expect(alphaAt(gem, 3, 3)).toBeGreaterThan(0);
    expect(pixelAt(images['gem-1'], 3, 3)).not.toEqual(pixelAt(images['gem-5'], 3, 3));
  });

  it('makes the gauge segments a single row with a dark gap column', () => {
    const seg = images['gauge-seg'];
    expect(seg.height).toBe(1);
    expect(alphaAt(seg, 0, 0)).toBe(0);
    expect(alphaAt(seg, 5, 0)).toBeGreaterThan(0);
  });
});
