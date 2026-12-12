// Loop cursor: hands out a looping track's notes in time windows on the audio clock, skipping any already past.
import type { ComposedLoop, NoteEvent, ScheduledNote } from './types';

interface Peeked {
  readonly event: NoteEvent;
  readonly when: number;
}

export class LoopCursor {
  private index = 0;
  private loopStart: number;
  private readonly lengthSeconds: number;

  /** `startTime` is the audio time at which the first pass of the loop begins. */
  constructor(
    private readonly loop: ComposedLoop,
    private readonly secondsPerBeat: number,
    startTime: number,
  ) {
    this.loopStart = startTime;
    this.lengthSeconds = loop.lengthBeats * secondsPerBeat;
  }

  /** Notes starting in [from, until), in time order. Advances the cursor past them. */
  collect(from: number, until: number): ScheduledNote[] {
    const out: ScheduledNote[] = [];
    let next = this.peek();
    while (next !== null && next.when < until) {
      this.index++;
      if (next.when >= from) out.push(this.toScheduled(next));
      next = this.peek();
    }
    return out;
  }

  private peek(): Peeked | null {
    const events = this.loop.events;
    if (events.length === 0 || this.lengthSeconds <= 0) return null;
    if (this.index >= events.length) {
      this.index = 0;
      this.loopStart += this.lengthSeconds;
    }
    const event = events[this.index];
    return event ? { event, when: this.loopStart + event.beat * this.secondsPerBeat } : null;
  }

  private toScheduled(peeked: Peeked): ScheduledNote {
    const { event, when } = peeked;
    return {
      when,
      seconds: event.beats * this.secondsPerBeat,
      midi: event.midi,
      velocity: event.velocity,
      instrument: event.instrument,
    };
  }
}
