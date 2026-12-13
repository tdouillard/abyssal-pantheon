// The ship's cat, Barnacle: a black cat with amber eyes who blinks, flicks her tail, and arches and yawns when stretching.
import { CabinHotspot, HUB_ACTORS, type HubMood } from '../types';
import { CrewActor, Figure, TAU, blinking, box, disc, limb, poly } from './body';
import { EYE, FUR, OUTLINE_COOL } from './tones';

const SIZE = { width: 22, height: 14, centreX: 10 } as const;
const TAIL_PERIOD = 2.4;
const YAWN_FROM = 0.3;
const YAWN_TO = 0.7;
const MOUTH = '#4a1a26';

/** What the cat does this frame: blink, arch and yawn during a stretch, and the tail's sway. */
interface CatPose {
  readonly blink: boolean;
  readonly arch: number;
  readonly tail: number;
  readonly yawn: boolean;
}

function catPose(time: number, phase: number, reaction: number | null): CatPose {
  const stretch = reaction ?? 0;
  return {
    blink: blinking(time, phase),
    arch: reaction === null ? 0 : 1,
    tail: Math.round(Math.sin((time * TAU) / TAIL_PERIOD + phase * TAU)),
    yawn: reaction !== null && stretch > YAWN_FROM && stretch < YAWN_TO,
  };
}

/** The cat actor, sitting on the crates; her feet rest on the crate tops. */
export function createCat(phase: number): CrewActor<CatPose> {
  const spec = {
    id: CabinHotspot.Cat,
    anchorX: HUB_ACTORS.cat.x,
    bottomY: HUB_ACTORS.cat.y,
    centreX: SIZE.centreX,
    width: SIZE.width,
    height: SIZE.height,
  };
  return new CrewActor<CatPose>(spec, (time, reaction) => catPose(time, phase, reaction), buildCat);
}

function buildCat(mood: HubMood, pose: CatPose): Figure {
  const f = new Figure(SIZE.width, SIZE.height, OUTLINE_COOL);
  const up = pose.arch;
  const eyes = mood.palette.lamp[1];
  f.part(FUR, (c) => {
    limb(c, 14, 12, 18, 8 - up, 2);
    limb(c, 18, 8 - up, 17 + pose.tail, 3 - up, 2);
  })
    .part(FUR, (c) => disc(c, 9.5, 9 - up, 5, 4.5))
    .part(FUR, (c) => disc(c, 12, 10, 3, 3))
    .part(FUR, (c) => disc(c, 6.5, 4 - up, 3.5, 3))
    .part(FUR, (c) => {
      poly(c, [[3, 3 - up], [4, 0 - up], [6, 2 - up]]);
      poly(c, [[7, 2 - up], [9, 0 - up], [10, 3 - up]]);
    })
    .part(FUR, (c) => {
      box(c, 5, 12, 2, 2);
      box(c, 9, 12, 2, 2);
    });
  f.detail((c) => {
    if (pose.blink) {
      box(c, 5, 4 - up, 2, 1, EYE);
      box(c, 8, 4 - up, 2, 1, EYE);
    } else {
      box(c, 5, 4 - up, 1, 1, eyes);
      box(c, 8, 4 - up, 1, 1, eyes);
    }
    if (pose.yawn) box(c, 6, 6 - up, 2, 1, MOUTH);
  });
  return f;
}
