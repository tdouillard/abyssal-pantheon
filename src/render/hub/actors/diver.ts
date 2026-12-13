// The diver: a brass deep-sea suit sitting on the quay edge with legs over the water, bubbling from the helmet valve and waving on call.
import { CabinHotspot, HUB_ACTORS, HUB_LINES, type HubMood } from '../types';
import { CrewActor, Figure, TAU, WAVE_TURNS, box, breathing, cycle, disc, limb, type Point } from './body';
import { IRON, OUTLINE_COOL } from './tones';

const SIZE = { width: 40, height: 38, centreX: 20 } as const;
/** Boots dangle a few pixels below the quay line, over the water. */
const BOTTOM_Y = HUB_LINES.quayTop + 4;
const BUBBLE_PERIOD = 2.4;
const BUBBLE_COUNT = 3;
const BUBBLE_RISE = 8;
const BUBBLE_DRIFT = 1;
const BUBBLE_BASE: Point = [15, 7];

/** What the diver does this frame: helmet tilt, waving arm, bubble positions, breath. */
interface DiverPose {
  readonly lift: number;
  readonly raised: boolean;
  readonly swing: number;
  readonly tilt: number;
  readonly bubbles: readonly Point[];
}

function diverPose(time: number, phase: number, reaction: number | null): DiverPose {
  const bubbles: Point[] = [];
  for (let k = 0; k < BUBBLE_COUNT; k++) {
    const p = cycle(time, BUBBLE_PERIOD, phase + k / BUBBLE_COUNT);
    bubbles.push([BUBBLE_BASE[0] + Math.round(Math.sin(p * TAU) * BUBBLE_DRIFT), BUBBLE_BASE[1] - Math.floor(p * BUBBLE_RISE)]);
  }
  const raised = reaction !== null;
  return {
    lift: breathing(time),
    raised,
    swing: reaction === null ? 0 : Math.round(Math.sin(reaction * TAU * WAVE_TURNS)),
    tilt: raised ? 1 : 0,
    bubbles,
  };
}

/** The diver actor, sitting on the quay edge with the boots dangling over the water. */
export function createDiver(phase: number): CrewActor<DiverPose> {
  const spec = {
    id: CabinHotspot.Diver,
    anchorX: HUB_ACTORS.diver.x,
    bottomY: BOTTOM_Y,
    centreX: SIZE.centreX,
    width: SIZE.width,
    height: SIZE.height,
  };
  return new CrewActor<DiverPose>(spec, (time, reaction) => diverPose(time, phase, reaction), buildDiver);
}

function buildDiver(mood: HubMood, pose: DiverPose): Figure {
  const f = new Figure(SIZE.width, SIZE.height, OUTLINE_COOL);
  const brass = mood.palette.brass;
  const glow = mood.palette.glow;
  f.part(IRON, (c) => {
    limb(c, 26, 9, 31, 6, 2);
    limb(c, 31, 6, 34, 2, 2);
    limb(c, 34, 2, 38, 0, 2);
  })
    .part(brass, (c) => {
      limb(c, 16, 30, 15, 37, 4);
      limb(c, 24, 30, 25, 37, 4);
    })
    .part(IRON, (c) => {
      box(c, 12, 35, 7, 3);
      box(c, 22, 35, 7, 3);
    });
  paintTorso(f, mood, pose);
  paintArms(f, mood, pose);
  paintHelmet(f, mood, pose);
  f.detail((c) => {
    for (const [x, y] of pose.bubbles) box(c, x, y, 1, 1, glow[2]);
  });
  return f;
}

function paintTorso(f: Figure, mood: HubMood, pose: DiverPose): void {
  const lift = pose.lift;
  f.part(mood.palette.brass, (c) => disc(c, 20, 27, 8, 6.5), lift).part(IRON, (c) => box(c, 15, 22, 11, 3), lift);
}

function paintArms(f: Figure, mood: HubMood, pose: DiverPose): void {
  const brass = mood.palette.brass;
  const lift = pose.lift;
  f.part(brass, (c) => limb(c, 12, 22, 10, 28, 4), lift).part(IRON, (c) => disc(c, 11, 31, 2, 2), lift);
  if (pose.raised) {
    const hand = 10 + pose.swing;
    f.part(brass, (c) => {
      limb(c, 28, 22, 33, 17, 4);
      limb(c, 33, 17, 35, hand + 1, 4);
    }, lift).part(IRON, (c) => disc(c, 35, hand, 2, 2), lift);
    return;
  }
  f.part(brass, (c) => limb(c, 28, 22, 30, 28, 4), lift).part(IRON, (c) => disc(c, 30, 31, 2, 2), lift);
}

function paintHelmet(f: Figure, mood: HubMood, pose: DiverPose): void {
  const lift = pose.lift;
  const tilt = pose.tilt;
  const glow = mood.palette.glow;
  const brass = mood.palette.brass;
  f.part(brass, (c) => disc(c, 20 + tilt, 14, 6, 6.5))
    .part(IRON, (c) => box(c, 13, 9, 2, 2))
    .part(glow, (c) => disc(c, 20 + tilt, 15, 4, 4))
    .part(IRON, (c) => box(c, 14, 21, 13, 2), lift);
  f.detail((c) => {
    box(c, 18 + tilt, 13, 1, 1, glow[2]);
    box(c, 14 + tilt, 12, 1, 1, brass[2]);
    box(c, 26 + tilt, 12, 1, 1, brass[2]);
  });
}
