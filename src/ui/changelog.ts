// The title screen's version line: the vendored Hub kit element, which opens the "What's new" panel of CHANGELOG.md.
import { HubChangelog } from '../../vendor/hub-kit/elements/changelog.js';
import { APP_ID, APP_VERSION, UI_LANG } from '../config/app';

const TAG = 'hub-changelog';
/** Set on <html> by the element while its panel is open. */
const OPEN_CLASS = 'hub-changelog-open';
/** The keys the panel itself uses: Escape closes it, Tab stays inside it. Every other key stays out of the game. */
const PANEL_KEYS: ReadonlySet<string> = new Set(['Escape', 'Esc', 'Tab']);

/** Reads CHANGELOG.md; it is its own chunk, fetched only when the panel first opens. */
export function loadChangelog(): Promise<string> {
  return import('../../CHANGELOG.md?raw').then((module) => module.default);
}

/** The attributes of the line: the version from package.json, the app's id and its language. */
export function changelogAttributes(): Record<string, string> {
  return { version: APP_VERSION, 'app-id': APP_ID, lang: UI_LANG };
}

/** The version line, ready to append. */
export function createVersionLine(): HubChangelog {
  defineChangelog();
  const line = document.createElement(TAG) as HubChangelog;
  for (const [name, value] of Object.entries(changelogAttributes())) line.setAttribute(name, value);
  line.load = loadChangelog;
  return line;
}

function defineChangelog(): void {
  if (customElements.get(TAG)) return;
  customElements.define(TAG, HubChangelog);
  window.addEventListener('keydown', keepKeysInPanel, true);
}

/** While the panel is open, keys are not passed on to the game's listeners on window or document. */
function keepKeysInPanel(event: KeyboardEvent): void {
  if (!document.documentElement.classList.contains(OPEN_CLASS) || PANEL_KEYS.has(event.key)) return;
  event.stopImmediatePropagation();
}
