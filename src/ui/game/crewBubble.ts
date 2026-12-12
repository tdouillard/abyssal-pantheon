// Speech bubble in the cabin: parchment with a tail toward the speaker, typed text, closed by a click, Esc, or after a pause.
import { CABIN_TALK } from '../../config/cabin';
import { STORY_SCENE } from '../../config/settings';
import type { SpeakerDef } from '../../core/content/story';
import { Cls } from '../classes';
import { h } from '../dom';
import { portraitEl } from './portrait';
import { TypedLine } from './typedLine';

const ESCAPE_KEY = 'Escape' as const;
const TAIL_MIN_PCT = 8;
const TAIL_MAX_PCT = 92;
const HALF_PCT = 50;
const PCT = 100;

/** A point as a share of the cabin frame, in percent. */
export interface Anchor {
  readonly x: number;
  readonly y: number;
}

/** What a bubble says: who, the words, and the spot its tail points at. */
export interface Speech {
  readonly name: string;
  readonly speaker: SpeakerDef | null;
  readonly line: string;
  readonly anchor: Anchor;
}

export interface BubblePlacement {
  /** Centre of the bubble, in percent of the frame, kept on screen. */
  readonly left: number;
  /** Tail position across the bubble, in percent of its width. */
  readonly tail: number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Keeps the bubble on screen and aims its tail at the anchor even when the bubble is pushed aside. */
export function bubblePlacement(anchor: Anchor): BubblePlacement {
  const left = clamp(anchor.x, CABIN_TALK.bubbleMinLeftPct, CABIN_TALK.bubbleMaxLeftPct);
  const shift = anchor.x - left;
  const tail = HALF_PCT + (shift / CABIN_TALK.bubbleWidthPct) * PCT;
  return { left, tail: clamp(tail, TAIL_MIN_PCT, TAIL_MAX_PCT) };
}

/** One bubble at a time. `say` replaces the current one; `close` removes it. */
export class CrewBubble {
  private current: HTMLElement | null = null;
  private typed: TypedLine | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;

  /** `host` is the element the bubble is added to; `animate` says whether text types out. */
  constructor(
    private readonly host: HTMLElement,
    private readonly animate: () => boolean,
  ) {}

  get open(): boolean {
    return this.current !== null;
  }

  say(speech: Speech): void {
    this.close();
    const place = bubblePlacement(speech.anchor);
    const body = h('p', { cls: Cls.CabinBubbleText });
    const head = h(
      'div',
      { cls: Cls.CabinBubbleHead },
      speech.speaker ? portraitEl(speech.speaker, true) : null,
      h('span', { cls: Cls.CabinBubbleName, text: speech.name }),
    );
    this.current = h(
      'div',
      {
        cls: Cls.CabinBubble,
        vars: { '--bx': `${place.left}%`, '--by': `${speech.anchor.y}%`, '--tail': `${place.tail}%` },
        on: { click: () => this.close() },
      },
      head,
      body,
    );
    this.host.append(this.current);
    window.addEventListener('keydown', this.onKey, true);
    this.typed = new TypedLine(body, speech.line, STORY_SCENE.msPerChar, this.animate(), () => this.hold());
    this.typed.begin();
  }

  /** Removes the bubble and stops any pending auto-close. Safe to call when nothing is open. */
  close(): void {
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = null;
    this.typed?.cancel();
    this.typed = null;
    this.current?.remove();
    this.current = null;
    window.removeEventListener('keydown', this.onKey, true);
  }

  /** Starts the auto-close countdown once the line is fully shown. */
  private hold(): void {
    this.timer = setTimeout(() => this.close(), CABIN_TALK.holdMs);
  }

  private readonly onKey = (event: KeyboardEvent): void => {
    if (event.key !== ESCAPE_KEY) return;
    event.stopImmediatePropagation();
    this.close();
  };
}
