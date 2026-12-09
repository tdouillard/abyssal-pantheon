// "Your voyage": end-of-run recap of the Wick chapters and story payoffs reached.
import { SPINE } from '../../config/balance';
import type { Content } from '../../core/content';
import { chapterKey } from '../../core/content/story';
import type { RunState } from '../../core/run/state';
import { t, text } from '../../i18n';
import { Cls } from '../classes';
import { button } from '../components/basic';
import { openModal } from '../components/overlay';
import { h } from '../dom';

export interface VoyageEntry {
  readonly id: string;
  readonly title: string;
  readonly body: string;
  readonly reached: boolean;
}

export interface Voyage {
  readonly chapters: readonly VoyageEntry[];
  readonly stories: readonly VoyageEntry[];
}

type VoyageStats = Pick<RunState['stats'], 'storiesSeen' | 'chaptersSeen' | 'roundsWon' | 'roundsLost'>;

/** Zone chapters always show (missed ones dimmed); the hidden chapter only appears once reached. */
export function buildVoyage(content: Content, stats: VoyageStats): Voyage {
  const chapters = Array.from({ length: SPINE.hiddenChapter }, (_, index) => chapterKey(index + 1))
    .map((key, index) => ({ id: key, title: text.chapterTitle(key), body: text.chapterBody(key), reached: stats.chaptersSeen.includes(key), hidden: index + 1 > SPINE.zoneChapters }))
    .filter((entry) => entry.reached || !entry.hidden);
  const stories = content.stories
    .all()
    .filter((story) => !story.spine && stats.storiesSeen.includes(story.id))
    .map((story) => ({ id: story.id, title: text.story(story.id)?.title ?? story.id, body: text.story(story.id)?.payoff ?? '', reached: true }));
  return { chapters, stories };
}

function entryRow(entry: VoyageEntry): HTMLElement {
  return h('li', { cls: entry.reached ? Cls.VoyageGot : Cls.VoyageMiss }, h('b', { text: `${entry.reached ? '✔' : '○'} ${entry.title}` }), h('div', { cls: Cls.VoyageBody, text: entry.body }));
}

function section(title: string, entries: readonly VoyageEntry[]): HTMLElement | null {
  return entries.length === 0 ? null : h('div', {}, h('h3', { text: title }), h('ul', { cls: Cls.VoyageList }, ...entries.map(entryRow)));
}

/** Opens the recap as a modal over the end screen. */
export function openVoyage(content: Content, stats: VoyageStats): void {
  const voyage = buildVoyage(content, stats);
  const empty = voyage.chapters.length === 0 && voyage.stories.length === 0;
  const modal = openModal({
    title: t('voyage.title'),
    body: h('div', { cls: Cls.Voyage }, h('p', { text: t('voyage.stats', { won: stats.roundsWon, lost: stats.roundsLost }) }), h('p', { cls: Cls.StoryHint, text: t('voyage.intro') }), empty ? h('p', { text: t('voyage.none') }) : null, section(t('voyage.chapters'), voyage.chapters), section(t('voyage.stories'), voyage.stories)),
    actions: [button(t('story.backlogClose'), () => modal.close(), { primary: true })],
    onCancel: () => modal.close(),
  });
}
