// The contract of the hub ("Tidehaven", the floating harbour on the titan's back): layout, moods, hotspots and layer signatures.

/** Native size of the hub picture; it is scaled to the viewport with nearest-neighbour and `object-fit: cover`. */
export const HUB_NATIVE = { width: 640, height: 360 } as const;

/** Horizontal lines of the composition, in native pixels (y grows downward). */
export const HUB_LINES = {
  /** Far sea horizon behind the town. */
  horizon: 190,
  /** Walking surface of the quay: feet of every actor stand on this row. */
  quayTop: 214,
  /** First row of water; everything from here down is reflection and deep sea. */
  waterline: 226,
} as const;

/** The horizontally tileable cloud strip: painted once, scrolled by the composer. */
export const CLOUD_STRIP = { width: 1280, height: 190, y: 0 } as const;

/** Everything in the hub the player can click. Ids are stable: crew lines and UI labels key on them. */
export const CabinHotspot = {
  /** The moored ship: look at the deck (the board). */
  Window: 'window',
  /** The captain's hall door: open the log. */
  Log: 'log',
  FirstMate: 'firstMate',
  Cook: 'cook',
  Navigator: 'navigator',
  Diver: 'diver',
  Cat: 'cat',
  /** The coral shrine holding the run's relics. */
  RelicShelf: 'relicShelf',
  /** The busker with the squeezebox: next hub track. */
  MusicBox: 'musicBox',
  /** The cartographer's tower window: the chart. */
  Chart: 'chart',
  /** The weathervane on the hall roof: the pinned heading note. */
  Compass: 'compass',
  /** Wick's beacons on the horizon (lit per chapter). */
  Lantern: 'lantern',
  /** A message bottle bobbing by the quay. */
  Bottle: 'bottle',
  /** The colossal drowned king statue (left). */
  StatueKing: 'statueKing',
  /** The colossal siren mother statue (right). */
  StatueSiren: 'statueSiren',
  /** The stone serpent coils rising from the sea. */
  Serpent: 'serpent',
  /** The titan turtle's eye under the water. */
  Titan: 'titan',
  /** The bestiary hut with specimen jars: opens the codex. */
  Bestiary: 'bestiary',
  /** Open sea under the quay: rings spread from the click, sometimes a fish leaps. */
  Water: 'water',
  /** The campfire on the quay: the cook throws sparks. */
  Campfire: 'campfire',
  /** The brass bell on the stern castle. */
  Bell: 'bell',
  /** The four quay lamp posts: each click switches one lamp off or on. */
  Lamp0: 'lamp0',
  Lamp1: 'lamp1',
  Lamp2: 'lamp2',
  Lamp3: 'lamp3',
  /** Seagulls on the yards: a click makes one fly off and come back later. */
  Gull0: 'gull0',
  Gull1: 'gull1',
  Gull2: 'gull2',
  /** The story visitor waiting at the stone stair. */
  Visitor: 'visitor',
} as const;
export type CabinHotspot = (typeof CabinHotspot)[keyof typeof CabinHotspot];

/** Lamp hotspots in the order of HUB_LAMP_POSTS. */
export const LAMP_HOTSPOTS: readonly CabinHotspot[] = [CabinHotspot.Lamp0, CabinHotspot.Lamp1, CabinHotspot.Lamp2, CabinHotspot.Lamp3];
/** Gull hotspots in the order of the gulls on the harbour. */
export const GULL_HOTSPOTS: readonly CabinHotspot[] = [CabinHotspot.Gull0, CabinHotspot.Gull1, CabinHotspot.Gull2];

/** A clickable rectangle in native pixels. */
export interface HotspotRect {
  readonly id: CabinHotspot;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** Fixed rectangles of the static set pieces. Painters must draw the piece inside its rectangle. */
export const HUB_PIECES = {
  statueKing: { x: 52, y: 18, width: 132, height: 172 },
  statueSiren: { x: 474, y: 26, width: 132, height: 164 },
  serpent: { x: 330, y: 112, width: 150, height: 80 },
  moon: { x: 186, y: 44, width: 68, height: 68 },
  beacons: [
    { x: 166, y: 168, width: 8, height: 22 },
    { x: 452, y: 170, width: 8, height: 20 },
    { x: 618, y: 166, width: 8, height: 24 },
  ],
  bannerLeft: { x: 4, y: 150, width: 22, height: 64 },
  tower: { x: 28, y: 78, width: 56, height: 136 },
  towerWindow: { x: 46, y: 112, width: 20, height: 22 },
  bestiary: { x: 96, y: 148, width: 62, height: 66 },
  crates: { x: 160, y: 196, width: 24, height: 18 },
  hall: { x: 194, y: 88, width: 164, height: 126 },
  hallDoor: { x: 262, y: 172, width: 28, height: 42 },
  hallRose: { x: 264, y: 118, width: 24, height: 24 },
  weathervane: { x: 268, y: 60, width: 16, height: 26 },
  campfire: { x: 268, y: 202, width: 16, height: 12 },
  shrine: { x: 366, y: 150, width: 52, height: 64 },
  crane: { x: 430, y: 120, width: 40, height: 94 },
  ship: { x: 466, y: 52, width: 170, height: 186 },
  bottle: { x: 175, y: 224, width: 10, height: 18 },
  titanEye: { x: 488, y: 312, width: 56, height: 30 },
  bell: { x: 492, y: 158, width: 12, height: 16 },
  visitor: { x: 191, y: 199, width: 10, height: 16 },
} as const;

/** Where each crew actor stands: x is the centre of the feet; feet rest on HUB_LINES.quayTop unless y is given. */
export const HUB_ACTORS = {
  navigator: { x: 92 },
  cat: { x: 172, y: 196 },
  firstMate: { x: 246 },
  cook: { x: 300 },
  musician: { x: 426 },
  diver: { x: 452 },
} as const;

/** The three looks of the hub, one per stage of the run. */
export const HubMoodId = { Dusk: 'dusk', Abyss: 'abyss', Storm: 'storm' } as const;
export type HubMoodId = (typeof HubMoodId)[keyof typeof HubMoodId];

/** Colour tokens of one mood. Every ramp runs dark to light. Hex strings, #rrggbb. */
export interface HubPalette {
  readonly skyTop: string;
  readonly skyMid: string;
  readonly skyHorizon: string;
  readonly stars: string;
  readonly moon: string;
  readonly moonHalo: string;
  /** Clouds: deep shadow, shadow, body, lit, rim. */
  readonly cloud: readonly [string, string, string, string, string];
  /** Distant statues and serpent: shadow, body, lit, rim, and the glow of their eyes. */
  readonly colossus: readonly [string, string, string, string];
  readonly colossusEye: string;
  readonly farSea: string;
  readonly farIsle: string;
  /** Masonry ramp (5). */
  readonly stone: readonly [string, string, string, string, string];
  /** Timber ramp (5). */
  readonly wood: readonly [string, string, string, string, string];
  /** Roof slate or tile ramp (4). */
  readonly roof: readonly [string, string, string, string];
  /** Moss, kelp and weed ramp (3). */
  readonly moss: readonly [string, string, string];
  /** Coral accents (3). */
  readonly coral: readonly [string, string, string];
  /** Brass and gold trims (3). */
  readonly brass: readonly [string, string, string];
  /** Cloth for banners and sails (3). */
  readonly cloth: readonly [string, string, string];
  /** Warm lamp light: deep, core, hot centre. */
  readonly lamp: readonly [string, string, string];
  /** Bioluminescent accent: deep, core, hot. */
  readonly glow: readonly [string, string, string];
  /** Water: surface tint, mid depth, abyss. */
  readonly water: readonly [string, string, string];
  /** Colour mixed into the reflection, and how much (0..1). */
  readonly reflectionTint: string;
  readonly reflectionMix: number;
  /** Atmospheric haze mixed into far layers. */
  readonly haze: string;
}

/** Everything that changes the hub's look. Built by the UI from the run each time the hub opens. */
export interface HubMood {
  readonly id: HubMoodId;
  readonly palette: HubPalette;
  /** Wick's beacons lit so far (0 to 3). */
  readonly beacons: number;
  /** Relics and augments held: lit niches in the shrine (0 to 6 shown). */
  readonly relics: number;
  /** Hull fraction 0..1: low hull shows patched sails and smoke on the ship. */
  readonly hull: number;
}

/** Progress 0..1 of the running reaction on a hotspot, or null when idle. */
export type ReactionView = (id: CabinHotspot) => number | null;

/** One animated actor this frame: a small sprite drawn with its top-left at (x, y). */
export interface ActorFrame {
  readonly id: CabinHotspot;
  readonly x: number;
  readonly y: number;
  readonly sprite: HTMLCanvasElement;
}

/** Colour family of the visitor's cloak; the hub maps it to a palette ramp. */
export const VisitorTint = { Brass: 'brass', Glow: 'glow', Coral: 'coral', Cloth: 'cloth' } as const;
export type VisitorTint = (typeof VisitorTint)[keyof typeof VisitorTint];

/** A story speaker waiting at the stone stair. */
export interface HubVisitor {
  readonly tint: VisitorTint;
}

/** Ambient events of the sky, the far sea and the water. Big ones (whale, ghost ship, giant, serpent) never overlap. */
export const AmbientKind = {
  Whale: 'whale',
  GhostShip: 'ghostShip',
  ShootingStar: 'shootingStar',
  JellyBurst: 'jellyBurst',
  StormGiant: 'stormGiant',
  Serpent: 'serpent',
  FlyingFish: 'flyingFish',
} as const;
export type AmbientKind = (typeof AmbientKind)[keyof typeof AmbientKind];

/** A running ambient event: how far through it we are, and a 0..1 seed that places it. */
export interface AmbientEvent {
  readonly kind: AmbientKind;
  readonly progress: number;
  readonly seed: number;
}

/** A gull that is visible this frame: its feet position and whether it is in the air. */
export interface GullPose {
  readonly index: number;
  readonly x: number;
  readonly y: number;
  readonly airborne: boolean;
}

/** A click on the open sea: rings from (x, y) at `start`, and a leaping fish when `jump` is set. */
export interface WaterSplash {
  readonly x: number;
  readonly y: number;
  readonly start: number;
  readonly jump: boolean;
}

/** Everything the layers read each frame besides the mood. Built by the composer from its live state. */
export interface HubLive {
  readonly time: number;
  readonly react: ReactionView;
  /** Whether the quay lamp at this index (HUB_LAMP_POSTS order) is lit. */
  readonly lampLit: (index: number) => boolean;
  readonly gulls: readonly GullPose[];
  readonly splashes: readonly WaterSplash[];
  readonly events: readonly AmbientEvent[];
  readonly visitor: HubVisitor | null;
}

/** What the hub UI needs from the renderer. */
export interface CabinArtApi {
  /** A HUB_NATIVE-sized canvas; the UI mounts it and styles it. */
  readonly canvas: HTMLCanvasElement;
  readonly hotspots: readonly HotspotRect[];
  /** Advances animations and redraws. */
  update(dt: number): void;
  /** Outlines the hovered hotspot; null clears it. */
  setHover(id: CabinHotspot | null): void;
  /** Plays a short reaction on a hotspot. Lamps toggle and gulls take off on this call too. */
  react(id: CabinHotspot): void;
  /** Marks a hotspot as having something new to say (a "!" bobs above it). */
  setAlert(id: CabinHotspot, on: boolean): void;
  /** Repaints the static layers for a new mood (stage, beacons, relics, hull). Cheap when nothing changed. */
  setMood(mood: HubMood): void;
  /** A click on open water at native (x, y): rings spread there, and sometimes a fish leaps. */
  poke(x: number, y: number): void;
  /** The story visitor now waiting at the stair, or null for none. */
  setVisitor(visitor: HubVisitor | null): void;
}

/** Maps a pointer position to native pixels, honouring `object-fit: cover` scaling and cropping. */
export function clientToNative(canvas: HTMLCanvasElement, clientX: number, clientY: number): { x: number; y: number } {
  const rect = canvas.getBoundingClientRect();
  const scale = Math.max(rect.width / HUB_NATIVE.width, rect.height / HUB_NATIVE.height);
  const offsetX = (rect.width - HUB_NATIVE.width * scale) / 2;
  const offsetY = (rect.height - HUB_NATIVE.height * scale) / 2;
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

/** A blank transparent canvas of the given size with smoothing off. */
export function hubCanvas(width: number, height: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('2D canvas context is unavailable for the hub');
  ctx.imageSmoothingEnabled = false;
  return { canvas, ctx };
}
