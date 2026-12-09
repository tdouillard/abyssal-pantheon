import { describe, expect, it } from 'vitest';
import { beginRound } from '../../src/core/run/rounds';
import { isBossRound, totalRounds } from '../../src/core/run/route';
import type { Run } from '../../src/core/run/run';
import { AnchorKind, type StoryDef } from '../../src/core/content/story';
import { Phase, FailReason, type HeadingOffer, type HeadingOption, type RunState } from '../../src/core/run/state';
import { runSchema } from '../../src/platform/schemas';
import { content, planRun } from '../helpers';

const SEEDS = [1, 2, 3, 4, 5];
/** Stage 1, round 5 (index 4): a four-world pool, so every leg has real choices. */
const MIDDLE_LEG = 4;

/** Plays the round at `index` open, as if the previous round had just ended. */
function openRound(run: Run, index: number): HeadingOffer | null {
  run.state.roundIndex = index;
  beginRound(run.state, content);
  return run.state.heading;
}

function openedOffer(seed: number): { run: Run; offer: HeadingOffer } {
  const run = planRun(seed);
  const offer = openRound(run, MIDDLE_LEG);
  if (!offer) throw new Error(`no heading at seed ${seed}`);
  return { run, offer };
}

function sameOption(a: HeadingOption, b: HeadingOption): boolean {
  return a.worldId === b.worldId && a.waveIds.join(',') === b.waveIds.join(',');
}

describe('headings', () => {
  it('offers a choice on a leg start and not on the round after it', () => {
    const run = planRun(7);
    expect(openRound(run, MIDDLE_LEG)).not.toBeNull();
    expect(openRound(run, MIDDLE_LEG + 1)).toBeNull();
  });

  it('keeps option 0 equal to the planned course', () => {
    const { run, offer } = openedOffer(7);
    const [first] = offer.options;
    expect(first?.worldId).toBe(run.state.route[offer.legRounds[0] ?? -1]);
    expect(first?.waveIds).toEqual(offer.legRounds.map((round) => run.state.waves[round]));
    expect(first?.uncharted).toBe(false);
  });

  it('offers unique options within the configured maximum', () => {
    for (const seed of SEEDS) {
      const { offer } = openedOffer(seed);
      expect(offer.options.length).toBeGreaterThanOrEqual(2);
      expect(offer.options.length).toBeLessThanOrEqual(3);
      offer.options.forEach((a, i) => offer.options.slice(i + 1).forEach((b) => expect(sameOption(a, b)).toBe(false)));
    }
  });

  it('never puts a boss round or a segment change inside one leg', () => {
    for (const seed of SEEDS) {
      const run = planRun(seed);
      for (let index = 0; index < totalRounds(content); index++) {
        const offer = openRound(run, index);
        if (!offer) continue;
        const worlds = new Set(offer.legRounds.map((round) => run.state.route[round]));
        expect(worlds.size).toBe(1);
        for (const round of offer.legRounds) expect(isBossRound(run.state, content, round)).toBe(false);
      }
    }
  });

  it('chooseHeading rewrites route and waves for the leg rounds only', () => {
    const { run, offer } = openedOffer(7);
    const before = { route: [...run.state.route], waves: [...run.state.waves] };
    const option = offer.options[1];
    expect(run.chooseHeading(1).ok).toBe(true);
    offer.legRounds.forEach((round, k) => {
      expect(run.state.route[round]).toBe(option?.worldId);
      expect(run.state.waves[round]).toBe(option?.waveIds[k]);
    });
    before.route.forEach((world, round) => {
      if (!offer.legRounds.includes(round)) expect(run.state.route[round]).toBe(world);
    });
    expect(run.state.heading).toBeNull();
  });

  it('a bad index fails without touching the route', () => {
    const { run } = openedOffer(7);
    const route = [...run.state.route];
    expect(run.chooseHeading(99)).toEqual({ ok: false, reason: FailReason.Invalid });
    expect(run.chooseHeading(-1)).toEqual({ ok: false, reason: FailReason.Invalid });
    expect(run.state.route).toEqual(route);
    expect(run.state.heading).not.toBeNull();
  });

  it('startCombat sails the planned course when the heading is still open', () => {
    const { run } = openedOffer(7);
    const route = [...run.state.route];
    const waves = [...run.state.waves];
    expect(run.startCombat()).not.toBeNull();
    expect(run.state.heading).toBeNull();
    expect(run.state.route).toEqual(route);
    expect(run.state.waves).toEqual(waves);
    expect(run.state.phase).toBe(Phase.Combat);
  });

  it('marks an unstarted world-anchored story done when the ship steers away from its world', () => {
    const { run, offer } = openedOffer(7);
    const anchored = content.stories.all().find((story) => story.anchor.kind === AnchorKind.World) as StoryDef;
    const anchor = anchored.anchor;
    if (anchor.kind !== AnchorKind.World) throw new Error('expected a world anchor');
    const elsewhere = content.worlds.all().find((world) => !anchor.worldIds.includes(world.id));
    if (!elsewhere) throw new Error('every world is anchored');
    const home = anchored.id;
    run.state.stories = [{ storyId: home, beatRounds: [MIDDLE_LEG + 1], progress: 0, picks: {}, carrierUid: null, done: false }];
    const planned = offer.options[0] as HeadingOption;
    run.state.heading = { legRounds: offer.legRounds, options: [planned, { ...planned, worldId: elsewhere.id }] };
    expect(run.chooseHeading(1).ok).toBe(true);
    expect(run.state.stories[0]?.done).toBe(true);
  });

  it('keeps a world-anchored story when steering into its world', () => {
    const { run, offer } = openedOffer(7);
    const anchored = content.stories.all().find((story) => story.anchor.kind === AnchorKind.World) as StoryDef;
    const anchor = anchored.anchor;
    if (anchor.kind !== AnchorKind.World) throw new Error('expected a world anchor');
    const home = anchor.worldIds[0] ?? '';
    const planned = offer.options[0] as HeadingOption;
    run.state.stories = [{ storyId: anchored.id, beatRounds: [MIDDLE_LEG + 1], progress: 0, picks: {}, carrierUid: null, done: false }];
    run.state.heading = { legRounds: offer.legRounds, options: [planned, { ...planned, worldId: home }] };
    expect(run.chooseHeading(1).ok).toBe(true);
    expect(run.state.stories[0]?.done).toBe(false);
  });

  it('is deterministic: the same seed gives the same offers', () => {
    for (const seed of SEEDS) {
      const a = openedOffer(seed).offer;
      const b = openedOffer(seed).offer;
      expect(b).toEqual(a);
    }
  });

  it('old saves without a heading field load as no open choice', () => {
    const state = JSON.parse(JSON.stringify(planRun(7).state)) as Partial<RunState>;
    delete state.heading;
    expect(runSchema.parse(state).heading).toBeNull();
  });
});
