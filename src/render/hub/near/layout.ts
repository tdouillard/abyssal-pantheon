// Named coordinates of the harbour's lit and animated parts, shared by the static painters and the per-frame life layer.
import type { Lamp } from './paint';

export interface Spot {
  readonly x: number;
  readonly y: number;
}

/** Iron lamp posts on the quay: the centre of each glass head. */
export const LAMP_POSTS: readonly Spot[] = [
  { x: 150, y: 178 },
  { x: 232, y: 178 },
  { x: 330, y: 178 },
  { x: 412, y: 178 },
];

/** The two lanterns on the hall wall beside the door. */
export const HALL_LANTERNS: readonly Spot[] = [
  { x: 256, y: 188 },
  { x: 296, y: 188 },
];

/** The lantern hanging from the quay banner's crossbar. */
export const BANNER_LANTERN: Spot = { x: 22, y: 161 };

/** The stern lantern and the bow lantern of the ship. */
export const STERN_LANTERN: Spot = { x: 469, y: 181 };
export const BOW_LANTERN: Spot = { x: 600, y: 181 };

/** The three lit cabin windows in the stern castle: top-left pixel of each. */
export const STERN_WINDOWS: readonly Spot[] = [
  { x: 472, y: 184 },
  { x: 481, y: 184 },
  { x: 490, y: 184 },
];

/** Hanging and mounted lanterns: the centre of each glass. */
export const LANTERNS: readonly Spot[] = [...HALL_LANTERNS, BANNER_LANTERN, STERN_LANTERN, BOW_LANTERN];

/** Lit windows that flicker: the top-left pixel of each. */
export const WINDOWS: readonly Spot[] = [
  { x: 55, y: 118 },
  { x: 202, y: 140 },
  { x: 348, y: 140 },
  { x: 250, y: 152 },
  { x: 300, y: 152 },
  { x: 231, y: 166 },
  { x: 320, y: 166 },
  { x: 140, y: 176 },
  ...STERN_WINDOWS,
];

/** The cartographer's round window: centre and radius. */
export const TOWER_WINDOW = { x: 56, y: 123, r: 8 } as const;

/** The hall's rose window: centre and radius. */
export const ROSE = { x: 276, y: 130, r: 11 } as const;

/** Six shrine niches, two rows of three. */
export const RELIC_NICHES: readonly Spot[] = [
  { x: 380, y: 178 },
  { x: 392, y: 178 },
  { x: 404, y: 178 },
  { x: 380, y: 194 },
  { x: 392, y: 194 },
  { x: 404, y: 194 },
];

/** Chimney tops that smoke. */
export const CHIMNEYS: readonly Spot[] = [{ x: 148, y: 151 }];

/** The campfire's flame base. */
export const CAMPFIRE: Spot = { x: 276, y: 209 };

/** The weathervane's pivot on its pole. */
export const WEATHERVANE: Spot = { x: 276, y: 66 };

/** Seagulls perched on yards, lamp heads and battlements (feet position). */
export const GULLS: readonly Spot[] = [
  { x: 530, y: 83 },
  { x: 150, y: 171 },
  { x: 330, y: 145 },
];

/** Warm light sources for the static lamp pass. */
export const LIGHTS: readonly Lamp[] = [
  ...LAMP_POSTS.map((s) => ({ x: s.x, y: s.y, reach: 34 })),
  ...LANTERNS.map((s) => ({ x: s.x, y: s.y, reach: 16 })),
  ...WINDOWS.map((s) => ({ x: s.x + 1, y: s.y + 3, reach: 12 })),
  { x: CAMPFIRE.x, y: CAMPFIRE.y - 4, reach: 34 },
];
