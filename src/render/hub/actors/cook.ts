// The cook: a round cook in a plum shirt and white apron, stirring a cauldron hung from a tripod over the campfire.
import { ditherGlow } from '../kit';
import { CabinHotspot, HUB_ACTORS, HUB_LINES, type HubMood } from '../types';
import { CrewActor, Figure, TAU, WAVE_TURNS, box, breathing, cycle, disc, face, hand, limb, poly, tone, type Point } from './body';
import { IRON, LEATHER, LINEN, OUTLINE_WARM, SKIN_TAN, TROUSER, moodRamp } from './tones';

/** The sprite starts at the campfire's left edge (x 268), so the cauldron hangs over the fire. */
const SIZE = { width: 60, height: 34, centreX: 32 } as const;
const STIR_PERIOD = 2.2;
const STIR_STEPS = 8;
const STEAM_PERIOD = 3;
const STEAM_STEPS = 8;
const PUFFS = 4;
const PUFF_RADIUS = 3;
const BUBBLE_PERIOD = 1.1;
const APEX: Point = [8, 12];
const BACK_IRON = [IRON[0] ?? '#000000', IRON[0] ?? '#000000', IRON[0] ?? '#000000', IRON[1] ?? '#000000'];
const POT: Point = [8, 20];
const STIR_HOME: Point = [12, 23];

/** What the cook does this frame: stirring step, steam phase, bubble phase, breath and wave swing. */
interface CookPose {
  readonly stir: number;
  readonly steam: number;
  readonly bubble: number;
  readonly raised: boolean;
  readonly swing: number;
  readonly lift: number;
}

function cookPose(time: number, phase: number, reaction: number | null): CookPose {
  const raised = reaction !== null;
  return {
    stir: raised ? 0 : Math.floor(cycle(time, STIR_PERIOD, phase) * STIR_STEPS),
    steam: Math.floor(cycle(time, STEAM_PERIOD, phase) * STEAM_STEPS),
    bubble: Math.floor(cycle(time, BUBBLE_PERIOD, phase) * 2),
    raised,
    swing: reaction === null ? 0 : Math.round(Math.sin(reaction * TAU * WAVE_TURNS)),
    lift: breathing(time),
  };
}

/** The cook actor, standing with the fire at his left and the cauldron above it. */
export function createCook(phase: number): CrewActor<CookPose> {
  const spec = {
    id: CabinHotspot.Cook,
    anchorX: HUB_ACTORS.cook.x,
    bottomY: HUB_LINES.quayTop,
    centreX: SIZE.centreX,
    width: SIZE.width,
    height: SIZE.height,
  };
  return new CrewActor<CookPose>(spec, (time, reaction) => cookPose(time, phase, reaction), buildCook);
}

function buildCook(mood: HubMood, pose: CookPose): Figure {
  const f = new Figure(SIZE.width, SIZE.height, OUTLINE_WARM);
  paintTripod(f);
  paintCauldron(f, mood, pose);
  paintBody(f, mood, pose);
  paintArms(f, mood, pose);
  paintFace(f, mood, pose);
  f.rim(-1, mood.palette.lamp[1]);
  paintSteam(f, pose);
  return f;
}

/** Three iron legs meeting at the apex; the back leg is darker and drawn first. */
function paintTripod(f: Figure): void {
  f.part(BACK_IRON, (c) => limb(c, APEX[0], APEX[1], APEX[0], 33, 2))
    .part(IRON, (c) => {
      limb(c, APEX[0], APEX[1], 0, 33, 2);
      limb(c, APEX[0], APEX[1], 16, 33, 2);
    })
    .part(IRON, (c) => limb(c, APEX[0], APEX[1] + 1, APEX[0], POT[1] - 4, 1));
}

function paintCauldron(f: Figure, mood: HubMood, pose: CookPose): void {
  const stew = mood.palette.moss[1];
  const lamp = mood.palette.lamp;
  f.part(IRON, (c) => disc(c, POT[0], POT[1], 6, 4))
    .detail((c) => {
      box(c, POT[0] - 4, POT[1] - 3, 9, 1, stew);
      box(c, POT[0] - 3, POT[1] - 4, 7, 1, lamp[1]);
      box(c, 5 + pose.bubble, POT[1] - 3, 1, 1, lamp[2]);
      box(c, 10 - pose.bubble, POT[1] - 2, 1, 1, lamp[2]);
    });
}

/** Soft dithered steam puffs rising from the cauldron, each thinning as it climbs. */
function paintSteam(f: Figure, pose: CookPose): void {
  const ramp = [tone(LINEN, 0), tone(LINEN, 1), tone(LINEN, 2)] as const;
  f.detail((c) => {
    for (let k = 0; k < PUFFS; k++) {
      const level = (pose.steam + k * 2) % STEAM_STEPS;
      const fade = 1 - level / STEAM_STEPS;
      ditherGlow(c, APEX[0] + (k % 2) - 0.5, 9 - level * 1.2, PUFF_RADIUS * (0.6 + fade * 0.4), ramp, fade);
    }
  });
}

function paintBody(f: Figure, mood: HubMood, pose: CookPose): void {
  const lift = pose.lift;
  const skin = moodRamp(SKIN_TAN, mood);
  const shirt = moodRamp(mood.palette.cloth, mood);
  const trouser = moodRamp(TROUSER, mood);
  f.part(trouser, (c) => {
    limb(c, 29, 27, 28, 31, 4);
    limb(c, 36, 27, 37, 31, 4);
  })
    .part(LEATHER, (c) => {
      box(c, 26, 31, 5, 3);
      box(c, 35, 31, 5, 3);
    })
    .part(shirt, (c) => disc(c, 32.5, 22, 9, 7), lift)
    .part(LINEN, (c) => poly(c, [[26, 20], [39, 20], [40, 30], [25, 30]]), lift)
    .part(skin, (c) => disc(c, 32.5, 12, 5, 5), lift)
    .part(LINEN, (c) => disc(c, 32.5, 4.5, 6, 4), lift)
    .part(LINEN, (c) => box(c, 27, 7, 11, 2), lift);
}

function stirHand(pose: CookPose): Point {
  const angle = (pose.stir * TAU) / STIR_STEPS;
  return [STIR_HOME[0] + Math.round(Math.cos(angle) * 2), STIR_HOME[1] + Math.round(Math.sin(angle))];
}

function paintArms(f: Figure, mood: HubMood, pose: CookPose): void {
  const shirt = moodRamp(mood.palette.cloth, mood);
  const skin = moodRamp(SKIN_TAN, mood);
  const [handX, handY] = stirHand(pose);
  const lift = pose.lift;
  f.part(shirt, (c) => {
    limb(c, 25, 20, 20, 25, 3);
    limb(c, 20, 25, handX, handY, 3);
  })
    .part(mood.palette.wood, (c) => limb(c, POT[0], POT[1] - 1, handX, handY - 1, 1))
    .part(skin, (c) => hand(c, handX, handY));
  if (pose.raised) {
    const top = 7 + pose.swing;
    f.part(shirt, (c) => {
      limb(c, 39, 19, 44, 13, 3);
      limb(c, 44, 13, 46, top + 2, 3);
    }, lift)
      .part(skin, (c) => hand(c, 46, top), lift)
      .part(mood.palette.wood, (c) => limb(c, 46, top, 48, top - 4, 1))
      .part(IRON, (c) => disc(c, 48, top - 5, 1, 1));
    return;
  }
  f.part(shirt, (c) => {
    limb(c, 39, 19, 41, 25, 3);
    limb(c, 41, 25, 40, 29, 3);
  }, lift).part(skin, (c) => hand(c, 40, 29), lift);
}

function paintFace(f: Figure, mood: HubMood, pose: CookPose): void {
  const lift = pose.lift;
  const skin = moodRamp(SKIN_TAN, mood);
  const coral = mood.palette.coral[1];
  f.detail((c) => {
    face(c, 32, 12, lift, tone(skin, 0), tone(skin, 0));
    box(c, 30, 14 - lift, 1, 1, coral);
    box(c, 35, 14 - lift, 1, 1, coral);
  });
}
