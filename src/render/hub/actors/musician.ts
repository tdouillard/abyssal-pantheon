// The busker: a squeezebox player on a barrel whose bellows breathe in and out while his lit notes float up.
import { CabinHotspot, HUB_ACTORS, HUB_LINES, type HubMood } from '../types';
import { CrewActor, Figure, TAU, box, breathing, cycle, disc, face, hand, limb, poly, tone, type Point } from './body';
import { BELLOWS, FELT, LEATHER, OUTLINE_COOL, SKIN_TAN, TROUSER, moodRamp } from './tones';

const SIZE = { width: 36, height: 34, centreX: 18 } as const;
const NOTE_COUNT = 3;
const NOTE_PERIOD = 2.6;
const NOTE_SHOW = 0.85;
const NOTE_RISE = 12;
const NOTE_DRIFT = -4;
/** Notes rise from the left of the hat, away from the diver standing to the right. */
const NOTE_BASE: Point = [12, 10];
const PLAY_SPEED = 2;
const BELLOW_PERIOD = 1.6;
const BELLOW_STEPS = 2;
const TAP_PERIOD = 0.8;
const HALF_BELLOWS = 6;
const NOTE_OUTLINE: readonly Point[] = [[-1, 0], [1, 0], [0, -1], [0, 1]];

/** What the busker does this frame: bellows width, tapping foot, breath, and the glyph positions. */
interface BuskerPose {
  readonly lift: number;
  readonly tap: number;
  readonly expand: number;
  readonly notes: readonly Point[];
}

function buskerPose(time: number, phase: number, reaction: number | null): BuskerPose {
  const speed = reaction === null ? 1 : PLAY_SPEED;
  const notes: Point[] = [];
  for (let k = 0; k < NOTE_COUNT; k++) {
    const p = cycle(time * speed, NOTE_PERIOD, phase + k / NOTE_COUNT);
    if (reaction === null && p >= NOTE_SHOW) continue;
    notes.push([NOTE_BASE[0] + Math.round(p * NOTE_DRIFT), NOTE_BASE[1] - Math.floor(p * NOTE_RISE)]);
  }
  return {
    lift: breathing(time),
    tap: Math.floor(cycle(time, TAP_PERIOD, phase) * 2),
    expand: Math.round(((1 - Math.cos(cycle(time, BELLOW_PERIOD, phase) * TAU)) / 2) * BELLOW_STEPS),
    notes,
  };
}

/** The busker actor, sitting on a barrel at the quay's edge. */
export function createMusician(phase: number): CrewActor<BuskerPose> {
  const spec = {
    id: CabinHotspot.MusicBox,
    anchorX: HUB_ACTORS.musician.x,
    bottomY: HUB_LINES.quayTop,
    centreX: SIZE.centreX,
    width: SIZE.width,
    height: SIZE.height,
  };
  return new CrewActor<BuskerPose>(spec, (time, reaction) => buskerPose(time, phase, reaction), buildBusker);
}

function buildBusker(mood: HubMood, pose: BuskerPose): Figure {
  const f = new Figure(SIZE.width, SIZE.height, OUTLINE_COOL);
  paintSeat(f, mood, pose);
  paintTorso(f, mood, pose);
  paintConcertina(f, mood, pose);
  paintFace(f, mood, pose);
  paintNotes(f, mood, pose.notes);
  return f;
}

function paintSeat(f: Figure, mood: HubMood, pose: BuskerPose): void {
  const wood = mood.palette.wood;
  const trouser = moodRamp(TROUSER, mood);
  f.part(wood, (c) => box(c, 10, 24, 17, 10))
    .part(wood, (c) => disc(c, 18, 24, 8, 2))
    .part(trouser, (c) => limb(c, 16, 25, 9, 26, 4))
    .part(trouser, (c) => limb(c, 9, 26, 9, 30, 3))
    .part(trouser, (c) => limb(c, 20, 25, 21, 30, 3))
    .part(LEATHER, (c) => {
      box(c, 7, 31, 5, 3);
      box(c, 19, 31, 5, 3);
    }, pose.tap)
    .detail((c) => {
      box(c, 10, 27, 17, 1, mood.palette.brass[1]);
      box(c, 10, 31, 17, 1, mood.palette.brass[1]);
    });
}

function paintTorso(f: Figure, mood: HubMood, pose: BuskerPose): void {
  const lift = pose.lift;
  const cloth = moodRamp(mood.palette.cloth, mood);
  const skin = moodRamp(SKIN_TAN, mood);
  f.part(cloth, (c) => poly(c, [[12, 14], [24, 14], [25, 25], [11, 25]]), lift)
    .part(skin, (c) => disc(c, 18, 9, 4, 4.5), lift)
    .part(FELT, (c) => {
      poly(c, [[14, 3], [22, 3], [23, 6], [13, 6]]);
      box(c, 11, 6, 15, 1);
    }, lift)
    .detail((c) => {
      box(c, 11, 6 - lift, 15, 1, tone(FELT, 0));
      box(c, 14, 9 - lift, 1, 2, tone(FELT, 0));
      box(c, 22, 9 - lift, 1, 2, tone(FELT, 0));
      box(c, 12, 24 - lift, 13, 1, tone(cloth, 3));
    });
}

function paintConcertina(f: Figure, mood: HubMood, pose: BuskerPose): void {
  const lift = pose.lift;
  const half = HALF_BELLOWS + pose.expand;
  const cloth = moodRamp(mood.palette.cloth, mood);
  const skin = moodRamp(SKIN_TAN, mood);
  const leftHand = 17 - half;
  const rightHand = 19 + half;
  f.part(cloth, (c) => {
    limb(c, 12, 16, leftHand, 20, 3);
    limb(c, 24, 16, rightHand, 20, 3);
  }, lift)
    .part(BELLOWS, (c) => box(c, 18 - half, 18, 2 * half, 6), lift)
    .part(mood.palette.wood, (c) => {
      box(c, 16 - half, 18, 2, 6);
      box(c, 18 + half, 18, 2, 6);
    }, lift)
    .part(skin, (c) => hand(c, leftHand, 20), lift)
    .part(skin, (c) => hand(c, rightHand, 20), lift);
  f.detail((c) => paintBellowPleats(c, mood, half, lift));
}

function paintBellowPleats(c: CanvasRenderingContext2D, mood: HubMood, half: number, lift: number): void {
  const brass = mood.palette.brass[2];
  for (let x = 19 - half; x < 18 + half; x += 2) box(c, x, 19 - lift, 1, 4, tone(BELLOWS, 0));
  box(c, 16 - half, 19 - lift, 1, 1, brass);
  box(c, 16 - half, 22 - lift, 1, 1, brass);
  box(c, 19 + half, 19 - lift, 1, 1, brass);
  box(c, 19 + half, 22 - lift, 1, 1, brass);
}

function paintFace(f: Figure, mood: HubMood, pose: BuskerPose): void {
  const skin = moodRamp(SKIN_TAN, mood);
  f.detail((c) => face(c, 18, 9, pose.lift, tone(FELT, 0), tone(skin, 0)));
}

/** A 4x4 eighth-note in lamp colour with a dark outline, so it reads over any backdrop. */
function drawNote(c: CanvasRenderingContext2D, x: number, y: number, colour: string): void {
  box(c, x, y + 2, 3, 2, colour);
  box(c, x + 2, y, 1, 4, colour);
  box(c, x + 3, y, 1, 2, colour);
}

function paintNotes(f: Figure, mood: HubMood, notes: readonly Point[]): void {
  const glyph = mood.palette.lamp[2];
  const dark = mood.palette.stone[0] ?? '#0b1418';
  f.detail((c) => {
    for (const [x, y] of notes) {
      for (const [dx, dy] of NOTE_OUTLINE) drawNote(c, x + dx, y + dy, dark);
      drawNote(c, x, y, glyph);
    }
  });
}
