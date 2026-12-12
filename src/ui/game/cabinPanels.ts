// Parchment panels in the cabin: the relic and augment shelf, and the compass heading note.
import type { Content } from '../../core/content';
import { text } from '../../i18n';
import { Cls } from '../classes';
import { button } from '../components/basic';
import { h, type Child } from '../dom';

function panel(title: string, body: Child[], onClose: () => void): HTMLElement {
  return h(
    'div',
    { cls: Cls.CabinPanel, attrs: { role: 'dialog', 'aria-label': title } },
    h('h3', { cls: Cls.CabinPanelTitle, text: title }),
    ...body,
    button(text.crewUi('panel.close'), onClose, { small: true }),
  );
}

/** A panel with one plain paragraph, for the compass heading. */
export function notePanel(title: string, note: string, onClose: () => void): HTMLElement {
  return panel(title, [h('p', { cls: Cls.CabinPanelMuted, text: note })], onClose);
}

function entries(ids: readonly string[]): Child {
  if (ids.length === 0) return h('p', { cls: Cls.CabinPanelMuted, text: text.crewUi('panel.none') });
  const items = ids.map((id) => h('li', { cls: Cls.CabinPanelItem }, h('b', { text: text.augment(id) }), h('span', { text: text.augmentDesc(id) })));
  return h('ul', { cls: Cls.CabinPanelList }, ...items);
}

/** The shelf: relics first, then the augments picked this run. */
export function shelfPanel(content: Content, augments: readonly string[], onClose: () => void): HTMLElement {
  const relics = augments.filter((id) => content.augments.get(id).relic === true);
  const picked = augments.filter((id) => !relics.includes(id));
  return panel(
    text.crewUi('panel.relics'),
    [h('h4', { cls: Cls.CabinPanelHeading, text: text.crewUi('panel.relicsHeading') }), entries(relics), h('h4', { cls: Cls.CabinPanelHeading, text: text.crewUi('panel.augmentsHeading') }), entries(picked)],
    onClose,
  );
}
