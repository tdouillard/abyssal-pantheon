// Types for the vendored elements/changelog.js (Hub kit kit-v0.5.0). Keep them in step with that file.

export interface ChangelogEntry {
  heading: string;
  version: string | null;
  numbers: number[] | null;
  date: string | null;
  body: string;
}

/** Element: the version line and its "What's new" panel. */
export class HubChangelog extends HTMLElement {
  /** Async function returning the Markdown for a language: 'en' for the changelog, the language for its translation. It wins over `src`. A function without the argument also type-checks. */
  load: ((lang: string) => Promise<string>) | null;
  open(): void;
  close(): void;
}

/** The versions of a changelog, newest first, that have a valid heading. */
export function versionsOf(markdown: string): ChangelogEntry[];

/** The URL of the translation of a changelog: ".<lang>" before the final ".md" of `src`, its query and hash kept. null when `src` does not end in ".md". */
export function translationUrl(src: string, lang: string): string | null;

/** The languages of a `langs` attribute ("fr de", spaces or commas), each once. English is not a translation and is left out. */
export function translationLangs(value: string | null | undefined): string[];
