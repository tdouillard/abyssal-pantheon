// Hand-drawn sea chart for the captain's log: harbour, trail behind, route options and the stage boss.
import { t } from '../../i18n';
import { Cls } from '../classes';
import { svgEl } from '../dom';
import { RouteKind } from './logText';

/** Most visited worlds drawn on the trail. */
export const TRAIL_MAX = 4;

/** Ids of the chart's wobble filter and hatch pattern. */
export const SVG_ID = { wobble: 'log-wobble', hatch: 'log-hatch' } as const;

const VIEW_BOX = '0 0 400 300';
const COAST = 'M10 18 C60 8 120 30 180 14 S330 30 392 10';
const TENTACLES = 'M150 296 C155 270 175 275 170 290 M190 298 C195 262 215 266 208 292 M232 297 C240 272 258 280 250 294';

const GLYPH: Readonly<Record<RouteKind, string>> = {
  [RouteKind.Blank]: '❔',
  [RouteKind.Story]: '📜',
  [RouteKind.Elite]: '🦑',
  [RouteKind.Wave]: '🌊',
};

/** Chart geometry in viewBox units. Option routes fan from `here` and are spread across `fan.left`..`fan.right`. */
const GEO = {
  harbour: { x: 300, y: 22 },
  here: { x: 200, y: 72 },
  hereMark: 8,
  hereLabel: { x: 214, y: 68 },
  harbourLabel: { x: 392, y: 30 },
  fan: { left: 70, right: 352, y: 172, stagger: 18, centre: 0.5, bend: 0.3, ctrlY: 110, lift: 40 },
  labelDy: 16,
  labelGap: 6,
  waypoint: 2,
  patch: { w: 60, h: 44, dy: -20 },
  boss: { x: 200, y: 250, rx: 46, ry: 12, sagY: 215, labelX: 252, labelY: 254 },
  beacon: { x: 262, y: 292 },
  wobble: { frequency: 0.035, octaves: 2, seed: 4, scale: 3.5 },
} as const;

interface Point {
  readonly x: number;
  readonly y: number;
}

/** One route option as drawn: its index, glyph kind and label ("?" when uncharted). */
export interface SketchRoute {
  readonly index: number;
  readonly kind: RouteKind;
  readonly place: string;
}

export interface SketchModel {
  readonly routes: readonly SketchRoute[];
  /** World names already sailed, oldest first. */
  readonly trail: readonly string[];
  /** Name of the boss closing the stage, or null. */
  readonly boss: string | null;
}

export interface SketchHandlers {
  readonly onHover: (index: number | null) => void;
  readonly onPick: (index: number) => void;
}

export interface SketchMap {
  readonly el: SVGSVGElement;
  /** One group per route option, in index order. */
  readonly routes: readonly SVGGElement[];
}

function lerp(from: Point, to: Point, share: number): Point {
  return { x: from.x + (to.x - from.x) * share, y: from.y + (to.y - from.y) * share };
}

function textAt(x: number, y: number, body: string, cls: Cls, anchor: 'start' | 'middle' | 'end' = 'middle'): SVGElement {
  return svgEl('text', { cls, text: body, attrs: { x, y, 'text-anchor': anchor } });
}

/** Where option `index` of `total` ends: spread left to right, with every other one dropped a little. */
function targetFor(index: number, total: number): Point {
  const share = total <= 1 ? GEO.fan.centre : index / (total - 1);
  return { x: GEO.fan.left + (GEO.fan.right - GEO.fan.left) * share, y: GEO.fan.y + (index % 2) * GEO.fan.stagger };
}

function routePath(at: Point): string {
  const bendX = GEO.here.x + (at.x - GEO.here.x) * GEO.fan.bend;
  return `M${GEO.here.x} ${GEO.here.y} C${bendX} ${GEO.fan.ctrlY} ${at.x} ${at.y - GEO.fan.lift} ${at.x} ${at.y}`;
}

/** Faint line from a route label down to the stage boss. */
function convergencePath(at: Point): string {
  const { x, y, ry, sagY } = GEO.boss;
  return `M${at.x} ${at.y + GEO.labelDy + GEO.labelGap} Q${at.x} ${sagY} ${x} ${y - ry}`;
}

function hatchPatch(at: Point): SVGElement {
  return svgEl('rect', {
    cls: Cls.LogHatch,
    attrs: { x: at.x - GEO.patch.w / 2, y: at.y + GEO.patch.dy, width: GEO.patch.w, height: GEO.patch.h, fill: `url(#${SVG_ID.hatch})` },
  });
}

function routeGroup(route: SketchRoute, total: number, hasBoss: boolean, handlers: SketchHandlers): SVGGElement {
  const at = targetFor(route.index, total);
  const d = routePath(at);
  const parts: Array<SVGElement | null> = [
    hasBoss ? svgEl('path', { cls: [Cls.LogFar, Cls.LogSketch], attrs: { d: convergencePath(at) } }) : null,
    route.kind === RouteKind.Blank ? hatchPatch(at) : null,
    svgEl('path', { cls: Cls.LogRouteHit, attrs: { d } }),
    svgEl('path', { cls: Cls.LogRouteLine, attrs: { d } }),
    svgEl('text', { cls: Cls.LogGlyph, text: GLYPH[route.kind], attrs: { x: at.x, y: at.y, 'text-anchor': 'middle' } }),
    textAt(at.x, at.y + GEO.labelDy, route.place, Cls.LogLabel),
  ];
  return svgEl<SVGGElement>(
    'g',
    {
      cls: Cls.LogRoute,
      on: {
        pointerenter: () => handlers.onHover(route.index),
        pointerleave: () => handlers.onHover(null),
        click: () => handlers.onPick(route.index),
      },
    },
    ...parts,
  );
}

/** Trail through the visited worlds, from the harbour to the ship, with a dot and name at each stop. */
function trailSketch(names: readonly string[]): SVGElement[] {
  if (names.length === 0) return [];
  const stops = names.map((name, index) => ({ name, point: lerp(GEO.harbour, GEO.here, (index + 1) / (names.length + 1)) }));
  const path = [GEO.harbour, ...stops.map((stop) => stop.point), GEO.here].map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x} ${p.y}`).join(' ');
  return [
    svgEl('path', { cls: [Cls.LogSketch, Cls.LogTrail], attrs: { d: path } }),
    ...stops.flatMap(({ name, point }) => [
      svgEl('circle', { cls: Cls.LogSketch, attrs: { cx: point.x, cy: point.y, r: GEO.waypoint } }),
      textAt(point.x, point.y - GEO.labelGap, name, Cls.LogLabel),
    ]),
  ];
}

/** The ship's X and its label. */
function hereMark(): SVGElement[] {
  const { x, y } = GEO.here;
  const s = GEO.hereMark;
  const span = 2 * s;
  const cross = `M${x - s} ${y - s} l${span} ${span} M${x + s} ${y - s} l${-span} ${span}`;
  return [svgEl('path', { cls: Cls.LogSketch, attrs: { d: cross } }), textAt(GEO.hereLabel.x, GEO.hereLabel.y, t('map.here'), Cls.LogLabel, 'start')];
}

function staticSketch(trail: readonly string[]): SVGElement[] {
  return [
    svgEl('path', { cls: Cls.LogSketch, attrs: { d: COAST } }),
    textAt(GEO.harbourLabel.x, GEO.harbourLabel.y, t('map.harbour'), Cls.LogLabel, 'end'),
    ...trailSketch(trail),
    ...hereMark(),
    svgEl('path', { cls: Cls.LogSketch, attrs: { d: TENTACLES } }),
    textAt(GEO.beacon.x, GEO.beacon.y, t('map.beacon'), Cls.LogLabel, 'start'),
  ];
}

function bossSketch(name: string): SVGElement[] {
  const { x, y, rx, ry, labelX, labelY } = GEO.boss;
  return [
    svgEl('ellipse', { cls: Cls.LogSketch, attrs: { cx: x, cy: y, rx, ry } }),
    textAt(labelX, labelY, t('map.boss', { boss: name }), Cls.LogLabel, 'start'),
  ];
}

/** Wobble filter for the hand-drawn look, and the hatch pattern for blank water. */
function defs(): SVGElement {
  const wobble = GEO.wobble;
  return svgEl(
    'defs',
    {},
    svgEl(
      'filter',
      { attrs: { id: SVG_ID.wobble } },
      svgEl('feTurbulence', { attrs: { baseFrequency: wobble.frequency, numOctaves: wobble.octaves, seed: wobble.seed } }),
      svgEl('feDisplacementMap', { attrs: { in: 'SourceGraphic', scale: wobble.scale } }),
    ),
    svgEl(
      'pattern',
      { attrs: { id: SVG_ID.hatch, width: 6, height: 6, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(35)' } },
      svgEl('line', { attrs: { x1: 0, y1: 0, x2: 0, y2: 6 } }),
    ),
  );
}

/** Builds the chart. Each route group carries the hover and pick handlers and is returned so the caller can restyle it. */
export function sketchMap(model: SketchModel, handlers: SketchHandlers): SketchMap {
  const hasBoss = model.boss !== null;
  const routes = model.routes.map((route) => routeGroup(route, model.routes.length, hasBoss, handlers));
  const drawing = svgEl(
    'g',
    { attrs: { filter: `url(#${SVG_ID.wobble})` } },
    ...staticSketch(model.trail),
    ...routes,
    ...(model.boss === null ? [] : bossSketch(model.boss)),
  );
  return { el: svgEl<SVGSVGElement>('svg', { cls: Cls.LogMap, attrs: { viewBox: VIEW_BOX } }, defs(), drawing), routes };
}
