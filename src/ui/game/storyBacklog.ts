// Story backlog: the last few lines and picks of the run, kept across beats, shown in a side drawer.
import { STORY_SCENE } from '../../config/settings';
import type { SpeakerDef } from '../../core/content/story';
import { t, text } from '../../i18n';
import { pushCapped } from '../../utils/backlog';
import { Cls } from '../classes';
import { button } from '../components/basic';
import { h, replace } from '../dom';
import { portraitEl } from './portrait';

export interface LogEntry {
  /** Id of who spoke; their name and portrait are resolved when the drawer opens. */
  readonly speaker: string;
  readonly text: string;
}

let log: readonly LogEntry[] = [];
let owner: number | null = null;

const same = (a: LogEntry, b: LogEntry): boolean => a.speaker === b.speaker && a.text === b.text;

/** Adds a line. A new run (different seed) starts a fresh log; a reopened beat is not added twice. */
export function recordLine(runSeed: number, entry: LogEntry): void {
  if (owner !== runSeed) {
    log = [];
    owner = runSeed;
  }
  log = pushCapped(log, entry, STORY_SCENE.backlogSize, same);
}

export function backlogLines(): readonly LogEntry[] {
  return log;
}

export interface BacklogDrawer {
  readonly el: HTMLElement;
  readonly isOpen: boolean;
  toggle(open?: boolean): void;
}

function row(entry: LogEntry, speakerOf: (id: string) => SpeakerDef | undefined): HTMLElement {
  const speaker = speakerOf(entry.speaker);
  const name = text.speaker(entry.speaker) ?? entry.speaker;
  return h('div', { cls: Cls.StoryLogRow }, speaker ? portraitEl(speaker, true) : null, h('p', {}, h('b', { text: name }), h('br'), entry.text));
}

/** Slide-in drawer listing the log. `onClose` runs after it closes (to restore focus). */
export function createBacklogDrawer(onClose: () => void, speakerOf: (id: string) => SpeakerDef | undefined): BacklogDrawer {
  const list = h('div', { cls: Cls.StoryLog });
  const closeBtn = button(t('story.backlogClose'), () => drawer.toggle(false), { small: true });
  const el = h('aside', { cls: [Cls.StoryDrawer, Cls.Hidden], attrs: { 'aria-label': t('story.backlog') } }, h('h3', { text: t('story.backlog') }), list, closeBtn);
  const drawer: BacklogDrawer = {
    el,
    get isOpen(): boolean {
      return !el.classList.contains(Cls.Hidden);
    },
    toggle(open = !drawer.isOpen): void {
      if (open === drawer.isOpen) return;
      el.classList.toggle(Cls.Hidden, !open);
      if (!open) return onClose();
      replace(list, ...(log.length === 0 ? [h('p', { text: t('story.backlogEmpty') })] : log.map((entry) => row(entry, speakerOf))));
      closeBtn.focus({ preventScroll: true });
    },
  };
  return drawer;
}
