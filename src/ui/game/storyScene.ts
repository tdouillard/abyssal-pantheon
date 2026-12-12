// Story scene: portrait slot, typewriter line, choice cards with requirements, outcome tooltips and a backlog drawer.
import { STORY_SCENE } from '../../config/settings';
import { beatSpeaker, OutcomeKind, type StoryChoice, type StoryDef } from '../../core/content/story';
import { SpeakerId } from '../../data/ids';
import type { Run } from '../../core/run/run';
import { choiceAvailable } from '../../core/run/stories';
import type { PendingKind, Pending, StoryProgress } from '../../core/run/state';
import { t, text } from '../../i18n';
import type { StoryText } from '../../i18n/en/stories';
import { prefersReducedMotion } from '../../utils/motion';
import { shouldAnimateText } from '../../utils/typewriter';
import { Attr, Cls } from '../classes';
import { button, card } from '../components/basic';
import { openModal, type ModalHandle } from '../components/overlay';
import type { AppContext } from '../context';
import { h } from '../dom';
import { moveFocus } from '../input';
import { portraitEl } from './portrait';
import { requirementTexts } from './requirements';
import { createBacklogDrawer, recordLine } from './storyBacklog';
import { TypedLine } from './typedLine';

type StoryPending = Extract<Pending, { kind: typeof PendingKind.Story }>;
type Answer = number | string | null;
type Direction = Parameters<typeof moveFocus>[0];

const ARROWS: Record<string, Direction> = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };

/** A choice that records a Wick chapter is a spine choice. */
const isSpineChoice = (choice: StoryChoice): boolean => choice.outcomes.some((outcome) => outcome.kind === OutcomeKind.Chapter);

interface SceneEnv {
  ctx: AppContext;
  run: Run;
  story: StoryDef;
  words: StoryText | undefined;
  progress: StoryProgress | undefined;
  pending: StoryPending;
  pick: (choice: StoryChoice, label: string, outcome: string) => void;
}

function dialogue(env: SceneEnv, line: HTMLElement): HTMLElement {
  const { ctx, story, words, pending } = env;
  const speakerId = beatSpeaker(story, pending.beat);
  const portrait = portraitEl(ctx.content.speakers.get(speakerId));
  const name = h('div', { cls: Cls.StoryName, text: text.speaker(speakerId) ?? speakerId });
  const progress = t('story.hint', { title: words?.title ?? story.id, n: pending.beat + 1, total: story.beats.length, zone: words?.zone ?? '' });
  const body = h('div', { cls: Cls.StoryBody }, name, line, h('div', { cls: Cls.StoryHint, text: progress }));
  const vars = { '--story-a': story.gradient[0], '--story-b': story.gradient[1], '--story-accent': story.accent };
  return h('section', { cls: Cls.StoryDialogue, vars }, portrait, body);
}

function choiceCard(env: SceneEnv, choice: StoryChoice): HTMLButtonElement {
  const { ctx, run, story, words, progress, pending } = env;
  const [label, outcome] = words?.choices[choice.id] ?? [choice.id, ''];
  const available = progress ? choiceAvailable(run.state, ctx.content, progress, choice) : false;
  const needs = requirementTexts(ctx.content, choice.requires);
  const spine = isSpineChoice(choice);
  const el = card({
    icon: spine ? '✦' : pending.auto ? '🎲' : story.icon,
    title: pending.auto ? `${t('modal.auto')}: ${label}` : label,
    text: h(
      'span',
      {},
      outcome ? h('span', { cls: Cls.StoryOutcome, text: `${t('story.outcomeLabel')} ${outcome}` }) : null,
      h('span', { cls: [Cls.StoryReq, !available && Cls.StoryReqLocked] }, `${available ? '✓' : '🔒'} ${(needs.length > 0 ? needs : [t('modal.requiresNone')]).join(' · ')}`),
    ),
    disabled: !available,
    onPick: () => env.pick(choice, label, outcome),
  });
  el.classList.add(Cls.StoryCard);
  if (spine) el.classList.add(Cls.StorySpine);
  return el;
}

/** Opens the story beat as a scene. `answer` forwards the pick to the run. */
export function openStoryScene(ctx: AppContext, run: Run, pending: StoryPending, answer: (value: Answer) => void): ModalHandle {
  const story = ctx.content.stories.get(pending.storyId);
  const words = text.story(story.id);
  const seed = run.state.seed;
  const beatText = words?.beats[pending.beat] ?? '';
  const pick = (choice: StoryChoice, label: string, outcome: string): void => {
    recordLine(seed, { speaker: SpeakerId.Captain, text: `▶ ${label}: ${outcome}` });
    answer(choice.id);
  };
  const env: SceneEnv = { ctx, run, story, words, progress: run.state.stories.find((entry) => entry.storyId === story.id), pending, pick };

  recordLine(seed, { speaker: beatSpeaker(story, pending.beat), text: beatText });
  const lineEl = h('div', { cls: Cls.StoryLine, attrs: { role: 'button', tabindex: 0, 'aria-label': beatText, [Attr.Focus]: '' } });
  const animate = shouldAnimateText(ctx.settings.skipTextAnimation, prefersReducedMotion());
  const typed = new TypedLine(lineEl, beatText, STORY_SCENE.msPerChar, animate);
  lineEl.addEventListener('click', () => typed.complete());

  const choices = (env.story.beats[pending.beat]?.choices ?? []).filter((choice) => pending.choiceIds.includes(choice.id));
  const cards = choices.map((choice) => choiceCard(env, choice));
  const logBtn = button(t('story.backlogOpen'), () => drawer.toggle(), { small: true });
  const drawer = createBacklogDrawer(
    () => logBtn.focus({ preventScroll: true }),
    (id) => (ctx.content.speakers.has(id) ? ctx.content.speakers.get(id) : undefined),
  );
  const actions = [logBtn, ...(choices.length === 0 ? [button(t('modal.storyContinue'), () => answer(null), { primary: true })] : [])];

  const modal = openModal({ title: words?.title ?? story.id, hero: dialogue(env, lineEl), cards, actions });
  modal.el.append(drawer.el);
  const cardRow = modal.el.querySelector<HTMLElement>(`.${Cls.ModalCards}`);
  cardRow?.classList.add(Cls.StoryCards);
  cardRow?.setAttribute('role', 'group');
  cardRow?.setAttribute('aria-label', t('story.choices'));
  typed.begin();
  if (!typed.finished) lineEl.focus({ preventScroll: true });

  const onKey = (event: KeyboardEvent): void => sceneKey(event, { typed, drawer, lineEl, stop: () => stopEvent(event) });
  window.addEventListener('keydown', onKey, true);
  const baseClose = modal.close.bind(modal);
  modal.close = (): void => {
    typed.cancel();
    window.removeEventListener('keydown', onKey, true);
    baseClose();
  };
  return modal;
}

interface KeyEnv {
  typed: TypedLine;
  drawer: ReturnType<typeof createBacklogDrawer>;
  lineEl: HTMLElement;
  stop: () => void;
}

function stopEvent(event: Event): void {
  event.stopImmediatePropagation();
  event.preventDefault();
}

/** Scene shortcuts run in the capture phase so they win over the run's own keys (L = lock, Esc = menu). */
function sceneKey(event: KeyboardEvent, env: KeyEnv): void {
  const { typed, drawer, lineEl, stop } = env;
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
