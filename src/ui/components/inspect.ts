// Right-click or long-press on an element to inspect it (opens the unit profile on touch devices too).
const LONG_PRESS_MS = 500;
const MOVE_TOLERANCE = 8;

/** Calls `onInspect` on right-click, or after a still long-press with touch or pen. */
export function onInspect(el: HTMLElement, onInspect: () => void): void {
  el.addEventListener('contextmenu', (event) => {
    event.preventDefault();
    onInspect();
  });
  el.addEventListener('pointerdown', (down) => {
    if (down.pointerType === 'mouse') return;
    const timer = window.setTimeout(onInspect, LONG_PRESS_MS);
    const cancel = (event: PointerEvent): void => {
      if (event.type === 'pointermove' && Math.hypot(event.clientX - down.clientX, event.clientY - down.clientY) < MOVE_TOLERANCE) return;
      window.clearTimeout(timer);
      window.removeEventListener('pointermove', cancel);
      window.removeEventListener('pointerup', cancel);
    };
    window.addEventListener('pointermove', cancel);
    window.addEventListener('pointerup', cancel);
  });
}
