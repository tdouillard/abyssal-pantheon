// The journey map on a past page: the days sailed so far as a dotted route, one inked icon per day.
import type { Motif } from '../../core/content/world';
import { Cls } from '../classes';
import { svgEl } from '../dom';
import { dayNumber } from './logText';
import type { JourneyStop } from './chronicleText';

const VIEW_BOX = '0 0 400 300';

/** Days wrap into rows (a snake, left to right then back) so long voyages still fit the page. */
const GEO = {
  perRow: 8,
  x0: 40,
  x1: 360,
  top: 70,
  bottom: 230,
  rowGap: 90,
  middle: 150,
  iconDy: 6,
  dayDy: 30,
  ring: 16,
  storyDx: 13,
  storyDy: 12,
} as const;

/** Presentation glyphs: one per world motif, plus the boss skull and the story scroll. */
const MOTIF_GLYPH: Readonly<Record<Motif, string>> = {
  coral: '🪸',
  kelp: '🌿',
  ruins: '🏛',
  jelly: '🪼',
  spires: '🗼',
  vents: '🌋',
  ice: '🧊',
  bones: '🦴',
  ship: '⛵',
  pyramid: '🔺',
  tentacle: '🐙',
};
const BOSS_GLYPH = '💀';
const STORY_GLYPH = '📜';

interface Point {
  readonly x: number;
  readonly y: number;
}

/** Height of a row: one row sits mid-page, several rows spread between the top and bottom margins. */
function rowY(row: number, rows: number): number {
  if (rows <= 1) return GEO.middle;
  return GEO.top + row * Math.min(GEO.rowGap, (GEO.bottom - GEO.top) / (rows - 1));
}

function pointOf(index: number, rows: number): Point {
  const row = Math.floor(index / GEO.perRow);
  const slot = index % GEO.perRow;
  const col = row % 2 === 0 ? slot : GEO.perRow - 1 - slot;
  return { x: GEO.x0 + ((GEO.x1 - GEO.x0) * col) / (GEO.perRow - 1), y: rowY(row, rows) };
}

function stopMarks(stop: JourneyStop, at: Point): SVGElement[] {
  const marks: SVGElement[] = [
    svgEl('text', {
      cls: stop.won ? Cls.LogGlyph : [Cls.LogGlyph, Cls.LogFar],
      text: stop.boss ? BOSS_GLYPH : MOTIF_GLYPH[stop.motif],
      attrs: { x: at.x, y: at.y + GEO.iconDy, 'text-anchor': 'middle' },
    }),
    svgEl('text', { cls: Cls.LogLabel, text: String(dayNumber(stop.roundIndex)), attrs: { x: at.x, y: at.y + GEO.dayDy, 'text-anchor': 'middle' } }),
  ];
  if (stop.story) {
    marks.push(svgEl('text', { cls: [Cls.LogGlyph, Cls.LogGlyphSmall], text: STORY_GLYPH, attrs: { x: at.x + GEO.storyDx, y: at.y - GEO.storyDy, 'text-anchor': 'middle' } }));
  }
  return marks;
}

/** The route as a dotted line through every stop, with the latest day ringed. */
export function journeyMap(stops: readonly JourneyStop[]): SVGSVGElement {
  const rows = Math.max(1, Math.ceil(stops.length / GEO.perRow));
  const placed = stops.map((stop, index) => ({ stop, at: pointOf(index, rows) }));
  const route = placed.map(({ at }, index) => `${index === 0 ? 'M' : 'L'}${at.x} ${at.y}`).join(' ');
  const last = placed.at(-1);
  return svgEl<SVGSVGElement>(
    'svg',
    { cls: Cls.LogJourney, attrs: { viewBox: VIEW_BOX } },
    svgEl('path', { cls: [Cls.LogSketch, Cls.LogTrail], attrs: { d: route } }),
    ...placed.flatMap(({ stop, at }) => stopMarks(stop, at)),
    ...(last ? [svgEl('circle', { cls: Cls.LogSketch, attrs: { cx: last.at.x, cy: last.at.y, r: GEO.ring } })] : []),
  );
}
