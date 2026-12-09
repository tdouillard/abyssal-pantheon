// The cabin wall as one SVG: planked wood, beam and posts, and an arched window cut out so the deck canvas shows through.
import { Cls } from '../classes';

const SVG_NS = 'http://www.w3.org/2000/svg' as const;
/** Wall space is 16:9, the same frame the cabin scales to cover the screen. */
const VIEW = { width: 1600, height: 900 } as const;
/** The window opening in wall space: 12% / 10% / 88% / 73% of the frame. */
const WINDOW = { left: 192, top: 90, right: 1408, bottom: 657 } as const;
/** Arch height as a share of the window height. */
const ARCH_SHARE = 0.42;
/** One plank pattern tile: a plank, a light edge and a dark seam. */
const PLANK = { tile: 68, edge: 64, seam: 66 } as const;
/** Posts sit 3% from each side, 6% wide, down to 76% of the height. */
const POST = { width: 96, left: 48, right: 1456, height: 684 } as const;
const BEAM_HEIGHT = 54;
/** Stroke widths in wall units, centred on the window edge: halo, brass outline, frame, rivets. */
const STROKE = { halo: 52, outline: 30, frame: 24, rivet: 7 } as const;
const RIVET_GAP = 28;
const SHEEN = {
  color: '#ffffff',
  stops: [
    { offset: 0, opacity: 0.16 },
    { offset: 0.18, opacity: 0.16 },
    { offset: 0.26, opacity: 0 },
    { offset: 0.3, opacity: 0.06 },
    { offset: 0.31, opacity: 0 },
  ],
} as const;
const VIGNETTE = {
  color: '#000000',
  stops: [
    { offset: 0.55, opacity: 0 },
    { offset: 1, opacity: 0.6 },
  ],
} as const;
const ID = { planks: 'cabin-planks', wall: 'cabin-wall', sheen: 'cabin-sheen', vignette: 'cabin-vignette' } as const;

type Attrs = Record<string, string | number>;
type Stops = ReadonlyArray<{ readonly offset: number; readonly opacity: number }>;

/** Creates an SVG element with attributes and an optional class. */
function node<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Attrs, cls?: Cls): SVGElementTagNameMap[K] {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [name, value] of Object.entries(attrs)) el.setAttribute(name, String(value));
  if (cls) el.setAttribute('class', cls);
  return el;
}

/** The window opening as a path: a half-ellipse arch over straight sides. */
export function windowPath(): string {
  const { left, top, right, bottom } = WINDOW;
  const rx = (right - left) / 2;
  const ry = (bottom - top) * ARCH_SHARE;
  return `M${left},${top + ry} A${rx},${ry} 0 0 1 ${right},${top + ry} V${bottom} H${left} Z`;
}

function gradient(tag: 'linearGradient' | 'radialGradient', id: string, attrs: Attrs, stops: Stops, color: string): SVGElement {
  const grad = node(tag, { id, ...attrs });
  for (const stop of stops) grad.append(node('stop', { offset: stop.offset, 'stop-color': color, 'stop-opacity': stop.opacity }));
  return grad;
}

function plankPattern(): SVGPatternElement {
  const pattern = node('pattern', { id: ID.planks, width: PLANK.tile, height: VIEW.height, patternUnits: 'userSpaceOnUse' });
  pattern.append(
    node('rect', { x: 0, y: 0, width: PLANK.edge, height: VIEW.height }, Cls.CabinPlank),
    node('rect', { x: PLANK.edge, y: 0, width: PLANK.seam - PLANK.edge, height: VIEW.height }, Cls.CabinPlankEdge),
    node('rect', { x: PLANK.seam, y: 0, width: PLANK.tile - PLANK.seam, height: VIEW.height }, Cls.CabinSeam),
  );
  return pattern;
}

function defs(wall: string): SVGDefsElement {
  const group = node('defs', {});
  const clip = node('clipPath', { id: ID.wall });
  clip.append(node('path', { d: wall, 'clip-rule': 'evenodd' }));
  group.append(
    plankPattern(),
    clip,
    gradient('linearGradient', ID.sheen, { x1: 0, y1: 0, x2: 1, y2: 1 }, SHEEN.stops, SHEEN.color),
    gradient('radialGradient', ID.vignette, { cx: 0.5, cy: 0.5, r: 0.75 }, VIGNETTE.stops, VIGNETTE.color),
  );
  return group;
}

/** Builds the cabin wall. The window is a hole, so the deck canvas behind the frame shows through it. */
export function cabinWall(): SVGSVGElement {
  const hole = windowPath();
  const wall = `M0,0 H${VIEW.width} V${VIEW.height} H0 Z ${hole}`;
  const svg = node('svg', { viewBox: `0 0 ${VIEW.width} ${VIEW.height}`, 'aria-hidden': 'true' }, Cls.CabinWall);
  svg.append(
    defs(wall),
    node('path', { d: wall, 'fill-rule': 'evenodd', fill: `url(#${ID.planks})` }),
    node('rect', { x: 0, y: 0, width: VIEW.width, height: BEAM_HEIGHT }, Cls.CabinBeam),
    node('rect', { x: POST.left, y: 0, width: POST.width, height: POST.height }, Cls.CabinPost),
    node('rect', { x: POST.right, y: 0, width: POST.width, height: POST.height }, Cls.CabinPost),
    node('path', { d: hole, fill: 'none', 'stroke-width': STROKE.halo, 'clip-path': `url(#${ID.wall})` }, Cls.CabinHalo),
    node('path', { d: hole }, Cls.CabinTint),
    node('path', { d: hole, fill: `url(#${ID.sheen})` }),
    node('path', { d: hole, fill: `url(#${ID.vignette})` }),
    node('path', { d: hole, fill: 'none', 'stroke-width': STROKE.outline }, Cls.CabinBrassEdge),
    node('path', { d: hole, fill: 'none', 'stroke-width': STROKE.frame }, Cls.CabinBrass),
    node('path', { d: hole, fill: 'none', 'stroke-width': STROKE.rivet, 'stroke-dasharray': `0 ${RIVET_GAP}`, 'stroke-linecap': 'round' }, Cls.CabinRivets),
  );
  return svg;
}
