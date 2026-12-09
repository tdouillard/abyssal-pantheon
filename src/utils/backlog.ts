// Capped history list used by the story backlog.

/** Appends an entry and keeps only the newest `cap`. Skips an entry equal to the last one (a reopened beat). */
export function pushCapped<T>(log: readonly T[], entry: T, cap: number, same: (a: T, b: T) => boolean = Object.is): T[] {
  if (cap <= 0) return [];
  const last = log[log.length - 1];
  const next = last !== undefined && same(last, entry) ? [...log] : [...log, entry];
  return next.slice(-cap);
}
