// Plain text for the captain's log: entry lines, compass labels, rumours and chart labels. No DOM, so it is unit-tested.
import type { Content } from '../../core/content';
import { chapterKey } from '../../core/content/story';
import { RuleKind } from '../../core/content/world';
import { WaveKind } from '../../core/content/wave';
import { Discovery, JournalKind, type DiscoveryEntry, type JournalEntry, type RoundEntry, type StoryEntry } from '../../core/run/journal';
import { roundInfo, waveFor, worldFor } from '../../core/run/route';
import type { RoundReport } from '../../core/run/rounds';
import type { HeadingOffer, HeadingOption, RunState } from '../../core/run/state';
import { unitTraits } from '../../core/traits';
import { TraitId } from '../../data/ids';
import { t, text, type UiKey } from '../../i18n';

export const RouteKind = { Blank: 'blank', Story: 'story', Elite: 'elite', Wave: 'wave' } as const;
export type RouteKind = (typeof RouteKind)[keyof typeof RouteKind];

export interface Rumour {
  /** Who says it: the crew, or the lookout unit once one is aboard. */
  readonly source: string;
  readonly text: string;
}

/** Compass words, cycled by option index; option 0 is the planned course. */
const DIRECTION_KEYS: readonly UiKey[] = ['heading.dir.west', 'heading.dir.south', 'heading.dir.east', 'heading.dir.southwest'];
const FIRST_DIRECTION: UiKey = 'heading.dir.west';

interface RumourKeys {
  readonly vague: UiKey;
  readonly clear: UiKey;
}

const WAVE_RUMOUR: Readonly<Record<typeof RouteKind.Elite | typeof RouteKind.Wave, RumourKeys>> = {
  [RouteKind.Elite]: { vague: 'heading.rumour.elite', clear: 'heading.known.elite' },
  [RouteKind.Wave]: { vague: 'heading.rumour.wave', clear: 'heading.known.wave' },
};

/** Singular or plural key by count. */
function pluralKey(count: number, one: UiKey, other: UiKey): UiKey {
  return count === 1 ? one : other;
}

/** "{n} days" for the right edge of a choice line. */
export function daysText(count: number): string {
  return t(pluralKey(count, 'log.days.one', 'log.days'), { n: count });
}

/** The question under the entry, naming how long the next leg lasts. */
export function questionLine(offer: HeadingOffer): string {
  return t(pluralKey(offer.legRounds.length, 'log.question.one', 'log.question'), { n: offer.legRounds.length });
}

/** Tag appended to a place when two options lead to the same world, taken from the rumour kind. */
const TAG_KEYS: Readonly<Record<RouteKind, UiKey | null>> = {
  [RouteKind.Blank]: null,
  [RouteKind.Story]: 'heading.tag.story',
  [RouteKind.Elite]: 'heading.tag.elite',
  [RouteKind.Wave]: 'heading.tag.wave',
};

/** Where an option leads: the world name (tagged when shared), or the blank-chart phrase when uncharted. */
function placeFor(option: HeadingOption, offer: HeadingOffer, content: Content): string {
  if (option.uncharted) return t('heading.blank');
  const name = text.worldName(option.worldId);
  const shared = offer.options.filter((other) => other.worldId === option.worldId).length > 1;
  const tagKey = TAG_KEYS[routeKind(option, content)];
  return shared && tagKey ? t('heading.placeTag', { world: name, tag: t(tagKey) }) : name;
}

/** Compass label for every option (direction plus destination); option 0 is the planned course. */
export function optionLabels(offer: HeadingOffer, content: Content): string[] {
  return offer.options.map((option, index) => {
    const dirKey: UiKey = DIRECTION_KEYS[index % DIRECTION_KEYS.length] ?? FIRST_DIRECTION;
    return t('heading.label', { dir: t(dirKey), place: placeFor(option, offer, content) });
  });
}

/** The entry's date. The day is the last fought round's 1-based number, so day and round always agree. */
export function dateLine(state: RunState, content: Content, report: RoundReport | null): string {
  const previous = state.roundIndex - 1;
  const info = report && previous >= 0 ? roundInfo(content, previous) : null;
  if (!info) return t('log.dateDeparture', { day: state.roundIndex + 1 });
  return t('log.date', {
    day: state.roundIndex,
    label: info.label,
    world: text.worldName(worldFor(state, content, previous).id),
  });
}

/** Entry sentence for the round just fought, or the departure line on a fresh load. */
export function entryBody(state: RunState, report: RoundReport | null): string {
  if (!report) return t('log.depart');
  if (report.won) return t('log.won', { label: report.label, hull: state.hull });
  return t('log.lost', { label: report.label, lost: report.hullLost, hull: state.hull });
}

/** Loot found in a round, or null when there was none. Takes the report or a journal round's drops. */
export function lootLine(report: Pick<RoundReport, 'dropItems' | 'dropGold'> | null): string | null {
  if (!report) return null;
  const parts: string[] = [];
  if (report.dropItems.length > 0) {
    parts.push(t('log.loot', { items: report.dropItems.map((id) => text.item(id)).join(t('log.itemSep')) }));
  }
  if (report.dropGold > 0) parts.push(t('log.gold', { gold: report.dropGold }));
  return parts.length > 0 ? parts.join(' ') : null;
}

/** Day number of a round, counted from 1 (the same count the cabin and deck show). */
export function dayNumber(roundIndex: number): number {
  return roundIndex + 1;
}

/** Heading of a past page: the day and the world the ship was in. */
export function pastDayText(entry: RoundEntry): string {
  return t('log.past.day', { day: dayNumber(entry.roundIndex), world: text.worldName(entry.worldId) });
}

const WAVE_RESULT: Readonly<Record<WaveKind, { won: UiKey; lost: UiKey }>> = {
  [WaveKind.Wave]: { won: 'log.past.wonWave', lost: 'log.past.lostWave' },
  [WaveKind.Elite]: { won: 'log.past.wonElite', lost: 'log.past.lostElite' },
  [WaveKind.Boss]: { won: 'log.past.wonBoss', lost: 'log.past.lostBoss' },
};

/** How a past round went, in the crew's words. A lost round also says what the hull took. */
export function pastRoundText(entry: RoundEntry): string {
  const keys = WAVE_RESULT[entry.waveKind];
  return entry.won ? t(keys.won) : `${t(keys.lost)} ${t('log.past.hull', { lost: entry.hullLost })}`;
}

/** A story beat that was resolved: the choice picked, or a plain "heard them out" for beats without one. */
export function pastStoryText(entry: StoryEntry): string {
  const story = text.story(entry.storyId);
  const title = story?.title ?? entry.storyId;
  if (entry.choiceId === null) return t('log.past.heard', { story: title });
  return t('log.past.choice', { story: title, choice: story?.choices[entry.choiceId]?.[0] ?? entry.choiceId });
}

function discoveryText(entry: DiscoveryEntry): string {
  switch (entry.discovery) {
    case Discovery.Realm:
      return t('log.past.realm', { realm: text.worldName(entry.id) });
    case Discovery.Relic:
      return t('log.past.relic', { relic: text.augment(entry.id) });
    case Discovery.Unlock:
      return t('log.past.unlock');
    case Discovery.BossDefeated:
      return t('log.past.bossDefeated', { boss: text.boss(entry.id) });
    case Discovery.BossReplaced:
      return t('log.past.bossReplaced', { boss: text.boss(entry.id) });
  }
}

/** The lines one journal entry adds to a past page (a round adds its loot line too). */
function linesOf(entry: JournalEntry): string[] {
  switch (entry.kind) {
    case JournalKind.Round:
      return [pastRoundText(entry), lootLine({ dropItems: entry.items, dropGold: entry.dropGold })].filter((line): line is string => line !== null);
    case JournalKind.Story:
      return [pastStoryText(entry)];
    case JournalKind.Discovery:
      return [discoveryText(entry)];
    case JournalKind.Chapter:
      return [t('log.past.chapter', { title: text.chapterTitle(chapterKey(entry.chapter)) })];
  }
}

/** The handwritten lines for a past page, in the order they happened on that round. */
export function pastLines(entries: readonly JournalEntry[]): string[] {
  return entries.flatMap(linesOf);
}

/** A hook sentence when any open course carries a story beat. */
export function hookLine(offer: HeadingOffer | null): string | null {
  return offer?.options.some((option) => option.storyIds.length > 0) ? t('log.hook') : null;
}

/** Hover note header for a course: its world and board rule (its mood when it has none), or "uncharted water". */
export function worldLine(option: HeadingOption, content: Content): string {
  if (option.uncharted) return t('heading.uncharted');
  const hasRule = content.worlds.get(option.worldId).rule.kind !== RuleKind.None;
  const rule = hasRule ? text.worldRule(option.worldId) : text.worldMood(option.worldId);
  return t('heading.world', { world: text.worldName(option.worldId), rule });
}

function hasElite(option: HeadingOption, content: Content): boolean {
  return option.waveIds.some((id) => content.waves.get(id).kind === WaveKind.Elite);
}

/** What a course's chart glyph stands for: blank, story, elite or plain waves. */
export function routeKind(option: HeadingOption, content: Content): RouteKind {
  if (option.uncharted) return RouteKind.Blank;
  if (option.storyIds.length > 0) return RouteKind.Story;
  return hasElite(option, content) ? RouteKind.Elite : RouteKind.Wave;
}

function rumourText(option: HeadingOption, lookout: string | null, content: Content): string {
  if (option.uncharted) return lookout === null ? t('heading.rumour.blank') : t('heading.known.blank', { name: lookout });
  const storyId = option.storyIds[0];
  if (storyId !== undefined) {
    if (lookout === null) return t('heading.rumour.story');
    return t('heading.known.story', { name: lookout, story: text.story(storyId)?.title ?? storyId });
  }
  const keys = WAVE_RUMOUR[hasElite(option, content) ? RouteKind.Elite : RouteKind.Wave];
  return lookout === null ? t(keys.vague) : t(keys.clear, { name: lookout, world: text.worldName(option.worldId) });
}

/** The hint for a course: vague crew talk by default, clear and attributed when a lookout is aboard. */
export function rumourFor(option: HeadingOption, lookout: string | null, content: Content): Rumour {
  return { source: lookout ?? t('heading.source.crew'), text: rumourText(option, lookout, content) };
}

/** Name of the first unit on the board with the Spirit trait (the lookout), or null. */
export function lookoutName(state: RunState, content: Content): string | null {
  const slot = state.board.find(({ unit }) => unitTraits(unit, content).includes(TraitId.Spirit));
  return slot ? text.unit(slot.unit.defId) : null;
}

/** Name of the boss that closes the current stage, or null when the stage has none. */
export function stageBossName(state: RunState, content: Content): string | null {
  const info = roundInfo(content, state.roundIndex);
  const stage = info ? content.stages[info.stageIndex] : undefined;
  if (!info || !stage) return null;
  const first = state.roundIndex - info.roundInStage;
  for (let offset = 0; offset < stage.rounds.length; offset++) {
    const wave = waveFor(state, content, first + offset);
    if (wave.kind === WaveKind.Boss && wave.bossId) return text.boss(wave.bossId);
  }
  return null;
}

/** Names of the distinct consecutive worlds visited so far, oldest first, capped to the latest `max`. */
export function visitedWorlds(state: RunState, max: number): string[] {
  const ids = state.route.slice(0, state.roundIndex).filter((id, index, all) => id !== all[index - 1]);
  return ids.slice(-max).map((id) => text.worldName(id));
}
