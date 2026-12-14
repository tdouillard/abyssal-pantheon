// The captain's log: the end-of-leg heading choice, written as a two-page book over the battle view.
import { worldFor } from '../../core/run/route';
import type { Run } from '../../core/run/run';
import type { RoundReport } from '../../core/run/rounds';
import type { HeadingOffer } from '../../core/run/state';
import { t, text } from '../../i18n';
import type { AppContext } from '../context';
import { Attr, Cls } from '../classes';
import { button } from '../components/basic';
import { openModal, type ModalHandle } from '../components/overlay';
import { h, replace, toggle, type Child } from '../dom';
import {
  dateLine,
  daysText,
  entryBody,
  hookLine,
  lookoutName,
  lootLine,
  optionLabels,
  questionLine,
  rumourFor,
  routeKind,
  stageBossName,
  visitedWorlds,
  worldLine,
} from './logText';
import { PageTurner, turnStepFor } from './logBook';
import { sketchMap, TRAIL_MAX, type SketchMap, type SketchModel } from './sketchMap';
import { voyagePages } from './voyagePages';

/** What the cabin pins on the window frame after a choice. */
export interface HeadingPick {
  readonly label: string;
  readonly days: number;
}

/** Classes a choice line or chart route gets for the hover and pick states. */
interface StateClasses {
  readonly on: Cls;
  readonly faded: Cls;
  /** Extra class for the picked item, when it differs from the hover class. */
  readonly picked?: Cls;
}

const CHOICE_STATE: StateClasses = { on: Cls.LogChoiceOn, picked: Cls.LogChoicePicked, faded: Cls.LogChoiceFaded };
/** A picked route keeps the hover class, so it stays drawn in the highlight colour. */
const ROUTE_STATE: StateClasses = { on: Cls.LogRouteOn, faded: Cls.LogRouteFaded };

function paintState(el: Element, index: number, active: number | null, picked: number | null, names: StateClasses): void {
  toggle(el, names.on, active === index);
  if (names.picked !== undefined) toggle(el, names.picked, picked === index);
  toggle(el, names.faded, picked !== null && picked !== index);
}

class CaptainLog {
  private readonly offer: HeadingOffer | null;
  private readonly lookout: string | null;
  private readonly labels: string[];
  private readonly rows: HTMLButtonElement[] = [];
  private readonly note = h('div', { cls: Cls.LogNote });
  private readonly onKey = (event: KeyboardEvent): void => this.keyPressed(event);
  private chart: SketchMap | null = null;
  private close: HTMLButtonElement | null = null;
  private handle: ModalHandle | null = null;
  private book: PageTurner | null = null;
  private picked: number | null = null;
  private hovered: number | null = null;
  private finished = false;

  constructor(
    private readonly ctx: AppContext,
    private readonly run: Run,
    private readonly report: RoundReport | null,
    private readonly onClose: (picked: HeadingPick | null) => void,
  ) {
    this.offer = run.state.heading;
    this.lookout = lookoutName(run.state, ctx.content);
    this.labels = this.offer ? optionLabels(this.offer, ctx.content) : [];
  }

  open(): void {
    const voyage = voyagePages(this.run.state, this.ctx.content, () => this.finish());
    this.book = new PageTurner([this.currentSpread(), ...voyage]);
    this.handle = openModal({
      title: t('log.title'),
      untitled: true,
      boxClass: Cls.LogBook,
      body: h('div', { cls: Cls.LogBookBody }, this.book.el, this.book.bar),
      onCancel: () => this.finish(),
    });
    window.addEventListener('keydown', this.onKey);
    this.paint();
  }

  /** The page of the round just fought, with the headings for the next leg (index 0 of the book). */
  private currentSpread(): HTMLElement {
    return h('div', { cls: Cls.LogSpread }, this.leftPage(), this.chartPage());
  }

  /** Arrows, Q/E and PageUp/PageDown turn the pages; digits pick a heading only on the current page. */
  private keyPressed(event: KeyboardEvent): void {
    const step = turnStepFor(event.key);
    if (step === undefined) return this.pickByKey(event.key);
    event.preventDefault();
    this.book?.turn(step);
  }

  private get onCurrentPage(): boolean {
    return (this.book?.index ?? 0) === 0;
  }

  private leftPage(): HTMLElement {
    const state = this.run.state;
    const loot = lootLine(this.report);
    const hook = hookLine(this.offer);
    return h(
      'section',
      { cls: Cls.LogPage },
      h('div', { cls: Cls.LogDate, text: dateLine(state, this.ctx.content, this.report) }),
      h('h2', { text: t('log.title') }),
      h(
        'div',
        { cls: Cls.LogEntry },
        h('p', { text: entryBody(state, this.report) }),
        loot ? h('p', { cls: Cls.LogLoot, text: loot }) : null,
        hook ? h('p', { text: hook }) : null,
      ),
      this.choices(),
      this.note,
    );
  }

  /** The question and one handwritten line per course, or the holding line when no course is open. */
  private choices(): HTMLElement {
    const offer = this.offer;
    if (!offer) {
      const world = text.worldName(worldFor(this.run.state, this.ctx.content).id);
      return h('p', { cls: Cls.LogHolding, text: t('log.holding', { world }) });
    }
    const days = offer.legRounds.length;
    this.rows.push(...offer.options.map((_, index) => this.choiceRow(index, days)));
    return h('div', {}, h('div', { cls: Cls.LogQuestion, text: questionLine(offer) }), h('div', { cls: Cls.LogChoices }, ...this.rows));
  }

  private choiceRow(index: number, days: number): HTMLButtonElement {
    return h(
      'button',
      {
        cls: Cls.LogChoice,
        text: this.labels[index] ?? '',
        attrs: { type: 'button', [Attr.Focus]: '' },
        on: {
          pointerenter: () => this.hover(index),
          pointerleave: () => this.hover(null),
          click: () => this.pick(index),
        },
      },
      h('small', { cls: Cls.LogChoiceDays, text: daysText(days) }),
    );
  }

  private chartPage(): HTMLElement {
    return h('section', { cls: Cls.LogPage }, this.chartMap(), h('div', { cls: Cls.LogFoot }, this.closeButton()));
  }



  private chartMap(): SVGSVGElement {
    const handlers = { onHover: (index: number | null) => this.hover(index), onPick: (index: number) => this.pick(index) };
    this.chart = sketchMap(this.mapModel(), handlers);
    return this.chart.el;
  }

  private mapModel(): SketchModel {
    const { content } = this.ctx;
    const routes = (this.offer?.options ?? []).map((option, index) => ({
      index,
      kind: routeKind(option, content),
      place: option.uncharted ? t('map.unknown') : text.worldName(option.worldId),
    }));
    return { routes, trail: visitedWorlds(this.run.state, TRAIL_MAX), boss: stageBossName(this.run.state, content) };
  }

  private closeButton(): HTMLButtonElement {
    this.close = button(t('log.close'), () => this.finish());
    this.close.classList.add(Cls.LogClose);
    return this.close;
  }

  /** Hovering shows a course's note; ignored once a course is picked. */
  private hover(index: number | null): void {
    if (this.picked !== null || !this.onCurrentPage) return;
    this.hovered = index;
    this.paint();
  }

  private pick(index: number): void {
    if (this.picked !== null || !this.offer || !this.onCurrentPage || !this.run.chooseHeading(index).ok) return;
    this.picked = index;
    this.hovered = null;
    this.paint();
  }

  private pickByKey(key: string): void {
    if (this.finished) return;
    const index = Number(key) - 1;
    if (Number.isInteger(index) && index >= 0 && index < (this.offer?.options.length ?? 0)) this.pick(index);
  }

  /** Refreshes every choice line, chart route, the note and the Close emphasis from the picked and hovered state. */
  private paint(): void {
    const active = this.picked ?? this.hovered;
    this.rows.forEach((row, index) => paintState(row, index, active, this.picked, CHOICE_STATE));
    this.chart?.routes.forEach((route, index) => paintState(route, index, active, this.picked, ROUTE_STATE));
    replace(this.note, ...this.noteLines(active));
    if (this.close) toggle(this.close, Cls.BtnPrimary, this.picked !== null);
  }

  private noteLines(active: number | null): Child[] {
    if (active === null || !this.offer) return [t('log.hint')];
    const option = this.offer.options[active];
    const label = this.labels[active];
    if (!option || label === undefined) return [t('log.hint')];
    const rumour = rumourFor(option, this.lookout, this.ctx.content);
    const lines: Child[] = [
      h('b', { text: label }),
      t('log.noteWorld', { world: worldLine(option, this.ctx.content) }),
      h('br'),
      h('span', { cls: Cls.LogNoteWho, text: t('log.who', { name: rumour.source }) }),
      ' ',
      t('log.quote', { text: rumour.text }),
    ];
    if (this.picked === active) lines.push(h('br'), h('i', { text: t('heading.decided', { label }) }));
    return lines;
  }

  private pickResult(): HeadingPick | null {
    if (this.picked === null || !this.offer) return null;
    const label = this.labels[this.picked];
    return label === undefined ? null : { label, days: this.offer.legRounds.length };
  }

  /** Closes the book once and reports the pick (or null when the log was closed without one). */
  private finish(): void {
    if (this.finished) return;
    this.finished = true;
    window.removeEventListener('keydown', this.onKey);
    this.handle?.close();
    this.onClose(this.pickResult());
  }
}

/** Opens the captain's log over the game. `report` is the last round's result (null on a fresh load). */
export function openCaptainLog(ctx: AppContext, run: Run, report: RoundReport | null, onClose: (picked: HeadingPick | null) => void): void {
  const log = new CaptainLog(ctx, run, report, onClose);
  log.open();
}
