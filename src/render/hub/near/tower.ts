// The cartographer's tower: a round stone tower with a slate spire and fish finial, a balcony with a brass telescope, hanging charts and a round lit window.
import { Mask } from '../kit';
import type { HubPalette } from '../types';
import { TOWER_WINDOW } from './layout';
import { masonry, slate } from './masonry';
import { discMask, discPath, line, paperRamp, plotDisc, polyMask, rect, rectMask, solid, tone, type Ctx } from './paint';

const SEED = 230;
const BODY = { x: 34, y: 112, w: 45, h: 102 } as const;
const PLINTH = { x: 30, y: 206, w: 53, h: 8 } as const;
const SPIRE_APEX_Y = 83;
const SPIRE_BASE_Y = 112;
const SPIRE_X0 = 30;
const SPIRE_X1 = 82;
const DECK_Y = 144;
const DECK_X = 28;
const DECK_W = 57;
const RAIL_TOP = 137;
const POST_STEP = 4;
const DOOR_X = 50;
const DOOR_W = 13;
const DOOR_TOP = 199;
const DOOR_DEPTH = 8;
const DOOR_CENTRE_Y = 206;
const CHART_L = 37;
const CHART_R = 68;
const CHART_Y = 152;
const CHART_W = 6;
const CHART_H = 8;

/** Paints the cartographer's tower: body, spire, balcony, telescope, charts, window and door. */
export function paintTower(ctx: Ctx, p: HubPalette, storm: boolean): void {
  const body = rectMask(BODY.x, BODY.y, BODY.w, BODY.h);
  masonry(ctx, body, p.stone, SEED);
  masonry(ctx, rectMask(PLINTH.x, PLINTH.y, PLINTH.w, PLINTH.h), p.stone, SEED + 1);
  const spire = polyMask([
    [SPIRE_X0, SPIRE_BASE_Y],
    [56, SPIRE_APEX_Y],
    [SPIRE_X1, SPIRE_BASE_Y],
  ]);
  slate(ctx, spire, p.roof, p.moss, SEED + 2, storm);
  finial(ctx, p);
  balcony(ctx, p);
  chartsOnRope(ctx, p);
  roundWindow(ctx, p);
  slitWindows(ctx, p);
  door(ctx, p);
}

/** A brass fish on the spire's point. */
function finial(ctx: Ctx, p: HubPalette): void {
  const body = polyMask([
    [53, 81],
    [56, 79],
    [59, 81],
    [56, 82.5],
  ]);
  const tail = polyMask([
    [59, 81],
    [62, 79],
    [62, 83],
  ]);
  solid(ctx, body, p.brass, SEED + 3);
  solid(ctx, tail, p.brass, SEED + 4);
}

/** The balcony deck, its brackets and a railing with posts. */
function balcony(ctx: Ctx, p: HubPalette): void {
  rect(ctx, DECK_X, DECK_Y, DECK_W, 1, tone(p.wood, 3));
  rect(ctx, DECK_X, DECK_Y + 1, DECK_W, 1, tone(p.wood, 2));
  rect(ctx, DECK_X, DECK_Y + 2, DECK_W, 1, tone(p.wood, 0));
  for (const bx of [34, 74]) line(ctx, bx, DECK_Y + 3, bx + 4, DECK_Y + 6, tone(p.wood, 1));
  rect(ctx, DECK_X, RAIL_TOP, DECK_W, 1, tone(p.wood, 3));
  rect(ctx, DECK_X, RAIL_TOP + 4, DECK_W, 1, tone(p.wood, 2));
  for (let x = DECK_X; x < DECK_X + DECK_W; x += POST_STEP) rect(ctx, x, RAIL_TOP + 1, 1, DECK_Y - RAIL_TOP - 1, tone(p.wood, 1));
  line(ctx, 66, DECK_Y - 4, 79, RAIL_TOP - 5, tone(p.brass, 1));
  line(ctx, 66, DECK_Y - 3, 79, RAIL_TOP - 4, tone(p.brass, 0));
  rect(ctx, 79, RAIL_TOP - 6, 2, 2, tone(p.brass, 2));
}

/** Two charts hung from the balcony on short ropes. */
function chartsOnRope(ctx: Ctx, p: HubPalette): void {
  const paper = paperRamp(p);
  for (const x of [CHART_L, CHART_R]) {
    const ropeX = x + 2;
    rect(ctx, ropeX, DECK_Y + 3, 1, CHART_Y - DECK_Y - 3, tone(p.wood, 0));
    rect(ctx, x, CHART_Y, CHART_W, CHART_H, tone(paper, 1));
    rect(ctx, x, CHART_Y, 1, CHART_H, tone(paper, 0));
    rect(ctx, x + CHART_W - 1, CHART_Y, 1, CHART_H, tone(paper, 0));
    rect(ctx, x + 1, CHART_Y + 2, 4, 1, tone(paper, 0));
    rect(ctx, x + 1, CHART_Y + 4, 3, 1, tone(paper, 2));
    rect(ctx, x + 1, CHART_Y + 6, 2, 1, tone(p.brass, 1));
  }
}

/** The round glowing window with mullions, set in a wooden ring. */
function roundWindow(ctx: Ctx, p: HubPalette): void {
  const { x, y, r } = TOWER_WINDOW;
  solid(ctx, discMask(x, y, r + 1), p.wood, SEED + 5);
  plotDisc(ctx, x, y, r - 1, tone(p.lamp, 1));
  plotDisc(ctx, x, y, 3, tone(p.lamp, 2));
  line(ctx, x, y - r + 2, x, y + r - 2, tone(p.wood, 0));
  line(ctx, x - r + 2, y, x + r - 2, y, tone(p.wood, 0));
}

/** Two narrow slit windows: one lit warm, one dim. */
function slitWindows(ctx: Ctx, p: HubPalette): void {
  rect(ctx, 55, 158, 2, 9, tone(p.lamp, 1));
  rect(ctx, 56, 160, 1, 5, tone(p.lamp, 2));
  rect(ctx, 55, 186, 2, 7, tone(p.lamp, 0));
}

/** The arched wooden door at the tower's foot, with iron bands and a brass handle. */
function door(ctx: Ctx, p: HubPalette): void {
  const mask = Mask.draw(DOOR_X - 1, DOOR_TOP, DOOR_W + 2, DOOR_DEPTH + (DOOR_CENTRE_Y - DOOR_TOP) + 1, (c) => {
    c.fillRect(DOOR_X, DOOR_CENTRE_Y, DOOR_W, DOOR_DEPTH);
    discPath(c, DOOR_X + DOOR_W / 2, DOOR_CENTRE_Y, DOOR_W / 2);
  });
  solid(ctx, mask, p.wood, SEED + 6);
  mask.each((x, y) => {
    if ((x - DOOR_X) % 3 === 0) rect(ctx, x, y, 1, 1, tone(p.wood, 0));
    if (y === DOOR_CENTRE_Y - 3 || y === DOOR_CENTRE_Y + 4) rect(ctx, x, y, 1, 1, tone(p.brass, 1));
  });
  rect(ctx, DOOR_X + 8, DOOR_CENTRE_Y + 2, 1, 1, tone(p.brass, 2));
}
