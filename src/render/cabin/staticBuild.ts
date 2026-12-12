// Paints the whole static cabin once (walls, decor, fixtures, desk, furniture) and makes the window opening transparent.
import { Pixels } from './pixels';
import { paintDeskClutter } from './deskClutter';
import { paintDeskFront } from './deskFront';
import { paintBottle, paintCompassBody, paintDeskTop, paintInkwell, paintLog, paintMusicBoxBody } from './staticDesk';
import { paintPot, paintSeaChest, paintStove } from './staticFurniture';
import { paintBarometer, paintChart, paintClock, paintPorthole, paintRelicShelf, paintRopeCoil } from './staticWallProps';
import { paintBeam, paintCurtains, paintFloor, paintPlanks, paintVignette } from './staticWalls';
import { paintWindowRim } from './staticWindow';
import { paintWallDecor } from './wallDecor';
import { CABIN_NATIVE } from './types';

/** The cabin picture without any animation; pixels under `holes` come out fully transparent. */
export function buildStaticLayer(holes: Uint8Array): Pixels {
  const px = Pixels.create(CABIN_NATIVE.width, CABIN_NATIVE.height);
  paintBeam(px);
  paintPlanks(px);
  paintFloor(px);
  paintCurtains(px);
  paintWallDecor(px);
  paintRelicShelf(px);
  paintChart(px);
  paintRopeCoil(px);
  paintBarometer(px);
  paintClock(px);
  paintPorthole(px);
  paintStove(px);
  paintPot(px);
  paintSeaChest(px);
  paintDeskTop(px);
  paintDeskFront(px);
  paintLog(px);
  paintInkwell(px);
  paintDeskClutter(px);
  paintCompassBody(px);
  paintMusicBoxBody(px);
  paintBottle(px);
  paintWindowRim(px);
  paintVignette(px);
  punchHoles(px, holes);
  return px;
}

function punchHoles(px: Pixels, holes: Uint8Array): void {
  for (let i = 0; i < holes.length; i++) {
    if (holes[i] === 1) px.clear(i % px.width, Math.floor(i / px.width));
  }
}
