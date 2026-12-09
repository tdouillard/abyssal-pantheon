// Typewriter for one story line: types on animation frames, completes on demand, never announces partial text.
import { typingDuration, visibleText } from '../../utils/typewriter';
import { Cls } from '../classes';

export class TypedLine {
  private frame = 0;
  private startedAt: number | null = null;
  private done = false;

  constructor(
    private readonly el: HTMLElement,
    private readonly line: string,
    private readonly msPerChar: number,
    private readonly animate: boolean,
    private readonly onDone: () => void = () => undefined,
  ) {}

  get finished(): boolean {
    return this.done;
  }

  begin(): void {
    if (!this.animate || this.line === '') return this.complete();
    this.el.classList.add(Cls.StoryTyping);
    this.el.textContent = '';
    this.frame = requestAnimationFrame(this.tick);
  }

  /** Shows the whole line at once. Safe to call repeatedly. */
  complete(): void {
    if (this.done) return;
    this.cancel();
    this.done = true;
    this.el.textContent = this.line;
    this.el.classList.remove(Cls.StoryTyping);
    this.onDone();
  }

  cancel(): void {
    cancelAnimationFrame(this.frame);
  }

  private readonly tick = (now: number): void => {
    this.startedAt ??= now;
    const elapsed = now - this.startedAt;
    if (elapsed >= typingDuration(this.line, this.msPerChar)) return this.complete();
    this.el.textContent = visibleText(this.line, elapsed, this.msPerChar);
    this.frame = requestAnimationFrame(this.tick);
  };
}
