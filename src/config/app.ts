// App-wide constants shown to the player. The version comes from package.json, the single source.
import { version } from '../../package.json';

export const APP_VERSION = version;
/** The app's key in the Hub kit's "What's new" memory (localStorage hub.changelog.<id>). */
export const APP_ID = 'abyssal-pantheon';
/** Language of the interface text (the only locale in src/i18n). */
export const UI_LANG = 'en';
