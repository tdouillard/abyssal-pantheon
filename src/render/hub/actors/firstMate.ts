// The first mate: a broad sea-green oilskin, red bandana and harpoon on the shoulder; raises a fist when alarmed.
import { CabinHotspot, HUB_ACTORS, HUB_LINES, type HubMood } from '../types';
import { CrewActor, Figure, TAU, box, breathing, cycle, disc, face, hand, limb, poly, tone } from './body';
import { EYE, GREY, LEATHER, OILSKIN, OUTLINE_WARM, RED_HAIR, SKIN_TAN, TROUSER, moodRamp } from './tones';

const SIZE = { width: 36, height: 34, centreX: 18 } as const;
const LOOK_PERIOD = 7;
const SHIFT_PERIOD = 5;
const FLICKER_PERIOD = 0.9;
const FLICKER_STEPS = 3;

/** What the mate does this frame: fist raised, eyes turned, weight shifted, lantern flicker, breath. */
interface MatePose {
  readonly fist: boolean;
  readonly look: number;
  readonly shift: number;
  readonly lift: number;
  readonly flicker: number;
}

function matePose(time: number, phase: number, reaction: number | null): MatePose {
  return {
    fist: reaction !== null,
    look: Math.round(Math.sin((time * TAU) / LOOK_PERIOD + phase * TAU)),
    shift: Math.floor(cycle(time, SHIFT_PERIOD, phase) * 2),
    lift: breathing(time),
    flicker: Math.floor(cycle(time, FLICKER_PERIOD, phase) * FLICKER_STEPS),
  };
}

/** The first mate actor, standing on the quay at the bollard. */
export function createFirstMate(phase: number): CrewActor<MatePose> {
  const spec = {
    id: CabinHotspot.FirstMate,
    anchorX: HUB_ACTORS.firstMate.x,
    bottomY: HUB_LINES.quayTop,
    centreX: SIZE.centreX,
    width: SIZE.width,
    height: SIZE.height,
  };
  return new CrewActor<MatePose>(spec, (time, reaction) => matePose(time, phase, reaction), buildFirstMate);
}

function buildFirstMate(mood: HubMood, pose: MatePose): Figure {
  const f = new Figure(SIZE.width, SIZE.height, OUTLINE_WARM);
  paintBody(f, mood, pose);
  paintArms(f, mood, pose);
  paintFace(f, mood, pose);
  f.rim(1, mood.palette.lamp[1]);
  return f;
}

function paintBody(f: Figure, mood: HubMood, pose: MatePose): void {
  const lift = pose.lift;
  const coat = moodRamp(OILSKIN, mood);
  const skin = moodRamp(SKIN_TAN, mood);
  const bandana = moodRamp(mood.palette.cloth, mood);
  const trouser = moodRamp(TROUSER, mood);
  f.part(trouser, (c) => {
    limb(c, 14, 26, 12 - pose.shift, 31, 4);
    limb(c, 22, 26, 24 + pose.shift, 31, 4);
  })
    .part(LEATHER, (c) => {
      box(c, 9 - pose.shift, 31, 6, 3);
      box(c, 21 + pose.shift, 31, 6, 3);
    })
    .part(coat, (c) => poly(c, [[7, 13], [29, 13], [27, 26], [9, 26]]), lift)
    .part(LEATHER, (c) => box(c, 9, 22, 19, 1), lift)
    .part(skin, (c) => disc(c, 18, 8, 4.5, 4.5), lift)
    .part(bandana, (c) => {
      box(c, 13, 4, 11, 3);
      limb(c, 13, 5, 9, 8, 2);
    }, lift)
    .part(RED_HAIR, (c) => poly(c, [[14, 10], [22, 10], [20, 16], [16, 16]]), lift)
    .part(mood.palette.wood, (c) => limb(c, 9, 29, 3, 4, 2))
    .part(GREY, (c) => poly(c, [[2, 0], [5, 1], [4, 4], [1, 3]]));
}

function paintArms(f: Figure, mood: HubMood, pose: MatePose): void {
  const coat = moodRamp(OILSKIN, mood);
  const skin = moodRamp(SKIN_TAN, mood);
  const lift = pose.lift;
  f.part(coat, (c) => {
    limb(c, 8, 15, 6, 23, 5);
    limb(c, 6, 23, 7, 26, 4);
  }, lift).part(skin, (c) => hand(c, 6, 27), lift);
  if (pose.fist) {
    f.part(coat, (c) => {
      limb(c, 28, 15, 32, 11, 5);
      limb(c, 32, 11, 30, 6, 4);
    }, lift).part(skin, (c) => box(c, 29, 3, 3, 3), lift);
    return;
  }
  f.part(coat, (c) => {
    limb(c, 28, 15, 30, 23, 5);
    limb(c, 30, 23, 29, 26, 4);
  }, lift).part(skin, (c) => hand(c, 28, 27), lift);
}

function paintFace(f: Figure, mood: HubMood, pose: MatePose): void {
  const lift = pose.lift;
  const skin = moodRamp(SKIN_TAN, mood);
  const lamp = mood.palette.lamp;
  const flame = pose.flicker === 0 ? lamp[1] : lamp[2];
  const brass = mood.palette.brass;
  f.detail((c) => {
    face(c, 18 + pose.look, 8, lift, EYE, tone(skin, 0));
    box(c, 15, 7 - lift, 3, 1, tone(RED_HAIR, 1));
    box(c, 19, 7 - lift, 3, 1, tone(RED_HAIR, 1));
    box(c, 13, 7 - lift, 1, 2, tone(RED_HAIR, 2));
    box(c, 22, 7 - lift, 1, 2, tone(RED_HAIR, 2));
    box(c, 17, 22, 2, 1, brass[2]);
    box(c, 9, 21, 19, 1, tone(LEATHER, 2));
    box(c, 23, 22, 4, 5, brass[1]);
    box(c, 24, 24, 2, 2, flame);
    box(c, 24, 26, 2, 1, lamp[1]);
    box(c, 8, 25, 21, 1, tone(OILSKIN, 3));
  });
}
