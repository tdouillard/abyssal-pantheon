// Per-frame life of the far layers: twinkling stars, lit beacons with sweeping beams, statue eye glints, weather.
import { mixHex } from '../../../utils/color';
import { dot, ditherGlow } from '../kit';
import { CabinHotspot, HUB_PIECES, HubMoodId, type HubMood, type HubPalette, type ReactionView } from '../types';
import { EYES, lanternOf, type Point } from './geometry';
import { drawBolt, drawMotes } from './weather';

const TWINKLE: readonly Point[] = [
  { x: 24, y: 28 },
  { x: 96, y: 12 },
  { x: 150, y: 54 },
  { x: 300, y: 18 },
  { x: 356, y: 40 },
  { x: 418, y: 10 },
  { x: 560, y: 28 },
  { x: 604, y: 66 },
];
const TWINKLE_BASE_PERIOD = 2.2;
const TWINKLE_STEP = 0.6;
const TWINKLE_ON = 0.6;
const BEAM_SPEED = 0.9;
const BEAM_PHASE = 2.1;
const BEAM_SHORT = 24;
const BEAM_LONG = 40;
const BEAM_CORE = 12;
const LAMP_RADIUS = 6;
const LAMP_FLARE = 12;
const FLICKER_RATE = 9;
const FLICKER_PHASE = 1.7;
const EYE_RADIUS = 4;
const EYE_PULSE_RATE = 1.1;
const EYE_PULSE_BASE = 0.2;
const EYE_PULSE_AMP = 0.15;
const EYE_BLEND_LOW = 0.4;
const EYE_BLEND_HIGH = 0.8;

/** Eight stars that switch on and off at different periods. */
function drawTwinkles(ctx: CanvasRenderingContext2D, pal: HubPalette, time: number): void {
  TWINKLE.forEach((star, i) => {
    const period = TWINKLE_BASE_PERIOD + (i % 4) * TWINKLE_STEP;
    const phase = (time / period + i * 0.37) % 1;
    if (phase < TWINKLE_ON) dot(ctx, star.x, star.y, pal.stars);
  });
}

function drawBeacon(ctx: CanvasRenderingContext2D, index: number, pal: HubPalette, time: number, flare: boolean): void {
  const beacon = HUB_PIECES.beacons[index];
  if (!beacon) return;
  const lamp = lanternOf(beacon);
  const flicker = 0.85 + 0.15 * Math.sin(time * FLICKER_RATE + index * FLICKER_PHASE);
  ditherGlow(ctx, lamp.x, lamp.y, flare ? LAMP_FLARE : LAMP_RADIUS, pal.lamp, flare ? 1 : flicker);
  dot(ctx, lamp.x, lamp.y, pal.lamp[2]);
  const angle = time * BEAM_SPEED + index * BEAM_PHASE;
  const reach = flare ? BEAM_LONG : BEAM_SHORT;
  for (let s = 4; s <= reach; s += 2) {
    dot(ctx, lamp.x + Math.cos(angle) * s, lamp.y + Math.sin(angle) * s, s < BEAM_CORE ? pal.lamp[1] : pal.lamp[0]);
  }
}

function drawBeacons(ctx: CanvasRenderingContext2D, mood: HubMood, time: number, flare: boolean): void {
  const lit = Math.min(mood.beacons, HUB_PIECES.beacons.length);
  for (let i = 0; i < lit; i++) drawBeacon(ctx, i, mood.palette, time, flare);
}

/** One colossal eye: a dithered glow while its reaction runs, otherwise a slow faint pulse. */
function drawEye(ctx: CanvasRenderingContext2D, eye: Point, pal: HubPalette, time: number, progress: number | null, index: number): void {
  if (progress !== null) {
    const body = pal.colossus[1];
    const ramp = [mixHex(body, pal.colossusEye, EYE_BLEND_LOW), mixHex(body, pal.colossusEye, EYE_BLEND_HIGH), pal.colossusEye] as const;
    ditherGlow(ctx, eye.x, eye.y, EYE_RADIUS, ramp, 0.6 + 0.4 * progress);
    return;
  }
  const blend = EYE_PULSE_BASE + EYE_PULSE_AMP * (0.5 + 0.5 * Math.sin(time * EYE_PULSE_RATE + index));
  dot(ctx, eye.x, eye.y, mixHex(pal.colossus[1], pal.colossusEye, blend));
}

/** Eyes of the king, the siren and the serpent, each lit by its own hotspot reaction. */
function drawEyes(ctx: CanvasRenderingContext2D, pal: HubPalette, time: number, react: ReactionView): void {
  const pairs: ReadonlyArray<readonly [Point, CabinHotspot]> = [
    [EYES.kingLeft, CabinHotspot.StatueKing],
    [EYES.kingRight, CabinHotspot.StatueKing],
    [EYES.sirenLeft, CabinHotspot.StatueSiren],
    [EYES.sirenRight, CabinHotspot.StatueSiren],
    [EYES.serpent, CabinHotspot.Serpent],
  ];
  pairs.forEach(([eye, id], i) => drawEye(ctx, eye, pal, time, react(id), i));
}

/** Per-frame far life. Cheap by design: a few pixels and small glows, no pixel reads. */
export function drawFarLife(ctx: CanvasRenderingContext2D, mood: HubMood, time: number, react: ReactionView): void {
  drawTwinkles(ctx, mood.palette, time);
  drawBeacons(ctx, mood, time, react(CabinHotspot.Lantern) !== null);
  drawEyes(ctx, mood.palette, time, react);
  if (mood.id === HubMoodId.Storm) drawBolt(ctx, mood.palette, time);
  if (mood.id === HubMoodId.Abyss) drawMotes(ctx, mood.palette, time);
}
