// The navigator: an elderly cartographer in a navy coat who raises a brass spyglass to scan the horizon and waves when called.
import { CabinHotspot, HUB_ACTORS, HUB_LINES, type HubMood } from '../types';
import { CrewActor, Figure, TAU, WAVE_TURNS, blinking, box, breathing, cycle, disc, face, hand, limb, poly, tone } from './body';
import { EYE, GREY, HAT, LEATHER, NAVY, OUTLINE_COOL, SKIN_FAIR, TROUSER, moodRamp } from './tones';

const SIZE = { width: 36, height: 34, centreX: 18 } as const;
const SCAN_PERIOD = 6;
const SCAN_FROM = 0.6;
const SCAN_TO = 0.9;
const SWEEP_SPEED = 5;

type ArmPose = 'hang' | 'eye' | 'wave';

/** What the navigator does this frame: arm position, spyglass sweep, breath, blink and the wave swing. */
interface NavPose {
  readonly arm: ArmPose;
  readonly sway: number;
  readonly lift: number;
  readonly blink: boolean;
  readonly swing: number;
}

function navPose(time: number, phase: number, reaction: number | null): NavPose {
  const scan = cycle(time, SCAN_PERIOD, phase);
  let arm: ArmPose = 'hang';
  if (reaction !== null) arm = 'wave';
  else if (scan > SCAN_FROM && scan < SCAN_TO) arm = 'eye';
  return {
    arm,
    sway: arm === 'eye' ? Math.round(Math.sin(time * SWEEP_SPEED)) : 0,
    lift: breathing(time),
    blink: blinking(time, phase),
    swing: reaction === null ? 0 : Math.round(Math.sin(reaction * TAU * WAVE_TURNS)),
  };
}

/** The navigator actor, standing at his post on the quay. */
export function createNavigator(phase: number): CrewActor<NavPose> {
  const spec = {
    id: CabinHotspot.Navigator,
    anchorX: HUB_ACTORS.navigator.x,
    bottomY: HUB_LINES.quayTop,
    centreX: SIZE.centreX,
    width: SIZE.width,
    height: SIZE.height,
  };
  return new CrewActor<NavPose>(spec, (time, reaction) => navPose(time, phase, reaction), buildNavigator);
}

function buildNavigator(mood: HubMood, pose: NavPose): Figure {
  const f = new Figure(SIZE.width, SIZE.height, OUTLINE_COOL);
  paintBody(f, mood, pose.lift);
  paintArms(f, mood, pose);
  paintFace(f, mood, pose);
  return f;
}

function paintBody(f: Figure, mood: HubMood, lift: number): void {
  const coat = moodRamp(NAVY, mood);
  const skin = moodRamp(SKIN_FAIR, mood);
  const trouser = moodRamp(TROUSER, mood);
  f.part(trouser, (c) => {
    limb(c, 15, 26, 14, 31, 3);
    limb(c, 21, 26, 22, 31, 3);
  })
    .part(LEATHER, (c) => {
      box(c, 12, 31, 5, 3);
      box(c, 19, 31, 5, 3);
    })
    .part(coat, (c) => poly(c, [[12, 13], [24, 13], [25, 27], [11, 27]]), lift)
    .part(coat, (c) => poly(c, [[11, 26], [25, 26], [26, 29], [10, 29]]), lift)
    .part(skin, (c) => disc(c, 18, 8, 4, 4.5), lift)
    .part(GREY, (c) => {
      box(c, 16, 11, 5, 2);
      box(c, 17, 13, 3, 1);
    }, lift)
    .part(HAT, (c) => {
      box(c, 8, 4, 20, 2);
      poly(c, [[12, 4], [24, 4], [22, 0], [14, 0]]);
    }, lift)
    .part(GREY, (c) => limb(c, 14, 11, 12, 21, 2), lift);
}

function paintArms(f: Figure, mood: HubMood, pose: NavPose): void {
  const coat = moodRamp(NAVY, mood);
  const skin = moodRamp(SKIN_FAIR, mood);
  const brass = mood.palette.brass;
  const lift = pose.lift;
  f.part(coat, (c) => {
    limb(c, 12, 15, 10, 22, 4);
    limb(c, 10, 22, 11, 25, 3);
  }, lift).part(skin, (c) => hand(c, 10, 26), lift);
  paintRightArm(f, coat, skin, brass, pose);
}

function paintRightArm(f: Figure, coat: readonly string[], skin: readonly string[], brass: readonly string[], pose: NavPose): void {
  const lift = pose.lift;
  if (pose.arm === 'wave') {
    const top = 3 + pose.swing;
    f.part(coat, (c) => {
      limb(c, 24, 15, 29, 10, 4);
      limb(c, 29, 10, 31, top + 4, 3);
    }, lift).part(skin, (c) => hand(c, 30, top), lift);
    return;
  }
  if (pose.arm === 'eye') {
    f.part(coat, (c) => {
      limb(c, 24, 15, 27, 11, 3);
      limb(c, 27, 11, 23, 7, 3);
    }, lift)
      .part(skin, (c) => hand(c, 22, 6), lift)
      .part(brass, (c) => limb(c, 23, 7, 11 + pose.sway, 6, 2), lift);
    return;
  }
  f.part(coat, (c) => {
    limb(c, 24, 15, 26, 22, 4);
    limb(c, 26, 22, 25, 26, 3);
  }, lift)
    .part(skin, (c) => hand(c, 24, 26), lift)
    .part(brass, (c) => limb(c, 25, 27, 29, 32, 2));
}

function paintFace(f: Figure, mood: HubMood, pose: NavPose): void {
  const lift = pose.lift;
  const skin = moodRamp(SKIN_FAIR, mood);
  const brass = mood.palette.brass;
  f.detail((c) => {
    if (pose.blink) box(c, 15, 8 - lift, 2, 1, EYE);
    else face(c, 18, 8, lift, EYE, tone(skin, 1));
    box(c, 15, 7 - lift, 3, 1, tone(GREY, 1));
    box(c, 19, 7 - lift, 3, 1, tone(GREY, 1));
    box(c, 17, 12 - lift, 3, 1, tone(skin, 0));
    box(c, 18, 18 - lift, 1, 1, brass[2]);
    box(c, 18, 22 - lift, 1, 1, brass[2]);
    box(c, 17, 22 - lift, 1, 1, brass[1]);
    box(c, 11, 22, 15, 1, brass[1]);
    box(c, 17, 22, 2, 1, brass[2]);
    box(c, 10, 30, 17, 1, tone(moodRamp(NAVY, mood), 3));
    box(c, 21, 3 - lift, 1, 1, brass[2]);
    if (pose.arm === 'eye') box(c, 10 + pose.sway, 6, 1, 1, EYE);
  });
}
