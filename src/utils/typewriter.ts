// Pure typewriter helpers: how much of a line shows after some time, and whether to animate at all.

/** Characters visible after `elapsedMs`. A pace of 0 or less shows the whole line at once. */
export function typedLength(total: number, elapsedMs: number, msPerChar: number): number {
  if (msPerChar <= 0) return total;
  return Math.max(0, Math.min(total, Math.floor(elapsedMs / msPerChar)));
}

/** The visible slice of a line, counted in code points so emoji are never cut in half. */
export function visibleText(line: string, elapsedMs: number, msPerChar: number): string {
  const chars = Array.from(line);
  return chars.slice(0, typedLength(chars.length, elapsedMs, msPerChar)).join('');
}

/** Text animates unless the player skips it or the OS asks for reduced motion. */
export function shouldAnimateText(skipSetting: boolean, reducedMotion: boolean): boolean {
  return !skipSetting && !reducedMotion;
}

/** Time a line needs to finish typing. */
export function typingDuration(line: string, msPerChar: number): number {
  return Array.from(line).length * Math.max(0, msPerChar);
}
