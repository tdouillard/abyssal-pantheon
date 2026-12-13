// Dialogue panel: the speaker's nameplate tab, the typed line, and a footer with the continue marker and the backlog button.
import { Cls } from '../classes';
import { h } from '../dom';

export interface DialogueView {
  readonly speaker: string;
  readonly line: HTMLElement;
  readonly marker: HTMLElement;
  readonly backlog: HTMLElement;
}

/** The dialogue panel. Its line and marker come from the typed-text controller that owns them. */
export function storyDialogue(view: DialogueView): HTMLElement {
  return h(
    'section',
    { cls: Cls.StoryDialogue },
    h('div', { cls: Cls.StoryNameTab, text: view.speaker }),
    h('div', { cls: Cls.StoryBody }, view.line),
    h('div', { cls: Cls.StoryDialogueTools }, view.marker, view.backlog),
  );
}
