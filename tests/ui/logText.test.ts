import { describe, expect, it } from 'vitest';
import { RuleKind } from '../../src/core/content/world';
import { WaveKind } from '../../src/core/content/wave';
import { roundInfo, worldFor } from '../../src/core/run/route';
import type { RoundReport } from '../../src/core/run/rounds';
import type { HeadingOffer, HeadingOption } from '../../src/core/run/state';
import { ComponentId, StoryId, TraitId, WorldId } from '../../src/data/ids';
import { t, text } from '../../src/i18n';
import {
  daysText,
  dateLine,
  entryBody,
  hookLine,
  lookoutName,
  lootLine,
  optionLabels,
  questionLine,
  rumourFor,
  routeKind,
  RouteKind,
  stageBossName,
  visitedWorlds,
  worldLine,
} from '../../src/ui/game/logText';
import { content, makeUnit, planRun } from '../helpers';

const LOOKOUT = 'Ghost Corsair';

function option(overrides: Partial<HeadingOption> = {}): HeadingOption {
  return { worldId: WorldId.KelpMaze, waveIds: [], storyIds: [], uncharted: false, ...overrides };
}

function offerOf(options: HeadingOption[], legRounds: number[] = [1, 2]): HeadingOffer {
  return { legRounds, options };
}

function eliteWaveId(): string {
  return content.waves.all().find((wave) => wave.kind === WaveKind.Elite)?.id ?? '';
}

function reportWith(overrides: Partial<RoundReport>): RoundReport {
  return { won: true, label: '1-2', hullLost: 0, dropGold: 0, dropItems: [], ...overrides } as RoundReport;
}

describe('captain log text', () => {
  it('labels options with the compass cycle and the destination', () => {
    const [first, ...rest] = optionLabels(offerOf([option(), option({ worldId: WorldId.CoralNecropolis })]), content);
    expect(first).toBe(t('heading.label', { dir: t('heading.dir.west'), place: text.worldName(WorldId.KelpMaze) }));
    expect(rest[0]?.startsWith(t('heading.dir.south'))).toBe(true);
  });

  it('names an uncharted course as blank chart', () => {
    const [, blank] = optionLabels(offerOf([option(), option({ uncharted: true })]), content);
    expect(blank).toContain(t('heading.blank'));
  });

  it('tags two options that lead to the same world so their labels differ', () => {
    const labels = optionLabels(offerOf([option({ worldId: WorldId.SunlitShallows }), option({ worldId: WorldId.SunlitShallows, waveIds: [eliteWaveId()] }), option()]), content);
    const shallows = text.worldName(WorldId.SunlitShallows);
    expect(labels[0]).toBe(t('heading.label', { dir: t('heading.dir.west'), place: t('heading.placeTag', { world: shallows, tag: t('heading.tag.wave') }) }));
    expect(labels[1]).toContain(t('heading.tag.elite'));
    expect(labels[0]).not.toBe(labels[1]);
    expect(labels[2]).toBe(t('heading.label', { dir: t('heading.dir.east'), place: text.worldName(WorldId.KelpMaze) }));
  });

  it('gives vague crew rumours by default and clear, attributed ones with a lookout', () => {
    const blank = option({ uncharted: true });
    expect(rumourFor(blank, null, content)).toEqual({ source: t('heading.source.crew'), text: t('heading.rumour.blank') });
    expect(rumourFor(blank, LOOKOUT, content)).toEqual({ source: LOOKOUT, text: t('heading.known.blank', { name: LOOKOUT }) });
  });

  it('uses the story title only in the clear rumour', () => {
    const story = option({ storyIds: [StoryId.BellOfYs] });
    const title = text.story(StoryId.BellOfYs)?.title ?? '';
    expect(rumourFor(story, null, content).text).toBe(t('heading.rumour.story'));
    expect(rumourFor(story, LOOKOUT, content).text).toContain(title);
  });

  it('keys wave rumours to elite fights and names the world when clear', () => {
    const elite = option({ waveIds: [eliteWaveId()] });
    expect(rumourFor(elite, null, content).text).toBe(t('heading.rumour.elite'));
    expect(rumourFor(elite, LOOKOUT, content).text).toBe(t('heading.known.elite', { name: LOOKOUT, world: text.worldName(WorldId.KelpMaze) }));
  });

  it('classifies each course for its chart glyph', () => {
    expect(routeKind(option({ uncharted: true }), content)).toBe(RouteKind.Blank);
    expect(routeKind(option({ storyIds: [StoryId.BellOfYs] }), content)).toBe(RouteKind.Story);
    expect(routeKind(option({ waveIds: [eliteWaveId()] }), content)).toBe(RouteKind.Elite);
  });

  it('finds the lookout only when a Spirit unit is on the board', () => {
    const run = planRun();
    const spirit = content.units.all().find((unit) => unit.traits.includes(TraitId.Spirit));
    expect(lookoutName(run.state, content)).toBeNull();
    if (!spirit) throw new Error('no Spirit unit in content');
    run.state.board.push({ unit: makeUnit(run, spirit.id), col: 0, row: 3 });
    expect(lookoutName(run.state, content)).toBe(text.unit(spirit.id));
  });

  it('names the boss that closes the current stage, without doubling its article', () => {
    const run = planRun();
    const stage = content.stages[0];
    if (!stage) throw new Error('no stage');
    const bossId = stage.rounds
      .map((_, index) => content.waves.get(run.state.waves[index] ?? ''))
      .find((wave) => wave.kind === WaveKind.Boss)?.bossId;
    expect(bossId).toBeDefined();
    expect(stageBossName(run.state, content)).toBe(text.boss(bossId ?? ''));
    expect(t('map.boss', { boss: 'The Kraken' })).toBe('The Kraken waits below.');
  });

  it('draws distinct consecutive worlds on the trail, capped to the latest', () => {
    const run = planRun();
    run.state.route = [WorldId.KelpMaze, WorldId.KelpMaze, WorldId.CoralNecropolis, WorldId.CoralNecropolis, WorldId.SargassoGraveyard, WorldId.StormDomain];
    run.state.roundIndex = 5;
    expect(visitedWorlds(run.state, 4)).toEqual([WorldId.KelpMaze, WorldId.CoralNecropolis, WorldId.SargassoGraveyard].map((id) => text.worldName(id)));
    expect(visitedWorlds(run.state, 2)).toEqual([WorldId.CoralNecropolis, WorldId.SargassoGraveyard].map((id) => text.worldName(id)));
  });

  it('dates the entry to the last fought round, so day and round agree', () => {
    const run = planRun();
    run.state.roundIndex = 2;
    run.state.heading = null;
    const fought = roundInfo(content, 1);
    expect(fought).not.toBeNull();
    const expected = t('log.date', { day: 2, label: fought?.label ?? '', world: text.worldName(worldFor(run.state, content, 1).id) });
    expect(dateLine(run.state, content, reportWith({ label: fought?.label ?? '' }))).toBe(expected);
    run.state.heading = offerOf([option()]);
    expect(dateLine(run.state, content, reportWith({ label: fought?.label ?? '' }))).toBe(expected);
  });

  it('shows a departure date when nothing has been fought yet', () => {
    const run = planRun();
    run.state.roundIndex = 0;
    expect(dateLine(run.state, content, null)).toBe(t('log.dateDeparture', { day: 1 }));
    expect(dateLine(run.state, content, reportWith({}))).toBe(t('log.dateDeparture', { day: 1 }));
  });

  it('uses singular question and day text for one leg day', () => {
    expect(questionLine(offerOf([option()], [1]))).toBe(t('log.question.one', { n: 1 }));
    expect(questionLine(offerOf([option()], [1, 2]))).toBe(t('log.question', { n: 2 }));
    expect(daysText(1)).toBe(t('log.days.one', { n: 1 }));
    expect(daysText(2)).toBe(t('log.days', { n: 2 }));
  });

  it('shows the world mood instead of the rule when the world has no board rule', () => {
    const sunlit = content.worlds.get(WorldId.SunlitShallows);
    expect(sunlit.rule.kind).toBe(RuleKind.None);
    const shallowsLine = worldLine(option({ worldId: WorldId.SunlitShallows }), content);
    expect(shallowsLine).toBe(t('heading.world', { world: text.worldName(WorldId.SunlitShallows), rule: text.worldMood(WorldId.SunlitShallows) }));
    expect(shallowsLine).not.toContain(text.worldRule(WorldId.SunlitShallows));
    expect(worldLine(option({ worldId: WorldId.KelpMaze }), content)).toContain(text.worldRule(WorldId.KelpMaze));
  });

  it('writes the departure line on a fresh load and the result otherwise', () => {
    const run = planRun();
    expect(entryBody(run.state, null)).toBe(t('log.depart'));
    expect(entryBody(run.state, reportWith({ won: true, label: '1-2' }))).toBe(t('log.won', { label: '1-2', hull: run.state.hull }));
  });

  it('lists loot and gold found, and nothing when there is none', () => {
    expect(lootLine(null)).toBeNull();
    expect(lootLine(reportWith({}))).toBeNull();
    const line = lootLine(reportWith({ dropItems: [ComponentId.Cutlass], dropGold: 2 }));
    expect(line).toBe(`${t('log.loot', { items: text.item(ComponentId.Cutlass) })} ${t('log.gold', { gold: 2 })}`);
  });

  it('adds the hook sentence only when an open course carries a story', () => {
    expect(hookLine(null)).toBeNull();
    expect(hookLine(offerOf([option()]))).toBeNull();
    expect(hookLine(offerOf([option({ storyIds: [StoryId.BellOfYs] })]))).toBe(t('log.hook'));
  });
});
