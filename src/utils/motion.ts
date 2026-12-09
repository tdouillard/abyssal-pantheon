// The OS "reduce motion" preference, shared by the DOM UI and the renderer.
const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';
let query: MediaQueryList | null = null;

/** Live value: the cached query updates itself when the OS setting changes. */
export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  query ??= window.matchMedia(REDUCED_MOTION);
  return query.matches;
}
