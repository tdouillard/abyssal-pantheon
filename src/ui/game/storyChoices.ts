// Choice rows of a story beat: key badge, label, consequence chips, the requirement when locked, and the echo ribbon.
import { OutcomeKind, type StoryChoice, type StoryDef } from '../../core/content/story';
import type { Run } from '../../core/run/run';
import { choiceAvailable } from '../../core/run/stories';
import type { StoryProgress } from '../../core/run/state';
import { t } from '../../i18n';
import type { StoryText } from '../../i18n/en/stories';
import { Attr, Cls } from '../classes';
import type { AppContext } from '../context';
import { h } from '../dom';
import { chipNames } from './chipNames';
import { CHIP_ICON, ChipTone, outcomeChips, type ChipView } from './outcomeChips';
import { requirementTexts } from './requirements';

export interface RowEnv {
  readonly ctx: AppContext;
  readonly run: Run;
  readonly story: StoryDef;
  readonly words: StoryText | undefined;
  readonly progress: StoryProgress | undefined;
  /** An auto beat: its one choice is applied by fate, so the label says so. */
  readonly auto: boolean;
  readonly pick: (choice: StoryChoice, label: string, outcome: string) => void;
}

const TONE_CLASS: Record<ChipTone, Cls> = { [ChipTone.Good]: Cls.StoryChipGood, [ChipTone.Bad]: Cls.StoryChipBad, [ChipTone.Neutral]: Cls.StoryChipNeutral };
const KEY_CONTINUE = '↵';

/** One row per shown choice, numbered from 1 for the number keys. */
export function choiceRows(env: RowEnv, choices: readonly StoryChoice[]): HTMLButtonElement[] {
  return choices.map((choice, index) => choiceRow(env, choice, index + 1));
}

/** Echo choices remember an earlier pick or a run flag. */
const isEcho = (choice: StoryChoice): boolean => choice.requires?.picked !== undefined || choice.requires?.flag !== undefined;

function chipEl(entry: ChipView): HTMLElement {
  return h('span', { cls: [Cls.StoryChip, TONE_CLASS[entry.tone]] }, h('span', { cls: Cls.StoryChipIcon, text: entry.icon }), entry.label);
}

function lockedLine(env: RowEnv, choice: StoryChoice): HTMLElement {
  const needs = requirementTexts(env.ctx.content, choice.requires);
  const lines = needs.length > 0 ? needs : [t('modal.locked')];
  return h('span', { cls: Cls.StoryNeed, text: `${CHIP_ICON.lock} ${lines.join(' · ')}` });
}

function choiceRow(env: RowEnv, choice: StoryChoice, key: number): HTMLButtonElement {
  const [label, outcome] = env.words?.choices[choice.id] ?? [choice.id, ''];
  const available = env.progress ? choiceAvailable(env.run.state, env.ctx.content, env.progress, choice) : false;
  const spine = choice.outcomes.some((entry) => entry.kind === OutcomeKind.Chapter);
  const chips = outcomeChips(choice.outcomes, chipNames(env.ctx.content));
  const el = h(
    'button',
    {
      cls: [Cls.StoryChoice, spine && Cls.StorySpine, !available && Cls.StoryChoiceLocked],
      attrs: { type: 'button', [Attr.Focus]: '', 'aria-disabled': String(!available) },
      on: {
        click: () => {
          if (available) env.pick(choice, label, outcome);
        },
      },
    },
    h('span', { cls: Cls.StoryKey, text: String(key) }),
    h(
      'span',
      { cls: Cls.StoryChoiceBody },
      h('span', { cls: Cls.StoryChoiceLabel, text: env.auto ? `${t('modal.auto')}: ${label}` : label }),
      h('span', { cls: Cls.StoryChips }, ...chips.map(chipEl)),
      h('span', { cls: Cls.StoryChoiceOutcome }, h('b', { text: `${t('story.outcome')}: ` }), outcome),
      available ? null : lockedLine(env, choice),
    ),
    isEcho(choice) ? h('span', { cls: Cls.StoryRibbon, text: t('story.remembered') }) : null,
  );
  return el;
}

/** The single row of a beat with no choices. */
export function continueRow(onContinue: () => void): HTMLButtonElement {
  return h(
    'button',
    {
      cls: [Cls.StoryChoice, Cls.StoryChoiceContinue],
      attrs: { type: 'button', [Attr.Focus]: '' },
      on: { click: onContinue },
    },
    h('span', { cls: Cls.StoryKey, text: KEY_CONTINUE }),
    h('span', { cls: Cls.StoryChoiceBody }, h('span', { cls: Cls.StoryChoiceLabel, text: t('modal.storyContinue') })),
  );
}
