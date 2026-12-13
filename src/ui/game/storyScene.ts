// Story scene: a full-screen vignette with a pixel scene plate, typed dialogue, and choice rows that list their consequences.
import { STORY_SCENE } from '../../config/settings';
import type { WorldDef } from '../../core/content/world';
import { AnchorKind, beatSpeaker, type StoryChoice, type StoryDef } from '../../core/content/story';
import { worldFor } from '../../core/run/route';
import type { Run } from '../../core/run/run';
import type { Pending, PendingKind } from '../../core/run/state';
import { SpeakerId } from '../../data/ids';
import { t, text } from '../../i18n';
import { storyPlateUrl } from '../../render/pixel/storyPlate';
import { prefersReducedMotion } from '../../utils/motion';
import { shouldAnimateText } from '../../utils/typewriter';
import { Attr, Cls } from '../classes';
import { button } from '../components/basic';
import { openModal, type ModalHandle } from '../components/overlay';
import type { AppContext } from '../context';
import { h } from '../dom';
import { moveFocus } from '../input';
import { createBacklogDrawer, recordLine } from './storyBacklog';
import { storyDialogue } from './storyDialogue';
import { choiceRows, continueRow, type RowEnv } from './storyChoices';
import { storyStage } from './storyStage';
import { TypedLine } from './typedLine';

type StoryPending = Extract<Pending, { kind: typeof PendingKind.Story }>;
type Answer = number | string | null;
type Direction = Parameters<typeof moveFocus>[0];

const ARROWS: Record<string, Direction> = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
const DIGIT_KEY = /^[1-9]$/;
const MARKER_GLYPH = '▼';

interface KeyEnv {
  readonly typed: TypedLine;
  readonly drawer: ReturnType<typeof createBacklogDrawer>;
  readonly lineEl: HTMLElement;
  readonly choose: (index: number) => void;
  readonly stop: () => void;
}

/** The world a story is set in: its zone's home world for stage-anchored stories, else its anchor world, else the round's world. */
function sceneWorld(ctx: AppContext, run: Run, story: StoryDef): WorldDef {
  const { anchor } = story;
  const home = anchor.kind === AnchorKind.StageRound ? ctx.content.stages[anchor.stage]?.segments[0]?.worldPool[0] : undefined;
  const anchored = anchor.kind === AnchorKind.World ? anchor.worldIds[0] : home;
  return anchored !== undefined && ctx.content.worlds.has(anchored) ? ctx.content.worlds.get(anchored) : worldFor(run.state, ctx.content);
}

/** Opens the story beat as a scene. `answer` forwards the pick to the run. */
export function openStoryScene(ctx: AppContext, run: Run, pending: StoryPending, answer: (value: Answer) => void): ModalHandle {
  const story = ctx.content.stories.get(pending.storyId);
  const words = text.story(story.id);
  const seed = run.state.seed;
  const speakerId = beatSpeaker(story, pending.beat);
  const beatText = words?.beats[pending.beat] ?? '';
  const pick = (choice: StoryChoice, label: string, outcome: string): void => {
    recordLine(seed, { speaker: SpeakerId.Captain, text: `▶ ${label}: ${outcome}` });
    answer(choice.id);
  };
  const env: RowEnv = { ctx, run, story, words, progress: run.state.stories.find((entry) => entry.storyId === story.id), auto: pending.auto, pick };

  recordLine(seed, { speaker: speakerId, text: beatText });
  const lineEl = h('div', { cls: Cls.StoryLine, attrs: { role: 'button', tabindex: 0, 'aria-label': beatText, [Attr.Focus]: '' } });
  const marker = h('span', { cls: Cls.StoryMarker, text: MARKER_GLYPH });
  const animate = shouldAnimateText(ctx.settings.skipTextAnimation, prefersReducedMotion());
  const typed = new TypedLine(lineEl, beatText, STORY_SCENE.msPerChar, animate, () => {
    marker.classList.add(Cls.StoryMarkerOn);
    if (document.activeElement === lineEl) focusFirst();
  });
  lineEl.addEventListener('click', () => typed.complete());

  const logBtn = button(t('story.backlogOpen'), () => drawer.toggle(), { small: true });
  const drawer = createBacklogDrawer(
    () => logBtn.focus({ preventScroll: true }),
    (id) => (ctx.content.speakers.has(id) ? ctx.content.speakers.get(id) : undefined),
  );
  const choices = (story.beats[pending.beat]?.choices ?? []).filter((choice) => pending.choiceIds.includes(choice.id));
  const rows = choices.length > 0 ? choiceRows(env, choices) : [continueRow(() => answer(null))];
  const choose = (index: number): void => {
    if (!typed.finished) return typed.complete();
    rows[index]?.click();
  };

  const first = rows.find((row) => row.getAttribute('aria-disabled') !== 'true');
  const focusFirst = (): void => first?.focus({ preventScroll: true });
  const vignette = h(
    'div',
    { cls: Cls.StoryVignetteBody, vars: { '--story-accent': story.accent } },
    storyStage({
      plateUrl: storyPlateUrl(sceneWorld(ctx, run, story), speakerId, story.accent),
      title: words?.title ?? story.id,
      zone: words?.zone ?? '',
      beat: pending.beat,
      beats: story.beats.length,
      animate: !prefersReducedMotion(),
    }),
    storyDialogue({ speaker: text.speaker(speakerId) ?? speakerId, line: lineEl, marker, backlog: logBtn }),
    h('div', { cls: Cls.StoryRune, attrs: { 'aria-hidden': 'true' } }),
    h('div', { cls: Cls.StoryChoices, attrs: { role: 'group', 'aria-label': t('story.choices') } }, ...rows),
  );
  const modal = openModal({ title: words?.title ?? story.id, untitled: true, boxClass: Cls.StoryVignette, body: vignette });
  modal.el.append(drawer.el);
  lineEl.focus({ preventScroll: true });
  typed.begin();

  const onKey = (event: KeyboardEvent): void => sceneKey(event, { typed, drawer, lineEl, choose, stop: () => stopEvent(event) });
  window.addEventListener('keydown', onKey, true);
  const baseClose = modal.close.bind(modal);
  modal.close = (): void => {
    typed.cancel();
    window.removeEventListener('keydown', onKey, true);
    baseClose();
  };
  return modal;
}

function stopEvent(event: Event): void {
  event.stopImmediatePropagation();
  event.preventDefault();
}

/** Scene shortcuts run in the capture phase so they win over the run's own keys (L = lock, Esc = menu). */
function sceneKey(event: KeyboardEvent, env: KeyEnv): void {
  const { typed, drawer, lineEl, choose, stop } = env;
  if (event.key === 'Escape' && drawer.isOpen) {
    stop();
    drawer.toggle(false);
    return;
  }
  if (event.key === 'l' || event.key === 'L') {
    stop();
    drawer.toggle();
    return;
  }
  if (DIGIT_KEY.test(event.key)) {
    stop();
    choose(Number(event.key) - 1);
    return;
  }
  const direction = ARROWS[event.key];
  if (direction) {
    event.preventDefault();
    if (!drawer.isOpen) moveFocus(direction);
    return;
  }
  const idle = document.activeElement === lineEl || document.activeElement === document.body;
  if ((event.key === ' ' || event.key === 'Enter') && idle && !typed.finished) {
    stop();
    typed.complete();
  }
}
