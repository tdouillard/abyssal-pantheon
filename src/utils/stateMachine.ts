// Small finite state machine with an explicit transition table.

/** State machine that rejects transitions missing from the table. */
export class StateMachine<TState extends string> {
  private listeners: Array<(next: TState, previous: TState) => void> = [];

  constructor(
    private current: TState,
    private readonly transitions: Readonly<Record<TState, readonly TState[]>>,
  ) {}

  get state(): TState {
    return this.current;
  }

  can(next: TState): boolean {
    return this.transitions[this.current].includes(next);
  }

  go(next: TState): void {
    if (!this.can(next)) throw new Error(`Illegal transition ${this.current} -> ${next}`);
    const previous = this.current;
    this.current = next;
    this.listeners.forEach((listener) => listener(next, previous));
  }

  /** Restores a saved state without running listeners. */
  restore(state: TState): void {
    this.current = state;
  }

  onChange(listener: (next: TState, previous: TState) => void): void {
    this.listeners.push(listener);
  }
}
