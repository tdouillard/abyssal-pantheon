// Clickable rectangles for every cabin hotspot, in native pixels. Movers (lantern, cat) pass their current boxes in.
import { BOTTLE, CHART, COMPASS, COOK_X, DIVER_X, FIRST_MATE_X, LOG, MUSIC_BOX, NAVIGATOR_X, RELIC_SHELF } from './cabinLayout';
import { CABIN_WINDOW, CabinHotspot, type HotspotRect } from './types';

type Box = Omit<HotspotRect, 'id'>;

const RELIC_SHELF_H = 48;
const CREW_TOP = 180;
const CREW_H = 82;

/** Current boxes of the objects that move. */
export interface MovingBoxes {
  readonly cat: Box;
  readonly lantern: Box;
}

/** Every hotspot, lowest priority first (later entries win where rectangles overlap). */
export function buildHotspots(moving: MovingBoxes): HotspotRect[] {
  return [
    spot(CabinHotspot.Window, CABIN_WINDOW),
    spot(CabinHotspot.Chart, { x: CHART.x - 2, y: CHART.y - 2, width: CHART.w + 4, height: CHART.h + 4 }),
    spot(CabinHotspot.RelicShelf, { x: RELIC_SHELF.x, y: RELIC_SHELF.y, width: RELIC_SHELF.w, height: RELIC_SHELF_H }),
    spot(CabinHotspot.MusicBox, { x: MUSIC_BOX.x - 4, y: MUSIC_BOX.y - 12, width: MUSIC_BOX.w + 8, height: MUSIC_BOX.h + 14 }),
    spot(CabinHotspot.Compass, { x: COMPASS.x - 10, y: COMPASS.y - 10, width: 22, height: 22 }),
    spot(CabinHotspot.Log, { x: LOG.x - 2, y: LOG.y - 2, width: LOG.w + 4, height: LOG.h + 6 }),
    spot(CabinHotspot.Bottle, { x: BOTTLE.x - 12, y: BOTTLE.neckTop - 2, width: 24, height: BOTTLE.baseY - BOTTLE.neckTop + 2 }),
    spot(CabinHotspot.Lantern, moving.lantern),
    spot(CabinHotspot.Cat, moving.cat),
    spot(CabinHotspot.Navigator, { x: NAVIGATOR_X - 22, y: CREW_TOP, width: 44, height: CREW_H }),
    spot(CabinHotspot.FirstMate, { x: FIRST_MATE_X - 20, y: CREW_TOP, width: 40, height: CREW_H }),
    spot(CabinHotspot.Cook, { x: COOK_X - 22, y: CREW_TOP, width: 46, height: CREW_H }),
    spot(CabinHotspot.Diver, { x: DIVER_X - 24, y: CREW_TOP - 4, width: 48, height: CREW_H + 4 }),
  ];
}

function spot(id: CabinHotspot, box: Box): HotspotRect {
  return { id, x: box.x, y: box.y, width: box.width, height: box.height };
}
