// Types for the vendored elements/changelog.js (Hub kit kit-v0.4.1). Keep them in step with that file.

export interface ChangelogEntry {
  heading: string;
  version: string | null;
  numbers: number[] | null;
  date: string | null;
  body: string;
}

/** Element: the version line and its "What's new" panel. */
export class HubChangelog extends HTMLElement {
  /** Async function returning the Markdown of the changelog; it wins over `src`. */
  load: (() => Promise<string>) | null;
  open(): void;
  close(): void;
}

/** The versions of a changelog, newest first, that have a valid heading. */
export function versionsOf(markdown: string): ChangelogEntry[];
