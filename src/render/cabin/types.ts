// The contract between the pixel-art cabin renderer (src/render/cabin) and the cabin UI (src/ui/game/cabin.ts).

/** Native size of the cabin picture; it is scaled to the viewport with nearest-neighbour and `object-fit: cover`. */
export const CABIN_NATIVE = { width: 640, height: 360 } as const;

/** The arched window onto the deck, in native pixels. Pixels inside the arch stay transparent. */
export const CABIN_WINDOW = { x: 128, y: 16, width: 384, height: 222 } as const;

/** Everything in the cabin the player can click. */
export const CabinHotspot = {
  Window: 'window',
  Log: 'log',
  FirstMate: 'firstMate',
  Cook: 'cook',
  Navigator: 'navigator',
  Diver: 'diver',
  Cat: 'cat',
  RelicShelf: 'relicShelf',
  MusicBox: 'musicBox',
  Chart: 'chart',
  Compass: 'compass',
  Lantern: 'lantern',
  Bottle: 'bottle',
} as const;
export type CabinHotspot = (typeof CabinHotspot)[keyof typeof CabinHotspot];

/** A clickable rectangle in native cabin pixels. */
export interface HotspotRect {
  readonly id: CabinHotspot;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** What the cabin UI needs from the renderer. */
export interface CabinArtApi {
  /** A CABIN_NATIVE-sized canvas; the UI mounts it and styles it. */
  readonly canvas: HTMLCanvasElement;
  readonly hotspots: readonly HotspotRect[];
  /** Advances animations (lantern sway, candle flicker, crew idles, cat, porthole fish) and redraws. */
  update(dt: number): void;
  /** Outlines the hovered hotspot with a 1 px highlight; null clears it. */
  setHover(id: CabinHotspot | null): void;
  /** Plays a short reaction on a hotspot (crew wave or nod, cat stretch, lantern swing, music box lid opens). */
  react(id: CabinHotspot): void;
  /** Marks a crew hotspot as having something new to say (a small "!" bubble bobs above it). */
  setAlert(id: CabinHotspot, on: boolean): void;
}

/** Maps a pointer position to native cabin pixels, honouring `object-fit: cover` scaling and cropping. */
export function clientToNative(canvas: HTMLCanvasElement, clientX: number, clientY: number): { x: number; y: number } {
  const rect = canvas.getBoundingClientRect();
  const scale = Math.max(rect.width / CABIN_NATIVE.width, rect.height / CABIN_NATIVE.height);
  const offsetX = (rect.width - CABIN_NATIVE.width * scale) / 2;
  const offsetY = (rect.height - CABIN_NATIVE.height * scale) / 2;
  return { x: (clientX - rect.left - offsetX) / scale, y: (clientY - rect.top - offsetY) / scale };
}

/** The topmost hotspot under a native point, or null. */
export function hotspotAt(hotspots: readonly HotspotRect[], x: number, y: number): CabinHotspot | null {
  for (let i = hotspots.length - 1; i >= 0; i--) {
    const spot = hotspots[i];
    if (spot && x >= spot.x && x < spot.x + spot.width && y >= spot.y && y < spot.y + spot.height) return spot.id;
  }
  return null;
}
