// The voyage pages of the captain's log: one page per past day, then the chronicle, all built from the journal.
import type { Content } from '../../core/content';
import { entriesOn, roundEntries, type JournalEntry, type RoundEntry } from '../../core/run/journal';
import type { RunState } from '../../core/run/state';
import { t } from '../../i18n';
import { Cls } from '../classes';
import { button } from '../components/basic';
import { h } from '../dom';
import { chronicleSections, journeyStops, type ChronicleSection, type JourneyStop } from './chronicleText';
import { pastDayText, pastLines } from './logText';
import { journeyMap } from './journeyMap';

/** Chronicle first, then the past days newest first. Empty until a round has been fought. */
export function voyagePages(state: RunState, content: Content, onClose: () => void): HTMLElement[] {
  const rounds = roundEntries(state.journal);
  if (rounds.length === 0) return [];
  // The newest round is the current page, so the past days are the rest.
  const past = rounds.slice(0, -1).reverse().map((entry) => pastSpread(state, content, entry, onClose));
  return [chronicleSpread(state, content, onClose), ...past];
}

/** A past day: its handwritten entry on the left, the route sailed up to that day on the right. */
function pastSpread(state: RunState, content: Content, entry: RoundEntry, onClose: () => void): HTMLElement {
  const lines = pastLines(entriesOn(state.journal, entry.roundIndex));
  const left = h(
    'section',
    { cls: Cls.LogPage },
    h('div', { cls: Cls.LogDate, text: pastDayText(entry) }),
    h('div', { cls: [Cls.LogEntry, Cls.LogPastEntry] }, ...lines.map((line) => h('p', { text: line }))),
  );
  return h('div', { cls: Cls.LogSpread }, left, journeyPage(journeyStops(state.journal, content, entry.roundIndex), onClose));
}

/** The whole voyage in the captain's own short sentences, with the full route on the right. */
function chronicleSpread(state: RunState, content: Content, onClose: () => void): HTMLElement {
  const left = h('section', { cls: [Cls.LogPage, Cls.LogChronicle] }, h('h2', { text: t('log.chronicle.title') }), ...chronicleBody(state.journal));
  return h('div', { cls: Cls.LogSpread }, left, journeyPage(journeyStops(state.journal, content), onClose));
}

/** The chronicle's sections as page content, or a line saying the log is still empty. */
export function chronicleBody(journal: readonly JournalEntry[]): HTMLElement[] {
  const sections = chronicleSections(journal);
  return sections.length === 0 ? [h('p', { text: t('log.chronicle.none') })] : sections.map(chronicleSection);
}

function chronicleSection(section: ChronicleSection): HTMLElement {
  return h(
    'div',
    {},
    h('h3', { cls: Cls.LogChronicleHead, text: section.title }),
    ...section.lines.map((line) => h('p', { cls: Cls.LogChronicleLine, text: line })),
  );
}

function journeyPage(stops: readonly JourneyStop[], onClose: () => void): HTMLElement {
  const close = button(t('log.close'), onClose);
  close.classList.add(Cls.LogClose);
  return h('section', { cls: Cls.LogPage }, journeyMap(stops), h('p', { cls: Cls.LogLegend, text: t('map.legend') }), h('div', { cls: Cls.LogFoot }, close));
}
